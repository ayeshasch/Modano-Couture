"""Check the online accounts, fill the online shop, and write the two settings files to paste.

Usage (from the project folder):
    .venv/Scripts/python.exe backend/scripts/prepare_online.py

Reads .env.online and the key file downloaded from Firebase, both in the project
folder and both ignored by git. Writes .env.render and .env.vercel next to them.
No key is ever printed.
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import re
import secrets
import sys
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))


def _read(path: Path) -> dict[str, str]:
    values = {}
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        name, found, value = line.strip().partition("=")
        if found and not name.startswith("#"):
            values[name.strip()] = value.strip().strip("\"'")
    return values


def _address(value: str) -> str:
    """https://name.example, without anything after it."""
    found = re.match(r"(?:https?://)?([\w.-]+\.\w+)", value)
    return f"https://{found.group(1)}" if found else ""


def _key_file(folder: Path) -> Path | None:
    files = [*folder.glob("*firebase-adminsdk*.json"), *folder.glob("service-account*.json")]
    return max(files, key=lambda file: file.stat().st_mtime) if files else None


def settings_files(folder: Path) -> tuple[dict[str, str], dict[str, str], list[str]]:
    """The settings for the server and the website, and what is still missing."""
    mine = _read(folder / ".env.online")
    missing = [
        name
        for name in ("FIREBASE_WEB_API_KEY", "SUPABASE_URL", "SUPABASE_SECRET_KEY")
        if not mine.get(name)
    ]
    key_file = _key_file(folder)
    if key_file is None:
        missing.append("the key file downloaded from Firebase")
    if missing or key_file is None:
        return {}, {}, missing

    account = json.loads(key_file.read_text(encoding="utf-8"))
    project = str(account["project_id"])
    old = _read(folder / ".env.render") if (folder / ".env.render").exists() else {}
    website = _address(mine.get("VERCEL_ADDRESS", ""))
    server = _address(mine.get("RENDER_ADDRESS", ""))
    render = {
        "APP_ENV": "production",
        "FIREBASE_EMULATOR": "false",
        "FIREBASE_PROJECT_ID": project,
        "FIREBASE_SERVICE_ACCOUNT_B64": base64.b64encode(json.dumps(account).encode()).decode(),
        "SUPABASE_URL": _address(mine["SUPABASE_URL"]),
        "SUPABASE_SECRET_KEY": mine["SUPABASE_SECRET_KEY"],
        # Kept between runs, or every open picture link would stop working.
        "MEDIA_SIGNING_SECRET": old.get("MEDIA_SIGNING_SECRET") or secrets.token_urlsafe(48),
        "CORS_ORIGINS": website or "https://not-set-yet.invalid",
        # Free server: 512 MB of memory, enough for one 16 megapixel photo at a time.
        "MAX_IMAGE_PIXELS": "17000000",
        # Real AI pictures stay off online until they are switched on deliberately.
        "GEMINI_MOCK": "true",
        "GEMINI_SPEND_CAP_USD": "0",
    }
    vercel = {
        "NEXT_PUBLIC_API_BASE_URL": f"{server}/api/v1" if server else "",
        "NEXT_PUBLIC_FIREBASE_USE_EMULATOR": "false",
        "NEXT_PUBLIC_FIREBASE_API_KEY": mine["FIREBASE_WEB_API_KEY"],
        "NEXT_PUBLIC_FIREBASE_PROJECT_ID": project,
        "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN": f"{project}.firebaseapp.com",
    }
    return render, vercel, []


def _write(path: Path, values: dict[str, str]) -> None:
    path.write_text("".join(f"{k}={v}\n" for k, v in values.items()), encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--folder", type=Path, default=ROOT)
    parser.add_argument("--files-only", action="store_true", help="Do not contact any account.")
    args = parser.parse_args()

    render, vercel, missing = settings_files(args.folder)
    if missing:
        print("Still missing:", ", ".join(missing))
        return 1
    _write(args.folder / ".env.render", render)
    _write(args.folder / ".env.vercel", vercel)
    print("Settings: .env.render and .env.vercel are written.")
    if not vercel["NEXT_PUBLIC_API_BASE_URL"]:
        print("Still to come: RENDER_ADDRESS.")
    if args.files_only:
        return 0

    for name in ("FIRESTORE_EMULATOR_HOST", "FIREBASE_AUTH_EMULATOR_HOST"):
        os.environ.pop(name, None)
    os.environ.update(render)

    from app import supabase_storage
    from app.config import get_settings
    from app.firebase import get_bucket, get_db
    from scripts.seed_catalog import seed_catalog

    supabase_storage.ensure_private_bucket(get_settings().supabase_bucket)
    blob = get_bucket().blob(f"checks/{uuid.uuid4().hex}.txt")
    blob.upload_from_string(b"modano")
    if blob.download_as_bytes() != b"modano":
        print("Supabase returned something else than was stored.")
        return 1
    blob.delete()
    print("Pictures: Supabase works, and the bucket is private.")
    next(iter(get_db().collection("products").limit(1).stream()), None)
    print("Database: Firebase works.")
    print(f"Shop: {seed_catalog()} pieces are in the online shop.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
