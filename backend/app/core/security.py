"""Cryptographic password hashing, opaque token generation, and RBAC permission helpers."""

from __future__ import annotations

import hashlib
import hmac
import secrets
from typing import Literal

RoleName = Literal["system_admin", "city_engineer", "ward_engineer", "field_crew"]

VALID_ROLES: tuple[RoleName, ...] = (
    "system_admin",
    "city_engineer",
    "ward_engineer",
    "field_crew",
)

ROLE_LABELS: dict[str, str] = {
    "system_admin": "System Administrator",
    "city_engineer": "City Engineer",
    "ward_engineer": "Ward Engineer",
    "field_crew": "Field Repair Crew",
}

ROLE_DEFAULT_ROUTES: dict[str, str] = {
    "system_admin": "/dashboard",
    "city_engineer": "/dashboard",
    "ward_engineer": "/live-map",
    "field_crew": "/repairs",
}

ROLE_PERMISSIONS: dict[str, list[str]] = {
    "system_admin": [
        "users:manage",
        "system:configure",
        "sync:execute",
        "wards:read_all",
        "incidents:read_all",
        "incidents:approve",
        "impact:read_all",
        "repairs:manage_all",
        "sensors:read_all",
    ],
    "city_engineer": [
        "sync:execute",
        "wards:read_all",
        "incidents:read_all",
        "incidents:approve",
        "impact:read_all",
        "repairs:manage_all",
        "sensors:read_all",
    ],
    "ward_engineer": [
        "sync:execute",
        "wards:read_assigned",
        "incidents:read_assigned_ward",
        "incidents:acknowledge_assigned_ward",
        "impact:read_assigned_ward",
        "repairs:coordinate_assigned_ward",
        "sensors:read_assigned_ward",
    ],
    "field_crew": [
        "sync:execute",
        "incidents:read_assigned_crew",
        "repairs:read_assigned_crew",
        "repairs:update_status",
        "sensors:read_assigned_ward",
    ],
}

SESSION_COOKIE_NAME = "aquasentinel_session"
_PBKDF2_ITERATIONS = 310_000
_MIN_PBKDF2_ITERATIONS = 100_000
MIN_PRODUCTION_SECRET_LENGTH = 32
_WEAK_SECRET_SUBSTRINGS = (
    "changeme",
    "change-me",
    "secret",
    "password",
    "aquasentinel",
    "default",
    "example",
    "123456",
)


def is_strong_secret(value: str) -> bool:
    """Validate that a configured production secret is sufficiently long and non-default."""
    cleaned = value.strip()
    if len(cleaned) < MIN_PRODUCTION_SECRET_LENGTH:
        return False
    lowered = cleaned.lower()
    if any(token in lowered for token in _WEAK_SECRET_SUBSTRINGS):
        return False
    return len(set(cleaned)) >= 8


def constant_time_equals(a: str, b: str) -> bool:
    """Compare two sensitive strings in constant time."""
    return hmac.compare_digest(a.encode("utf-8"), b.encode("utf-8"))


def hash_password(password: str) -> str:
    """Hash a plaintext password using PBKDF2-HMAC-SHA256 with a 16-byte random salt."""
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        _PBKDF2_ITERATIONS,
    )
    return f"pbkdf2_sha256${_PBKDF2_ITERATIONS}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify a plaintext password in constant time against a PBKDF2-HMAC-SHA256 hash."""
    if not password or not stored_hash:
        return False
    try:
        scheme, iter_str, salt_hex, hash_hex = stored_hash.split("$", 3)
        if scheme != "pbkdf2_sha256":
            return False
        iterations = int(iter_str)
        if iterations < _MIN_PBKDF2_ITERATIONS:
            return False
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(hash_hex)
    except (ValueError, TypeError):
        return False

    derived = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        iterations,
    )
    return hmac.compare_digest(derived, expected)


def hash_token(raw_token: str, pepper: str = "") -> str:
    """Return SHA-256 (or HMAC-SHA256 when peppered) hex digest of an opaque token."""
    raw_bytes = raw_token.encode("utf-8")
    if pepper:
        return hmac.new(pepper.encode("utf-8"), raw_bytes, hashlib.sha256).hexdigest()
    return hashlib.sha256(raw_bytes).hexdigest()


def generate_opaque_token() -> tuple[str, str]:
    """Generate a URL-safe cryptographic token and its SHA-256 storage hash."""
    raw = secrets.token_urlsafe(32)
    return raw, hash_token(raw)
