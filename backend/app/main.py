"""AquaSentinel FastAPI application factory and lifespan hooks."""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import sessionmaker

from app.core.config import Settings, get_settings
from app.core.errors import RequestIDMiddleware, register_exception_handlers
from app.db.database import (
    SessionLocal,
    create_sqlite_engine,
    engine as default_engine,
    get_db,
    init_db,
)
from app.routers import (
    analytics,
    auth,
    health,
    incidents,
    priorities,
    public,
    recommendations,
    sensors,
    sync,
    wards,
)
from app.services.seed_service import seed_database_if_empty


def create_app(custom_settings: Settings | None = None) -> FastAPI:
    """Construct and configure the AquaSentinel FastAPI application."""
    settings = custom_settings or get_settings()
    active_engine = (
        create_sqlite_engine(settings.sqlite_url) if custom_settings else default_engine
    )
    active_session_local = (
        sessionmaker(bind=active_engine, autocommit=False, autoflush=False)
        if custom_settings
        else SessionLocal
    )

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        init_db(active_engine)
        if settings.seed_on_startup:
            db = active_session_local()
            try:
                seed_database_if_empty(db, settings)
            finally:
                db.close()
        yield

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "FastAPI backend, SQLite WAL offline-first persistence, and intelligence "
            "integration layer for the AquaSentinel water infrastructure platform."
        ),
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    if custom_settings is not None:

        def override_get_db():
            db = active_session_local()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db
        app.dependency_overrides[get_settings] = lambda: settings

    app.add_middleware(RequestIDMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_origin_regex=settings.cors_origin_regex.strip() or None,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    register_exception_handlers(app)

    for router_module in (
        health,
        auth,
        public,
        wards,
        sensors,
        incidents,
        priorities,
        recommendations,
        analytics,
        sync,
    ):
        app.include_router(router_module.router)

    return app


app = create_app()
