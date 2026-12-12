"""Shared schema primitives, UTC timestamp validation, and error models."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Annotated, Any

from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict, PlainSerializer


def utc_now() -> datetime:
    """Return current timezone-aware UTC datetime."""
    return datetime.now(timezone.utc)


def format_utc_iso(dt: datetime) -> str:
    """Format a datetime into canonical UTC ISO-8601 string with Z suffix."""
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    dt_utc = dt.astimezone(timezone.utc)
    return dt_utc.strftime("%Y-%m-%dT%H:%M:%S.") + f"{dt_utc.microsecond // 1000:03d}Z"


def validate_utc_timestamp(value: Any) -> datetime:
    """Parse ISO-8601 timestamp and require explicit timezone information."""
    if isinstance(value, datetime):
        if value.tzinfo is None:
            raise ValueError("Timestamp must include explicit UTC or timezone offset.")
        return value.astimezone(timezone.utc)
    if isinstance(value, str):
        raw = value.strip()
        if not raw:
            raise ValueError("Timestamp string cannot be empty.")
        normalized = raw.replace("Z", "+00:00")
        parsed = datetime.fromisoformat(normalized)
        if parsed.tzinfo is None:
            raise ValueError("Timestamp must include explicit timezone (e.g. Z suffix).")
        return parsed.astimezone(timezone.utc)
    raise ValueError("Invalid timestamp type; expected ISO-8601 string or datetime.")


UTCTimestamp = Annotated[
    datetime,
    BeforeValidator(validate_utc_timestamp),
    AfterValidator(lambda dt: dt.astimezone(timezone.utc)),
    PlainSerializer(format_utc_iso, return_type=str),
]


class APIModel(BaseModel):
    """Base Pydantic model configured for ORM extraction and strict schema consistency."""

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class ErrorDetail(APIModel):
    """Error payload body inside ErrorEnvelope."""

    code: str
    message: str
    details: dict[str, Any] | list[Any] = {}
    request_id: str
    timestamp: UTCTimestamp


class ErrorEnvelope(APIModel):
    """Standard AquaSentinel JSON error response."""

    error: ErrorDetail
