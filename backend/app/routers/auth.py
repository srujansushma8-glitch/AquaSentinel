"""Authentication, session lifecycle, demo sign-in, and admin user-management endpoints."""

from __future__ import annotations

from collections import deque
from dataclasses import dataclass, field
import math
from threading import Lock
import time

from fastapi import APIRouter, Depends, Query, Request, Response
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.deps import extract_session_token, get_current_user, require_roles
from app.core.errors import AppError
from app.core.security import RoleName, SESSION_COOKIE_NAME
from app.db.database import get_db
from app.db.models import User
from app.schemas.auth import (
    AuthSessionResponse,
    CreateUserRequest,
    DemoAccountsResponse,
    DemoLoginRequest,
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    LoginRequest,
    MessageResponse,
    ResetPasswordRequest,
    UpdateUserRequest,
    UserProfileOut,
    UsersListResponse,
)
from app.services.auth_service import (
    authenticate_demo_role,
    authenticate_user,
    create_managed_user,
    get_demo_accounts,
    list_all_users,
    request_password_reset,
    reset_password_with_token,
    revoke_session,
    to_user_profile,
    update_managed_user,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication & RBAC"])

_MAX_LOGIN_FAILURES = 5
_LOGIN_BLOCK_SECONDS = 5 * 60
_MAX_TRACKED_KEYS = 4096


@dataclass
class _LoginAttemptState:
    failures: deque[float] = field(default_factory=deque)
    blocked_until: float = 0.0


_login_attempts: dict[tuple[str, str], _LoginAttemptState] = {}
_login_attempts_lock = Lock()


def _login_attempt_key(identifier: str, request: Request) -> tuple[str, str]:
    client_ip = request.client.host if request.client and request.client.host else "unknown"
    return identifier.strip().lower(), client_ip


def _prune_stale_failures(state: _LoginAttemptState, now: float) -> None:
    cutoff = now - _LOGIN_BLOCK_SECONDS
    while state.failures and state.failures[0] <= cutoff:
        state.failures.popleft()


def _prune_expired_entries(now: float) -> None:
    for key in list(_login_attempts):
        state = _login_attempts[key]
        if state.blocked_until > now:
            continue
        _prune_stale_failures(state, now)
        if state.blocked_until <= now and not state.failures:
            _login_attempts.pop(key, None)


def _reset_login_rate_limits() -> None:
    with _login_attempts_lock:
        _login_attempts.clear()


def _ensure_login_allowed(key: tuple[str, str]) -> None:
    now = time.monotonic()
    with _login_attempts_lock:
        state = _login_attempts.get(key)
        if state is None:
            return
        if state.blocked_until > now:
            retry_after = max(1, math.ceil(state.blocked_until - now))
            raise AppError(
                status_code=429,
                code="TOO_MANY_REQUESTS",
                message="Too many failed login attempts. Please try again in 5 minutes.",
                details={"retry_after_seconds": retry_after},
            )
        if state.blocked_until > 0.0:
            _login_attempts.pop(key, None)


def _record_login_failure(key: tuple[str, str]) -> None:
    now = time.monotonic()
    with _login_attempts_lock:
        if len(_login_attempts) >= _MAX_TRACKED_KEYS:
            _prune_expired_entries(now)
        state = _login_attempts.setdefault(key, _LoginAttemptState())
        _prune_stale_failures(state, now)
        state.failures.append(now)
        if len(state.failures) >= _MAX_LOGIN_FAILURES:
            state.blocked_until = now + _LOGIN_BLOCK_SECONDS
            state.failures.clear()


def _clear_login_failures(key: tuple[str, str]) -> None:
    with _login_attempts_lock:
        _login_attempts.pop(key, None)


def _is_production(settings: Settings) -> bool:
    return settings.env.strip().lower() == "production"


def _set_no_store_headers(response: Response) -> None:
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private"
    response.headers["Pragma"] = "no-cache"


def _attach_session_cookie(
    response: Response,
    session_res: AuthSessionResponse,
    remember_me: bool,
    settings: Settings,
) -> None:
    max_age = (
        settings.remember_me_ttl_days * 86400
        if remember_me
        else settings.session_ttl_hours * 3600
    )
    is_prod = _is_production(settings)
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=session_res.access_token,
        httponly=True,
        samesite="none" if is_prod else "lax",
        secure=is_prod,
        max_age=max_age,
        path="/",
    )
    _set_no_store_headers(response)


