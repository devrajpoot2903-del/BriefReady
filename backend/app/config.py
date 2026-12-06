"""Application settings loaded from environment variables and backend/.env."""
from functools import lru_cache

from pydantic import SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    frontend_origin: str = "http://localhost:5173"
    gemini_api_key: SecretStr = SecretStr("")
    gemini_model: str = "gemini-2.5-flash"
    gemini_timeout_seconds: int = 30
    max_request_bytes: int = 65_536
    rate_limit_requests: int = 10
    rate_limit_window_seconds: int = 600
    trust_proxy_headers: bool = False

    @field_validator("frontend_origin")
    @classmethod
    def origin_must_be_explicit(cls, value: str) -> str:
        if not value.startswith(("http://", "https://")):
            raise ValueError("FRONTEND_ORIGIN must be an explicit http(s) origin, not a wildcard.")
        return value.rstrip("/")


@lru_cache
def get_settings() -> Settings:
    return Settings()
