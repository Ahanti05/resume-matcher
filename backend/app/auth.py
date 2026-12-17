from datetime import datetime, timedelta, timezone
import threading
import time
from collections import defaultdict, deque
import uuid

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
import jwt

from app.config import Settings

_password_hasher = PasswordHasher()


class AuthError(Exception):
    """Raised when JWT creation or verification fails."""


def normalize_email(email: str) -> str:
    return email.strip().lower()


def hash_password(password: str) -> str:
    return _password_hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return _password_hasher.verify(password_hash, password)
    except VerifyMismatchError:
        return False
    except Exception:
        return False


def create_access_token(
    user_id: int,
    email: str,
    settings: Settings,
    expires_delta: timedelta | None = None,
) -> tuple[str, int]:
    """Create an HS256 JWT access token with 30-minute default expiry."""
    now = datetime.now(timezone.utc)
    delta = expires_delta or timedelta(minutes=settings.access_token_expire_minutes)
    exp = now + delta
    payload = {
        "sub": str(user_id),
        "email": email,
        "jti": uuid.uuid4().hex,
        "iat": int(now.timestamp()),
        "exp": int(exp.timestamp()),
    }
    token = jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)
    return token, int(delta.total_seconds())


def decode_access_token(token: str, settings: Settings) -> dict:
    """Decode and validate a JWT access token."""
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret,
            algorithms=[settings.jwt_algorithm],
        )
    except jwt.ExpiredSignatureError as exc:
        raise AuthError("Your session has expired. Please log in again.") from exc
    except jwt.InvalidTokenError as exc:
        raise AuthError("Invalid authentication token.") from exc

    sub = payload.get("sub")
    if not sub or not str(sub).isdigit():
        raise AuthError("Invalid authentication token.")
    return payload


def extract_bearer_token(authorization: str | None) -> str | None:
    """Parse 'Bearer <token>' from an Authorization header."""
    if not authorization:
        return None
    parts = authorization.strip().split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return ""
    return parts[1].strip()


class LoginLockoutTracker:
    """Tracks repeated failed login attempts and enforces short temporary lockouts."""

    def __init__(self, max_failures: int = 5, lockout_seconds: int = 60) -> None:
        self.max_failures = max_failures
        self.lockout_seconds = lockout_seconds
        self._failures: dict[str, deque[float]] = defaultdict(deque)
        self._locked_until: dict[str, float] = {}
        self._lock = threading.Lock()

    def is_locked(self, key: str) -> tuple[bool, int]:
        now = time.monotonic()
        with self._lock:
            until = self._locked_until.get(key)
            if until is not None:
                if now < until:
                    return True, max(1, int(until - now) + 1)
                del self._locked_until[key]
                self._failures[key].clear()
        return False, 0

    def record_failure(self, key: str) -> tuple[bool, int]:
        """Record a failed attempt. Returns (now_locked, retry_after_seconds)."""
        now = time.monotonic()
        cutoff = now - self.lockout_seconds
        with self._lock:
            bucket = self._failures[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            bucket.append(now)
            if len(bucket) >= self.max_failures:
                until = now + self.lockout_seconds
                self._locked_until[key] = until
                return True, self.lockout_seconds
        return False, 0

    def clear(self, key: str) -> None:
        with self._lock:
            self._failures.pop(key, None)
            self._locked_until.pop(key, None)
