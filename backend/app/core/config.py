"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Runtime settings for AquaSentinel FastAPI service."""

    model_config = SettingsConfigDict(
        env_prefix="AQUASENTINEL_",
        env_file=str(BACKEND_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "AquaSentinel Intelligence API"
    app_version: str = "0.1.0"
    env: str = "development"
    db_path: str = "data/aquasentinel.db"
    data_source: str = "mock_adapter"
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000,http://localhost:3001,http://127.0.0.1:3001"
    srujan_engine_url: str = ""
    seed_on_startup: bool = True
    enable_demo_auth: bool = True
    expose_reset_token: bool = False
    session_ttl_hours: int = 8
    remember_me_ttl_days: int = 14
    demo_admin_password: str = "AquaAdmin!2026"
    demo_city_password: str = "CityEng!2026"
    demo_ward_password: str = "WardEng!2026"
    demo_crew_password: str = "CrewOps!2026"

    @property
    def resolved_db_path(self) -> Path:
        """Resolve SQLite path relative to backend root unless absolute."""
        raw = Path(self.db_path)
        return raw if raw.is_absolute() else (BACKEND_ROOT / raw)

    @property
    def sqlite_url(self) -> str:
        """SQLAlchemy connection URL for the configured SQLite database."""
        if self.db_path == ":memory:":
            return "sqlite:///:memory:"
        return f"sqlite:///{self.resolved_db_path.as_posix()}"

    @property
    def cors_origin_list(self) -> list[str]:
        """Parse comma-separated CORS origins cleanly."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    """Return cached Settings instance."""
    return Settings()
