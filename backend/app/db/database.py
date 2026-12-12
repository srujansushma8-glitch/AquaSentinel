"""SQLite WAL-mode SQLAlchemy engine and session management."""

from __future__ import annotations

from collections.abc import Generator
from pathlib import Path
from typing import Any

from sqlalchemy import Engine, create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import get_settings


class Base(DeclarativeBase):
    """Declarative base for all AquaSentinel SQLite tables."""


def configure_sqlite_pragmas(dbapi_connection: Any, _connection_record: Any) -> None:
    """Enable WAL mode, foreign keys, and busy timeout on every SQLite connection."""
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON;")
    cursor.execute("PRAGMA journal_mode=WAL;")
    cursor.execute("PRAGMA synchronous=NORMAL;")
    cursor.execute("PRAGMA busy_timeout=5000;")
    cursor.close()


def create_sqlite_engine(sqlite_url: str) -> Engine:
    """Build a SQLAlchemy engine tailored for SQLite (handles :memory: vs file)."""
    is_memory = sqlite_url.endswith(":memory:")
    kwargs: dict[str, Any] = {
        "connect_args": {"check_same_thread": False},
        "future": True,
    }
    if is_memory:
        kwargs["poolclass"] = StaticPool
    else:
        db_file = Path(sqlite_url.replace("sqlite:///", "", 1))
        db_file.parent.mkdir(parents=True, exist_ok=True)

    engine = create_engine(sqlite_url, **kwargs)
    event.listen(engine, "connect", configure_sqlite_pragmas)
    return engine


_settings = get_settings()
engine = create_sqlite_engine(_settings.sqlite_url)
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False, class_=Session)


def init_db(target_engine: Engine | None = None) -> None:
    """Create all declared SQLite tables if they do not exist."""
    from app.db import models  # noqa: F401  Ensure ORM metadata is registered.

    Base.metadata.create_all(bind=target_engine or engine)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a scoped SQLAlchemy session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
