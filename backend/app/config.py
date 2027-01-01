"""Environment-backed configuration. Never commit real secrets."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_ORIGINS = ["http://localhost:3000"]
DEFAULT_DEV_MEDIA_SIGNING_SECRET = "modano-local-emulator-media-signing-secret"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(str(ROOT / ".env"), str(ROOT / "backend/.env")),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_env: str = "development"
    api_prefix: str = "/api/v1"
    firebase_emulator: bool = True
    firebase_project_id: str = "demo-modano"
    # Hosted server only: the service account file, as base64 text.
    firebase_service_account_b64: str = ""
    firebase_auth_emulator_host: str = "127.0.0.1:9099"
    firestore_emulator_host: str = "127.0.0.1:8080"
    firebase_storage_emulator_host: str = "127.0.0.1:9199"
    storage_bucket: str = "demo-modano.firebasestorage.app"
    # Set both to keep pictures in a private Supabase bucket instead of Firebase Storage.
    supabase_url: str = ""
    supabase_secret_key: str = ""
    supabase_bucket: str = "modano-private"
    cors_origins: str = '["http://localhost:3000"]'
    max_upload_bytes: int = 5 * 1024 * 1024
    max_image_dimension: int = 6000
    max_image_pixels: int = 36_000_000
    media_signing_secret: str = DEFAULT_DEV_MEDIA_SIGNING_SECRET
    media_url_ttl_seconds: int = 900
    demo_initial_credit_minor: int = 500_000
    gemini_mock: bool = True
    gemini_api_key: str = ""
    gemini_text_model: str = ""
    gemini_image_model: str = ""
    gemini_embedding_model: str = ""
    # Features allowed to make paid calls when GEMINI_MOCK=false (comma separated).
    gemini_live_features: str = ""
    # Total USD that live calls may ever cost. Zero means no live calls at all.
    gemini_spend_cap_usd: float = Field(default=0.0, ge=0, le=10)
    gemini_spend_db: str = str(ROOT / "backend/data/gemini_spend.sqlite3")
    gemini_daily_quota: int = Field(default=40, ge=0)
    gemini_timeout_seconds: int = Field(default=120, ge=5, le=300)
    run_live_tests: bool = False
    rate_limit_default: str = "240/minute"

    @model_validator(mode="after")
    def validate_production_signing_secret(self) -> Settings:
        if (
            not self.firebase_emulator
            and self.media_signing_secret == DEFAULT_DEV_MEDIA_SIGNING_SECRET
        ):
            raise ValueError(
                "MEDIA_SIGNING_SECRET must be set to a private random value "
                "when FIREBASE_EMULATOR=false."
            )
        if bool(self.supabase_url) != bool(self.supabase_secret_key):
            raise ValueError("SUPABASE_URL and SUPABASE_SECRET_KEY must be set together.")
        if self.supabase_secret_key.startswith("sb_publishable_"):
            raise ValueError("SUPABASE_SECRET_KEY needs the secret key, not the publishable one.")
        return self

    @property
    def gemini_live_feature_list(self) -> list[str]:
        return [item.strip() for item in self.gemini_live_features.split(",") if item.strip()]

    @property
    def cors_origin_list(self) -> list[str]:
        raw = self.cors_origins.strip()
        if raw.startswith("["):
            try:
                parsed = json.loads(raw)
                if isinstance(parsed, list):
                    return [str(item) for item in parsed]
            except json.JSONDecodeError:
                pass
        return [item.strip() for item in raw.split(",") if item.strip()] or DEFAULT_ORIGINS


@lru_cache
def get_settings() -> Settings:
    return Settings()
