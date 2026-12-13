"""SQLite WAL-mode SQLAlchemy engine and session management."""

from __future__ import annotations

from collections.abc import Generator
from pathlib import Path
from typing import Any

from alembic import command
from alembic.config import Config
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


def get_alembic_config(sqlite_url: str | None = None) -> Config:
    """Return an Alembic Config targeting backend/alembic.ini and the configured SQLite URL."""
    backend_root = Path(__file__).resolve().parents[2]
    cfg = Config(str(backend_root / "alembic.ini"))
    cfg.set_main_option("script_location", str(backend_root / "alembic").replace("%", "%%"))
    if sqlite_url:
        cfg.attributes["sqlalchemy_url"] = sqlite_url
        cfg.set_main_option("sqlalchemy.url", sqlite_url.replace("%", "%%"))
    cfg.attributes["skip_logging_config"] = True
    return cfg


def run_migrations(target_engine: Engine | None = None, revision: str = "head") -> None:
    """Apply pending Alembic migrations cleanly against an active SQLite engine."""
    active_engine = target_engine or engine
    cfg = get_alembic_config()
    with active_engine.connect() as connection:
        cfg.attributes["connection"] = connection
        command.upgrade(cfg, revision)
        connection.commit()


def init_db(target_engine: Engine | None = None) -> None:
    """Initialize or migrate all declared SQLite tables via Alembic."""
    from app.db import models  # noqa: F401  Ensure ORM metadata is registered.

    run_migrations(target_engine=target_engine or engine)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a scoped SQLAlchemy session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
