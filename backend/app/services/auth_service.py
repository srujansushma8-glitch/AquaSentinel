"""Authentication, session management, RBAC scoping, and user administration service."""

from __future__ import annotations

from datetime import timedelta
import uuid

from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.errors import AppError
from app.core.security import (
    ROLE_DEFAULT_ROUTES,
    ROLE_LABELS,
    ROLE_PERMISSIONS,
    generate_opaque_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.db.models import AuthSession, PasswordResetToken, User
from app.schemas.auth import (
    AuthSessionResponse,
    CreateUserRequest,
    DemoAccountInfo,
    DemoAccountsResponse,
    ForgotPasswordResponse,
    UpdateUserRequest,
    UserProfileOut,
    UsersListResponse,
)
from app.schemas.common import utc_now


def to_user_profile(user: User) -> UserProfileOut:
    return UserProfileOut(
        id=user.id,
        employee_id=user.employee_id,
        email=user.email,
        full_name=user.full_name,
        role=user.role,  # type: ignore[arg-type]
        role_label=ROLE_LABELS.get(user.role, user.role),
        assigned_ward_id=user.assigned_ward_id,
        assigned_team_id=user.assigned_team_id,
        is_active=user.is_active,
        is_demo=user.is_demo,
        default_route=ROLE_DEFAULT_ROUTES.get(user.role, "/dashboard"),
        permissions=ROLE_PERMISSIONS.get(user.role, []),
        last_login_at=user.last_login_at,
    )


def _find_user_by_identifier(db: Session, identifier: str) -> User | None:
    cleaned = identifier.strip().lower()
    return db.scalar(
        select(User).where(
            or_(
                func.lower(User.email) == cleaned,
                func.lower(User.employee_id) == cleaned,
            )
        )
    )


def _create_session_for_user(
    db: Session,
    user: User,
    remember_me: bool,
    settings: Settings,
) -> AuthSessionResponse:
    now = utc_now()
    ttl = (
        timedelta(days=settings.remember_me_ttl_days)
        if remember_me
        else timedelta(hours=settings.session_ttl_hours)
    )
    expires_at = now + ttl
    raw_token, token_digest = generate_opaque_token()

    db.add(
        AuthSession(
            id=f"sess-{uuid.uuid4().hex[:16]}",
            token_hash=token_digest,
            user_id=user.id,
            remember_me=remember_me,
            expires_at=expires_at,
            revoked_at=None,
            created_at=now,
            last_seen_at=now,
        )
    )
    user.last_login_at = now
    db.commit()
    db.refresh(user)

    redirect_to = ROLE_DEFAULT_ROUTES.get(user.role, "/dashboard")
    return AuthSessionResponse(
        access_token=raw_token,
        expires_at=expires_at,
        redirect_to=redirect_to,
        user=to_user_profile(user),
    )


def _issue_verified_session(
    db: Session,
    user: User,
    remember_me: bool,
    settings: Settings,
) -> AuthSessionResponse:
    if not user.is_active:
        raise AppError(
            status_code=403,
            code="ACCOUNT_DISABLED",
            message="This account has been deactivated by a System Administrator.",
        )
    return _create_session_for_user(db, user, remember_me=remember_me, settings=settings)


def authenticate_user(
    db: Session,
    identifier: str,
    password: str,
    remember_me: bool,
    settings: Settings,
) -> AuthSessionResponse:
    user = _find_user_by_identifier(db, identifier)
    if user is None:
        raise AppError(
            status_code=401,
            code="AUTH_FAILED",
            message="Invalid email/employee ID or password.",
        )

    user_id = user.id
    password_hash = user.password_hash
    # Release the SQLite read snapshot before CPU-bound PBKDF2 hashing so
    # concurrent writers cannot cause SQLITE_BUSY_SNAPSHOT during session commit.
    db.rollback()

    if not verify_password(password, password_hash):
        raise AppError(
            status_code=401,
            code="AUTH_FAILED",
            message="Invalid email/employee ID or password.",
        )

    fresh_user = db.get(User, user_id)
    if fresh_user is None:
        raise AppError(
            status_code=401,
            code="AUTH_FAILED",
            message="Invalid email/employee ID or password.",
        )
    return _issue_verified_session(db, fresh_user, remember_me=remember_me, settings=settings)


def authenticate_demo_role(
    db: Session,
    role: str,
    settings: Settings,
) -> AuthSessionResponse:
    if settings.env == "production" or not settings.enable_demo_auth:
        raise AppError(
            status_code=403,
            code="DEMO_DISABLED",
            message="Simulated demo sign-in is disabled in production mode.",
        )
    user = db.scalar(
        select(User).where(User.role == role, User.is_demo.is_(True))
    )
    if user is None:
        raise AppError(
            status_code=404,
            code="NOT_FOUND",
            message=f"Simulated demo account for role '{role}' not found.",
        )
    return _issue_verified_session(db, user, remember_me=False, settings=settings)


def get_demo_accounts(db: Session, settings: Settings) -> DemoAccountsResponse:
    if settings.env == "production" or not settings.enable_demo_auth:
        return DemoAccountsResponse(
            demo_enabled=False,
            notice="Demo accounts are disabled in production.",
            accounts=[],
        )

    users = db.scalars(
        select(User).where(User.is_demo.is_(True), User.is_active.is_(True))
    ).all()
    order = {"system_admin": 0, "city_engineer": 1, "ward_engineer": 2, "field_crew": 3}
    users_sorted = sorted(users, key=lambda u: order.get(u.role, 99))

    scopes = {
        "system_admin": "Full system access, user management & configuration",
        "city_engineer": "City-wide monitoring, incidents, equity impact & repair approvals",
        "ward_engineer": "Assigned ward monitoring (Ward 2) & incident coordination",
        "field_crew": "Assigned repair tasks (Crew Bravo / Ward 2) & status updates",
    }

    accounts = [
        DemoAccountInfo(
            role=u.role,  # type: ignore[arg-type]
            role_label=ROLE_LABELS.get(u.role, u.role),
            employee_id=u.employee_id,
            email=u.email,
            full_name=u.full_name,
            scope_summary=scopes.get(u.role, ""),
            default_route=ROLE_DEFAULT_ROUTES.get(u.role, "/dashboard"),
            is_simulated_demo=True,
        )
        for u in users_sorted
    ]
    return DemoAccountsResponse(
        demo_enabled=True,
        notice="Simulated hackathon evaluation accounts. No real municipal credentials.",
        accounts=accounts,
    )


def resolve_session_user(db: Session, raw_token: str) -> User:
    token_digest = hash_token(raw_token)
    now = utc_now()
    session = db.scalar(
        select(AuthSession).where(AuthSession.token_hash == token_digest)
    )
    if session is None or session.revoked_at is not None or session.expires_at <= now:
        raise AppError(
            status_code=401,
            code="UNAUTHENTICATED",
            message="Session is missing, expired, or has been revoked.",
        )

    user = db.get(User, session.user_id)
    if user is None or not user.is_active:
        raise AppError(
            status_code=401,
            code="UNAUTHENTICATED",
            message="Authenticated user account is unavailable or disabled.",
        )

    if session.last_seen_at is None or (now - session.last_seen_at).total_seconds() >= 60:
        session.last_seen_at = now
        db.commit()
    return user


def revoke_session(db: Session, raw_token: str | None) -> None:
    if not raw_token:
        return
    session = db.scalar(
        select(AuthSession).where(AuthSession.token_hash == hash_token(raw_token))
    )
    if session is not None and session.revoked_at is None:
        session.revoked_at = utc_now()
        try:
            db.commit()
        except SQLAlchemyError:
            db.rollback()
            raise


def request_password_reset(
    db: Session, identifier: str, settings: Settings
) -> ForgotPasswordResponse:
    user = _find_user_by_identifier(db, identifier)
    generic_msg = (
        "If an active AquaSentinel account matches that identifier, "
        "password reset instructions have been issued."
    )
    if user is None or not user.is_active:
        return ForgotPasswordResponse(message=generic_msg, simulated_reset_token=None)

    raw_token, token_digest = generate_opaque_token()
    now = utc_now()
    db.add(
        PasswordResetToken(
            id=f"rst-{uuid.uuid4().hex[:16]}",
            token_hash=token_digest,
            user_id=user.id,
            expires_at=now + timedelta(minutes=20),
            used_at=None,
            created_at=now,
        )
    )
    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise

    return ForgotPasswordResponse(
        message=generic_msg,
        simulated_reset_token=(
            raw_token
            if settings.expose_reset_token and settings.env != "production"
            else None
        ),
    )


def reset_password_with_token(db: Session, raw_token: str, new_password: str) -> None:
    now = utc_now()
    rec = db.scalar(
        select(PasswordResetToken).where(
            PasswordResetToken.token_hash == hash_token(raw_token)
        )
    )
    if rec is None or rec.used_at is not None or rec.expires_at <= now:
        raise AppError(
            status_code=400,
            code="INVALID_RESET_TOKEN",
            message="Password reset token is invalid or expired.",
        )

    user = db.get(User, rec.user_id)
    if user is None or not user.is_active:
        raise AppError(
            status_code=404,
            code="NOT_FOUND",
            message="User account not found.",
        )

    user.password_hash = hash_password(new_password)
    rec.used_at = now

    # Revoke all existing active sessions after password change
    active_sessions = db.scalars(
        select(AuthSession).where(
            AuthSession.user_id == user.id,
            AuthSession.revoked_at.is_(None),
        )
    ).all()
    for sess in active_sessions:
        sess.revoked_at = now

    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise


def list_all_users(
    db: Session,
    role: str | None = None,
    is_active: bool | None = None,
    limit: int | None = None,
    offset: int = 0,
) -> UsersListResponse:
    stmt = select(User).order_by(User.created_at.asc())
    if role is not None:
        stmt = stmt.where(User.role == role)
    if is_active is not None:
        stmt = stmt.where(User.is_active.is_(is_active))
    if offset > 0:
        stmt = stmt.offset(offset)
    if limit is not None:
        stmt = stmt.limit(limit)
    users = db.scalars(stmt).all()
    return UsersListResponse(
        count=len(users),
        users=[to_user_profile(u) for u in users],
    )


def create_managed_user(db: Session, body: CreateUserRequest) -> UserProfileOut:
    existing = db.scalar(
        select(User).where(
            or_(
                func.lower(User.email) == body.email.strip().lower(),
                func.lower(User.employee_id) == body.employee_id.strip().lower(),
            )
        )
    )
    if existing is not None:
        raise AppError(
            status_code=409,
            code="CONFLICT",
            message="A user with that email or employee ID already exists.",
        )

    user = User(
        id=f"usr-{uuid.uuid4().hex[:12]}",
        employee_id=body.employee_id.strip().upper(),
        email=body.email.strip().lower(),
        full_name=body.full_name.strip(),
        role=body.role,
        assigned_ward_id=body.assigned_ward_id.strip() if body.assigned_ward_id else None,
        assigned_team_id=body.assigned_team_id.strip() if body.assigned_team_id else None,
        password_hash=hash_password(body.password),
        is_active=True,
        is_demo=False,
        created_at=utc_now(),
        last_login_at=None,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise AppError(
            status_code=409,
            code="CONFLICT",
            message="A user with that email or employee ID already exists.",
        ) from exc
    except SQLAlchemyError:
        db.rollback()
        raise
    db.refresh(user)
    return to_user_profile(user)


def update_managed_user(
    db: Session, user_id: str, body: UpdateUserRequest, acting_admin_id: str
) -> UserProfileOut:
    user = db.get(User, user_id)
    if user is None:
        raise AppError(status_code=404, code="NOT_FOUND", message="User not found.")

    if body.is_active is False and user.id == acting_admin_id:
        raise AppError(
            status_code=400,
            code="VALIDATION_ERROR",
            message="System Administrator cannot deactivate their own active account.",
        )

    if body.role is not None:
        user.role = body.role
    if body.assigned_ward_id is not None:
        user.assigned_ward_id = body.assigned_ward_id.strip() or None
    if body.assigned_team_id is not None:
        user.assigned_team_id = body.assigned_team_id.strip() or None
    if body.is_active is not None:
        user.is_active = body.is_active
        if not body.is_active:
            active_sessions = db.scalars(
                select(AuthSession).where(
                    AuthSession.user_id == user.id,
                    AuthSession.revoked_at.is_(None),
                )
            ).all()
            now = utc_now()
            for sess in active_sessions:
                sess.revoked_at = now

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise AppError(
            status_code=409,
            code="CONFLICT",
            message="User update conflicted with an existing record.",
        ) from exc
    except SQLAlchemyError:
        db.rollback()
        raise
    db.refresh(user)
    return to_user_profile(user)
