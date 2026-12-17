from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    database_url: str = "sqlite:///./resume_matcher.db"
    jwt_secret: str = "dev-only-change-me-in-production-min-32-chars"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    rate_limit_max_requests: int = 30
    rate_limit_window_seconds: int = 60
    auth_rate_limit_max_requests: int = 10
    auth_rate_limit_window_seconds: int = 60
    login_lockout_max_failures: int = 5
    login_lockout_seconds: int = 60
    embedding_model_name: str = "all-MiniLM-L6-v2"
    max_file_size_mb: int = 5
    min_jd_length: int = 50
    max_jd_length: int = 25000

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def allowed_origin_list(self) -> list[str]:
        origins: list[str] = []
        for raw in self.allowed_origins.split(","):
            cleaned = raw.strip().rstrip("/")
            if cleaned and cleaned != "*" and cleaned not in origins:
                origins.append(cleaned)
        return origins or ["http://localhost:5173", "http://127.0.0.1:5173"]

    @property
    def max_file_size_bytes(self) -> int:
        return self.max_file_size_mb * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()
