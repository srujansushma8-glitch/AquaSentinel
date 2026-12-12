"""Pytest fixtures providing isolated WAL SQLite databases and RBAC test clients."""

from __future__ import annotations

from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


@pytest.fixture()
def test_settings(tmp_path: Path) -> Settings:
    db_file = tmp_path / "test_aquasentinel.db"
    return Settings(
        env="test",
        db_path=str(db_file),
        data_source="mock_adapter",
        seed_on_startup=True,
    )


@pytest.fixture()
def anon_client(test_settings: Settings) -> Generator[TestClient, None, None]:
    """Return an unauthenticated FastAPI TestClient backed by an isolated SQLite DB."""
    app = create_app(test_settings)
    with TestClient(app) as tc:
        yield tc


@pytest.fixture()
def client(test_settings: Settings) -> Generator[TestClient, None, None]:
    """Return an authenticated System Administrator TestClient for integration tests."""
    app = create_app(test_settings)
    with TestClient(app) as tc:
        res = tc.post(
            "/api/auth/login",
            json={
                "identifier": "AS-ADM-001",
                "password": test_settings.demo_admin_password,
                "remember_me": False,
            },
        )
        assert res.status_code == 200, res.text
        yield tc
