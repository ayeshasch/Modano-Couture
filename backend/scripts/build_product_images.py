"""Build catalogue and merch pictures into frontend/public/sample-products."""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from app.garment_art import render_garment, template_for  # noqa: E402
from app.merch_catalog import merch_artwork  # noqa: E402
from app.sample_catalog import build_sample_products  # noqa: E402

OUT = ROOT / "frontend" / "public" / "sample-products"


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    count = 0
    for product in build_sample_products():
        picture = render_garment(
            template_for(product["name"], product["category"]), product["colours"][0]["hex"]
        )
        (OUT / f"{product['id']}.jpg").write_bytes(picture)
        count += 1
    for stem, template, colour, print_name in merch_artwork():
        (OUT / f"{stem}.jpg").write_bytes(render_garment(template, colour, print_name))
        count += 1
    print(f"Wrote {count} pictures to {OUT}")


if __name__ == "__main__":
    main()
