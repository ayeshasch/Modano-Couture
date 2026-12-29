r"""Seed the deterministic 60-product sample catalogue and MODANO merch into Firestore.

Usage (from repo root, with emulators running):
    .\.venv\Scripts\python.exe backend\scripts\seed_catalog.py
    .\.venv\Scripts\python.exe backend\scripts\seed_catalog.py --reset

The script refuses non-emulator targets unless --allow-production is given, so
demo data cannot be written to a live Firebase project accidentally.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from app.config import get_settings  # noqa: E402
from app.firebase import get_db  # noqa: E402
from app.merch_catalog import build_merch_products  # noqa: E402
from app.sample_catalog import PRODUCTS_COLLECTION, build_sample_products  # noqa: E402


def seed_catalog(*, reset: bool = False) -> int:
    db = get_db()
    products = build_sample_products() + build_merch_products()
    if reset:
        for doc in db.collection(PRODUCTS_COLLECTION).stream():
            data = doc.to_dict() or {}
            if data.get("is_sample") or str(doc.id).startswith("sample-"):
                doc.reference.delete()
    batch = db.batch()
    for product in products:
        batch.set(
            db.collection(PRODUCTS_COLLECTION).document(product["id"]), product
        )
    batch.commit()
    return len(products)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Delete existing sample products before reseeding.",
    )
    parser.add_argument(
        "--allow-production",
        action="store_true",
        help="Allow writing sample data to a non-emulator Firebase project.",
    )
    args = parser.parse_args()

    if not get_settings().firebase_emulator and not args.allow_production:
        print(
            "Refusing to seed non-emulator Firestore without --allow-production.",
            file=sys.stderr,
        )
        return 2

    count = seed_catalog(reset=args.reset)
    print(f"Seeded {count} clearly labelled sample products into '{PRODUCTS_COLLECTION}'.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
