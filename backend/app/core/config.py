"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

from app.core.security import is_strong_secret

BACKEND_ROOT = Path(__file__).resolve().parents[2]
_DEFAULT_DEMO_PASSWORDS = frozenset(
    {
        "AquaAdmin!2026",
        "CityEng!2026",
        "WardEng!2026",
        "CrewOps!2026",
    }
)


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
    secret_key: str = ""
    db_path: str = "data/aquasentinel.db"
    data_source: str = "mock_adapter"
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000,http://localhost:3001,http://127.0.0.1:3001"
    cors_origin_regex: str = r"^https://[a-zA-Z0-9-]+(?:-[a-zA-Z0-9-]+)*\.vercel\.app$"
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

    @model_validator(mode="after")
    def validate_security_posture(self) -> "Settings":
        """Enforce fail-closed secrets and disable demo auth by default in production."""
        normalized_env = self.env.strip().lower()
        self.env = normalized_env

        if normalized_env != "production":
            return self

        if "enable_demo_auth" not in self.model_fields_set:
            self.enable_demo_auth = False
        elif self.enable_demo_auth:
            raise ValueError("AQUASENTINEL_ENABLE_DEMO_AUTH cannot be enabled in production.")

        if self.expose_reset_token:
            raise ValueError("AQUASENTINEL_EXPOSE_RESET_TOKEN must be False in production.")

        if not is_strong_secret(self.secret_key):
            raise ValueError(
                "AQUASENTINEL_SECRET_KEY must be set to a strong secret (>= 32 characters, non-default) in production."
            )

        if (
            (not self.cors_origin_list and not self.cors_origin_regex.strip())
            or any(origin == "*" for origin in self.cors_origin_list)
            or self.cors_origin_regex.strip() in {"*", ".*"}
        ):
            raise ValueError(
                "AQUASENTINEL_CORS_ORIGINS must specify explicit origins without '*' in production."
            )

        if self.seed_on_startup:
            configured_passwords = (
                self.demo_admin_password,
                self.demo_city_password,
                self.demo_ward_password,
                self.demo_crew_password,
            )
            if any(not pw or pw in _DEFAULT_DEMO_PASSWORDS for pw in configured_passwords):
                raise ValueError(
                    "Production startup with seed_on_startup=True requires overriding default seeded passwords."
                )

        return self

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
