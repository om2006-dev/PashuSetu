"""Process-local limits for concurrent requests per user or client IP."""

from threading import Lock

from flask import g, jsonify, request
from flask_login import current_user


class ConcurrentRequestLimiter:
    """Atomically allow a bounded number of in-flight requests per identity."""

    def __init__(self, limit=3):
        self.limit = limit
        self._active = {}
        self._lock = Lock()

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


def install_concurrent_request_limit(app, limit=3):
    """Limit each authenticated account (or anonymous IP) to ``limit`` in-flight requests."""
    limiter = ConcurrentRequestLimiter(limit=limit)

    @app.before_request
    def acquire_request_slot():
        # Static assets do not consume an account's application request slots.
        if request.endpoint == "static":
            return None

        if current_user.is_authenticated:
            identity = f"user:{current_user.get_id()}"
        else:
            identity = f"ip:{request.remote_addr or 'unknown'}"

        if not limiter.acquire(identity):
            response = jsonify({
                "success": False,
                "error": f"You already have {limit} requests in progress. Wait for one to finish, then try again.",
                "limit": limit,
            })
            response.status_code = 429
            response.headers["Retry-After"] = "1"
            return response

        g.concurrent_request_identity = identity
        return None

    @app.teardown_request
    def release_request_slot(_error=None):
        identity = getattr(g, "concurrent_request_identity", None)
        if identity is not None:
            limiter.release(identity)

    return limiter