@router.post("/login", response_model=AuthSessionResponse)
def login(
    body: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthSessionResponse:
    """Authenticate with email or employee ID and password."""
    _set_no_store_headers(response)
    attempt_key = _login_attempt_key(body.identifier, request)
    _ensure_login_allowed(attempt_key)
    try:
        session_res = authenticate_user(
            db=db,
            identifier=body.identifier,
            password=body.password,
            remember_me=body.remember_me,
            settings=settings,
        )
    except AppError:
        _record_login_failure(attempt_key)
        raise
    _clear_login_failures(attempt_key)
    _attach_session_cookie(response, session_res, body.remember_me, settings)
    return session_res


@router.get("/demo-accounts", response_model=DemoAccountsResponse)
def demo_accounts(
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> DemoAccountsResponse:
    """List simulated hackathon demo accounts (no passwords exposed)."""
    _set_no_store_headers(response)
    if _is_production(settings) or not settings.enable_demo_auth:
        return DemoAccountsResponse(
            demo_enabled=False,
            notice="Demo accounts are disabled in production.",
            accounts=[],
        )
    return get_demo_accounts(db, settings)


@router.post("/demo-login", response_model=AuthSessionResponse)
def demo_login(
    body: DemoLoginRequest,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthSessionResponse:
    """Sign into a clearly labeled simulated role account (non-production hackathon mode only)."""
    _set_no_store_headers(response)
    if _is_production(settings) or not settings.enable_demo_auth:
        raise AppError(
            status_code=403,
            code="DEMO_DISABLED",
            message="Simulated demo sign-in is disabled in production mode.",
        )
    session_res = authenticate_demo_role(db=db, role=body.role, settings=settings)
    _attach_session_cookie(response, session_res, False, settings)
    return session_res


@router.post("/logout", response_model=MessageResponse)
def logout(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> MessageResponse:
    """Revoke current session token in SQLite and clear the session cookie."""
    revoke_session(db, extract_session_token(request))
    is_prod = _is_production(settings)
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        path="/",
        httponly=True,
        samesite="none" if is_prod else "lax",
        secure=is_prod,
    )
    _set_no_store_headers(response)
    return MessageResponse(message="Logged out successfully.")


@router.get("/me", response_model=UserProfileOut)
def me(
    response: Response,
    current_user: User = Depends(get_current_user),
) -> UserProfileOut:
    """Return authenticated user identity, role, scope, and permissions."""
    _set_no_store_headers(response)
    return to_user_profile(current_user)


@router.post("/forgot-password", response_model=ForgotPasswordResponse)
def forgot_password(
    body: ForgotPasswordRequest,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ForgotPasswordResponse:
    """Issue password reset token (never enumerates accounts)."""
    _set_no_store_headers(response)
    return request_password_reset(db, body.identifier, settings)


@router.post("/reset-password", response_model=MessageResponse)
def reset_password(
    body: ResetPasswordRequest,
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Complete password reset using a single-use token."""
    reset_password_with_token(db, body.token, body.new_password)
    return MessageResponse(message="Password updated. Please sign in with your new password.")


@router.post("/register", status_code=403)
def register_disabled() -> None:
    """Public self-registration is explicitly disabled."""
    raise AppError(
        status_code=403,
        code="REGISTRATION_DISABLED",
        message="Public registration is disabled. Accounts must be provisioned by a System Administrator.",
    )


@router.get("/users", response_model=UsersListResponse)
def list_users(
    role: RoleName | None = Query(default=None),
    is_active: bool | None = Query(default=None),
    limit: int | None = Query(default=None, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    _admin: User = Depends(require_roles("system_admin")),
    db: Session = Depends(get_db),
) -> UsersListResponse:
    """List all users (System Administrator only)."""
    return list_all_users(db, role=role, is_active=is_active, limit=limit, offset=offset)


@router.post("/users", response_model=UserProfileOut, status_code=201)
def create_user(
    body: CreateUserRequest,
    _admin: User = Depends(require_roles("system_admin")),
    db: Session = Depends(get_db),
) -> UserProfileOut:
    """Provision a new municipal account (System Administrator only)."""
    return create_managed_user(db, body)


@router.patch("/users/{user_id}", response_model=UserProfileOut)
def update_user(
    user_id: str,
    body: UpdateUserRequest,
    admin: User = Depends(require_roles("system_admin")),
    db: Session = Depends(get_db),
) -> UserProfileOut:
    """Update role, ward/team scope, or activation status (System Administrator only)."""
    return update_managed_user(db, user_id, body, acting_admin_id=admin.id)
