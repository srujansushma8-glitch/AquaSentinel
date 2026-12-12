"""Pydantic schemas for AquaSentinel authentication, sessions, RBAC, and user management."""

from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field

from app.core.security import RoleName


class LoginRequest(BaseModel):
    identifier: str = Field(min_length=2, max_length=128)
    password: str = Field(min_length=1, max_length=256)
    remember_me: bool = False


class DemoLoginRequest(BaseModel):
    role: RoleName


class ForgotPasswordRequest(BaseModel):
    identifier: str = Field(min_length=2, max_length=128)


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=16, max_length=256)
    new_password: str = Field(min_length=8, max_length=256)


class UserProfileOut(BaseModel):
    id: str
    employee_id: str
    email: str
    full_name: str
    role: RoleName
    role_label: str
    assigned_ward_id: Optional[str] = None
    assigned_team_id: Optional[str] = None
    is_active: bool
    is_demo: bool
    default_route: str
    permissions: list[str]
    last_login_at: Optional[datetime] = None


class AuthSessionResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_at: datetime
    redirect_to: str
    user: UserProfileOut


class DemoAccountInfo(BaseModel):
    role: RoleName
    role_label: str
    employee_id: str
    email: str
    full_name: str
    scope_summary: str
    default_route: str
    is_simulated_demo: bool = True


class DemoAccountsResponse(BaseModel):
    demo_enabled: bool
    notice: str
    accounts: list[DemoAccountInfo]


class ForgotPasswordResponse(BaseModel):
    message: str
    simulated_reset_token: Optional[str] = None


class MessageResponse(BaseModel):
    message: str


class CreateUserRequest(BaseModel):
    employee_id: str = Field(min_length=3, max_length=32)
    email: str = Field(min_length=5, max_length=128)
    full_name: str = Field(min_length=2, max_length=128)
    role: RoleName
    password: str = Field(min_length=8, max_length=256)
    assigned_ward_id: Optional[str] = None
    assigned_team_id: Optional[str] = None


class UpdateUserRequest(BaseModel):
    role: Optional[RoleName] = None
    assigned_ward_id: Optional[str] = None
    assigned_team_id: Optional[str] = None
    is_active: Optional[bool] = None


class UsersListResponse(BaseModel):
    count: int
    users: list[UserProfileOut]


class RepairStatusUpdateRequest(BaseModel):
    status: str = Field(pattern="^(acknowledged|investigating|in_progress|resolved)$")
    notes: str = Field(default="", max_length=500)
