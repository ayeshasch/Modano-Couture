"""The settings files for the online server and website are complete and hold no laptop values."""

from __future__ import annotations

import base64
import json
from pathlib import Path

from app.config import Settings
from scripts.prepare_online import settings_files


def test_settings_are_built_from_the_two_files(tmp_path: Path) -> None:
    (tmp_path / ".env.online").write_text(
        "FIREBASE_WEB_API_KEY=web\nSUPABASE_URL=https://abc.supabase.co/rest/v1/\n"
        "SUPABASE_SECRET_KEY=sb_secret_x\nRENDER_ADDRESS=modano.onrender.com/\nVERCEL_ADDRESS=\n",
        encoding="utf-8",
    )
    assert settings_files(tmp_path)[2] == ["the key file downloaded from Firebase"]
    (tmp_path / "modano-firebase-adminsdk-1.json").write_text('{"project_id": "modano-1"}')
    render, vercel, missing = settings_files(tmp_path)
    assert missing == []
    settings = Settings(**{name.lower(): value for name, value in render.items()})  # type: ignore[arg-type]
    assert not settings.firebase_emulator and settings.gemini_mock
    assert settings.supabase_url == "https://abc.supabase.co"
    account = json.loads(base64.b64decode(settings.firebase_service_account_b64))
    assert account["project_id"] == settings.firebase_project_id == "modano-1"
    assert vercel["NEXT_PUBLIC_API_BASE_URL"] == "https://modano.onrender.com/api/v1"
    # Nothing secret may reach the website's settings, which every visitor can read.
    assert not {"sb_secret_x", render["MEDIA_SIGNING_SECRET"]} & set(vercel.values())
