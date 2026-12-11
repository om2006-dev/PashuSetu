"""Limits concurrent requests per identity, shared across PostgreSQL workers."""

from datetime import datetime, timedelta, timezone
from secrets import token_urlsafe
from threading import Lock

from flask import current_app, g, jsonify, request
from flask_login import current_user


class ConcurrentRequestLimiter:
    """Atomically allow a bounded number of in-flight requests per identity."""

    def __init__(self, limit=3, lease_seconds=600):
        self.limit = limit
        self.lease_seconds = lease_seconds
        self._active = {}
        self._lock = Lock()
        self._last_cleanup = 0

    def acquire(self, identity):
        with self._lock:
            active = self._active.get(identity, 0)
            if active >= self.limit:
                return False
            self._active[identity] = active + 1
            return True

    def release(self, identity):
        with self._lock:
            active = self._active.get(identity, 0)
            if active <= 1:
                self._active.pop(identity, None)
            else:
                self._active[identity] = active - 1

    def acquire_shared(self, identity):
        """Return (allowed, lease_id) using PostgreSQL as a cross-worker counter."""
        from sqlalchemy import delete, func, text
        from models import RequestLease, db

        session = db.session
        now = datetime.now(timezone.utc).replace(tzinfo=None)
        lease_id = token_urlsafe(24)
        try:
            # Serialize concurrent acquisitions for this identity across workers.
            session.execute(
                text('SELECT pg_advisory_xact_lock(hashtext(:identity))'),
                {'identity': identity},
            )
            with self._lock:
                cleanup_due = datetime.now().timestamp() - self._last_cleanup >= 60
                if cleanup_due:
                    self._last_cleanup = datetime.now().timestamp()
            expired = delete(RequestLease).where(RequestLease.expires_at <= now)
            if not cleanup_due:
                expired = expired.where(RequestLease.identity == identity)
            session.execute(expired)
            active = session.query(func.count(RequestLease.lease_id)).filter(
                RequestLease.identity == identity,
                RequestLease.expires_at > now,
            ).scalar()
            if active >= self.limit:
                session.rollback()
                return False, None
            session.add(RequestLease(
                lease_id=lease_id,
                identity=identity,
                expires_at=now + timedelta(seconds=self.lease_seconds),
            ))
            session.commit()
            return True, lease_id
        except Exception:
            session.rollback()
            raise

    @staticmethod
    def release_shared(lease_id):
        from models import RequestLease, db

        try:
            db.session.query(RequestLease).filter_by(lease_id=lease_id).delete(synchronize_session=False)
            db.session.commit()
        except Exception:
            db.session.rollback()
            current_app.logger.exception('Could not release the shared request lease')


def install_concurrent_request_limit(app, limit=3):
    """Limit each authenticated account (or anonymous IP) to ``limit`` in-flight requests."""
    limiter = ConcurrentRequestLimiter(limit=limit)

    @app.before_request
    def acquire_request_slot():
        # Static assets do not consume an account's application request slots.
        if request.endpoint == "static":
            return None
        # Plain page views are cheap; only writes and /api/ calls (AI, voice) take a slot.
        # This also avoids a database round trip on every page load.
        if request.method in ("GET", "HEAD", "OPTIONS") and not request.path.startswith("/api/"):
            return None

        if current_user.is_authenticated:
            identity = f"user:{current_user.get_id()}"
        else:
            from backend.security import client_ip
            identity = f"ip:{client_ip()}"

        database_uri = app.config.get('SQLALCHEMY_DATABASE_URI', '')
        shared_limit = database_uri.startswith(('postgresql://', 'postgresql+'))
        lease_id = None
        try:
            if shared_limit:
                allowed, lease_id = limiter.acquire_shared(identity)
            else:
                allowed = limiter.acquire(identity)
        except Exception:
            app.logger.exception('Shared request limiter is unavailable')
            return jsonify({
                'success': False,
                'error': 'Request capacity could not be checked. Please retry shortly.',
            }), 503

        if not allowed:
            response = jsonify({
                "success": False,
                "error": f"You already have {limit} requests in progress. Wait for one to finish, then try again.",
                "limit": limit,
            })
            response.status_code = 429
            response.headers["Retry-After"] = "1"
            return response

        if shared_limit:
            g.concurrent_request_lease_id = lease_id
        else:
            g.concurrent_request_identity = identity
        return None

    @app.teardown_request
    def release_request_slot(_error=None):
        lease_id = getattr(g, 'concurrent_request_lease_id', None)
        if lease_id:
            limiter.release_shared(lease_id)
            return
        identity = getattr(g, "concurrent_request_identity", None)
        if identity is not None:
            limiter.release(identity)

    return limiter
