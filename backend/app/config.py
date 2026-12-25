from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List, Optional


def _normalize_database_url(url: str) -> str:
    """Normalize standard postgres:// or postgresql:// URLs to SQLAlchemy psycopg v3."""
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://"):]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://"):]
    return url


class Settings(BaseSettings):
    # Database (Neon Postgres: pooled for app traffic, direct/unpooled for migrations)
    database_url: str = "postgresql+psycopg://postgres:@127.0.0.1:5432/aadhira"
    database_url_unpooled: Optional[str] = None

    # Security & JWT
    jwt_secret_key: str = "default_secret_key_change_in_production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    # Server & CORS
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    port: int = 8000
    host: str = "0.0.0.0"
    frontend_base_url: str = "http://localhost:5173"
    timezone_name: str = "Asia/Kolkata"

    # Email Service Settings
    email_backend: str = "smtp"
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from_email: str = "noreply@aadhira.org"
    smtp_use_tls: bool = True

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    @property
    def sqlalchemy_database_url(self) -> str:
        return _normalize_database_url(self.database_url)

    @property
    def sqlalchemy_migration_url(self) -> str:
        return _normalize_database_url(self.database_url_unpooled or self.database_url)

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()



