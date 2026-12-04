from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


DEFAULT_CORS_ORIGINS = (
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://apply-os-black.vercel.app",
)


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    app_name: str = "ApplyOS API"
    app_version: str = "1.0.0"
    database_url: str = "sqlite:///./applyos.db"
    redis_url: str = "redis://localhost:6379/0"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    google_client_id: str = ""
    google_client_secret: str = ""
    google_redirect_uri: str = "http://localhost:8000/api/outreach/gmail/callback"
    frontend_url: str = "http://localhost:3000"
    cors_origins: str = ",".join(DEFAULT_CORS_ORIGINS)

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        configured_origins = [origin.strip() for origin in self.cors_origins.split(",")]
        return list(
            dict.fromkeys(
                origin
                for origin in (*DEFAULT_CORS_ORIGINS, *configured_origins)
                if origin
            )
        )

    @property
    def has_gemini_key(self) -> bool:
        key = self.gemini_api_key.strip()
        return bool(key and key != "your_gemini_api_key_here")

    @property
    def has_google_oauth(self) -> bool:
        cid = self.google_client_id.strip()
        csec = self.google_client_secret.strip()
        return bool(
            cid
            and csec
            and cid != "your_google_client_id_here"
            and csec != "your_google_client_secret_here"
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()
