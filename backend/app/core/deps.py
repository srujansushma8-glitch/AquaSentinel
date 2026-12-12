"""FastAPI dependencies for session authentication and role-based access control (RBAC)."""

from __future__ import annotations

from collections.abc import Callable

from fastapi import Depends, Request
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.core.security import RoleName, SESSION_COOKIE_NAME
from app.db.database import get_db
from app.db.models import User
from app.services.auth_service import resolve_session_user


def extract_session_token(request: Request) -> str | None:
    """Read opaque session token from Authorization Bearer header or HttpOnly cookie."""
    auth_header = request.headers.get("Authorization", "")
    if auth_header.lower().startswith("bearer "):
        token = auth_header[7:].strip()
        if token:
            return token
    cookie_token = request.cookies.get(SESSION_COOKIE_NAME)
    if cookie_token:
        return cookie_token.strip()
    return None


def get_current_user(
    request: Request,
    db: Session = Depends(get_db),
) -> User:
    """Authenticate the current request against active SQLite sessions."""
    raw_token = extract_session_token(request)
    if not raw_token:
        raise AppError(
            status_code=401,
            code="UNAUTHENTICATED",
            message="Authentication required. Please log in to AquaSentinel.",
        )
    return resolve_session_user(db, raw_token)


def require_roles(*allowed_roles: RoleName) -> Callable[[User], User]:
    """Enforce that the authenticated user holds one of the allowed RBAC roles."""

    def _checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_roles:
            raise AppError(
                status_code=403,
                code="FORBIDDEN",
                message=(
                    f"Role '{current_user.role}' does not have permission for this action."
                ),
            )
        return current_user

    return _checker
