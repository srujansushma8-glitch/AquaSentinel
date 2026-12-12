"""Pytest fixtures providing isolated WAL SQLite databases per test."""

from __future__ import annotations

from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


@pytest.fixture()
def client(tmp_path: Path) -> Generator[TestClient, None, None]:
    """Return a FastAPI TestClient backed by an isolated temporary SQLite DB."""
    db_file = tmp_path / "test_aquasentinel.db"
    test_settings = Settings(
        env="test",
        db_path=str(db_file),
        data_source="mock_adapter",
        seed_on_startup=True,
    )
    app = create_app(test_settings)
    with TestClient(app) as test_client:
        yield test_client
