"""Repeatable Gate A demo seed/reset script for Firebase emulators (Q12)."""

from __future__ import annotations

import os
import sys
from pathlib import Path

from firebase_admin import auth as firebase_auth

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.firebase import get_db  # noqa: E402
from scripts.seed_catalog import seed_catalog  # noqa: E402
from app.wallet_service import grant_demo_credit  # noqa: E402

DEMO_USERS = [
    {
        "email": "murtaza@modano.com",
        "password": "DemoPassword123!",
        "display_name": "Murtaza",
    },
    {
        "email": "ayesha@modano.com",
        "password": "DemoPassword123!",
        "display_name": "Ayesha",
    },
]


def _ensure_user(email: str, password: str, display_name: str) -> str:
    try:
        user = firebase_auth.get_user_by_email(email)
        return user.uid
    except firebase_auth.UserNotFoundError:
        user = firebase_auth.create_user(
            email=email,
            password=password,
            display_name=display_name,
        )
        return user.uid


def main() -> None:
    if os.getenv("FIREBASE_EMULATOR", "true").lower() != "true":
        raise SystemExit("Refusing to run demo seed outside Firebase emulator.")

    get_db()
    seed_catalog(reset=True)
    for spec in DEMO_USERS:
        uid = _ensure_user(spec["email"], spec["password"], spec["display_name"])
        grant_demo_credit(uid)
        print(f"Seeded demo user {spec['email']} ({uid}) with demo wallet credit.")
    print("Gate A demo seed complete.")


if __name__ == "__main__":
    main()
