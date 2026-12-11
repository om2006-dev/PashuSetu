"""CSRF protection, response headers, client-IP lookup and a login-failure throttle."""

import hmac
import os
import secrets
import time
from threading import Lock

from flask import abort, request, session

CSRF_SESSION_KEY = '_csrf_token'
UNSAFE_METHODS = ('POST', 'PUT', 'PATCH', 'DELETE')
# Endpoints that authenticate with their own secret or signature instead of the browser session.
CSRF_EXEMPT_PREFIXES = ('/api/voice-agent/',)


def client_ip():
    """The caller's IP. Behind Vercel's proxy the real address is in a forwarded header."""
    if os.environ.get('VERCEL'):
        forwarded = request.headers.get('X-Forwarded-For', '')
        if forwarded:
            return forwarded.split(',')[0].strip()
    return request.remote_addr or 'unknown'


def csrf_token():
    token = session.get(CSRF_SESSION_KEY)
    if not token:
        token = secrets.token_urlsafe(32)
        session[CSRF_SESSION_KEY] = token
    return token


def install_security(app):
    is_production = bool(os.environ.get('VERCEL'))
    app.config.update(
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE='Lax',
        SESSION_COOKIE_SECURE=is_production,
        REMEMBER_COOKIE_HTTPONLY=True,
        REMEMBER_COOKIE_SAMESITE='Lax',
        REMEMBER_COOKIE_SECURE=is_production,
    )

    app.jinja_env.globals['csrf_token'] = csrf_token

    @app.before_request
    def verify_csrf_token():
        if request.method not in UNSAFE_METHODS:
            return None
        if request.path.startswith(CSRF_EXEMPT_PREFIXES):
            return None
        expected = session.get(CSRF_SESSION_KEY, '')
        sent = request.headers.get('X-CSRFToken') or request.form.get('csrf_token', '')
        if not expected or not sent or not hmac.compare_digest(str(sent), str(expected)):
            abort(400, description='Your session expired or the request could not be verified. Reload the page and try again.')
        return None

    @app.after_request
    def add_security_headers(response):
        response.headers.setdefault('X-Content-Type-Options', 'nosniff')
        response.headers.setdefault('X-Frame-Options', 'SAMEORIGIN')
        response.headers.setdefault('Referrer-Policy', 'strict-origin-when-cross-origin')
        response.headers.setdefault('Permissions-Policy', 'camera=(self), geolocation=(self), microphone=(self)')
        if is_production:
            response.headers.setdefault('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
        return response


class LoginThrottle:
    """Best-effort brute-force guard. State lives in this process only, so on serverless it
    slows an attacker per instance but is not a global limit; add Vercel's firewall rate
    limiting for a hard cap."""

    def __init__(self, max_failures=8, window_seconds=600):
        self.max_failures = max_failures
        self.window = window_seconds
        self._failures = {}
        self._lock = Lock()

    @staticmethod
    def _key(identity, username):
        return f'{identity}|{(username or "").strip().lower()[:80]}'

    def blocked(self, identity, username):
        now = time.time()
        with self._lock:
            attempts = [t for t in self._failures.get(self._key(identity, username), []) if now - t < self.window]
            return len(attempts) >= self.max_failures

    def record_failure(self, identity, username):
        now = time.time()
        with self._lock:
            key = self._key(identity, username)
            attempts = [t for t in self._failures.get(key, []) if now - t < self.window]
            attempts.append(now)
            self._failures[key] = attempts
            if len(self._failures) > 5000:
                for stale in [k for k, v in self._failures.items() if not v or now - v[-1] >= self.window]:
                    self._failures.pop(stale, None)

    def clear(self, identity, username):
        with self._lock:
            self._failures.pop(self._key(identity, username), None)


login_throttle = LoginThrottle()
