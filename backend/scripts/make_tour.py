"""Record the demo account that visitors open on the website without a server.

Signs in to the local emulators, fills one account through the real API and saves every
answer with its pictures in frontend/public/tour. Nothing is written by hand, and no AI is paid.
"""

from __future__ import annotations

import io
import json
import re
import shutil
import sys
from pathlib import Path
from typing import Any

from fastapi.testclient import TestClient
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.config import get_settings  # noqa: E402
from app.firebase import get_app  # noqa: E402
from app.garment_service import CLOTHES_DIR  # noqa: E402
from app.main import create_app  # noqa: E402
from scripts.seed_demo import _ensure_user, _seed_wardrobe, _sign_in  # noqa: E402

FRONTEND = ROOT.parent / "frontend"
TOUR = FRONTEND / "public" / "tour"
GUEST = ("guest@modano.example", "Guest")
MEDIA = re.compile(r"^https?://[^/]+(/api/v1/media/([a-z-]+)/([^?/]+)\?.*)$")
ASKED = {
    "idea": [
        "Put a red saree with a gold border on me",
        "Which colours suit my face?",
        "Suggest something for a wedding",
        "Show me in a navy suit",
    ],
    "wardrobe": [
        "Make me an outfit from my wardrobe",
        "Something of mine for the office",
        "Which of my trousers should I wear?",
        "What do I own in olive?",
    ],
    "shop": [
        "Formal dress under PKR 20000",
        "Modano exclusive prints",
        "Which shop pieces are in my colours?",
        "Casual kurta",
    ],
}


class Recorder:
    def __init__(self) -> None:
        self.api = TestClient(create_app(), headers=_sign_in(GUEST[0]))
        self.saved: dict[str, Any] = {}

    def call(self, method: str, path: str, **extra: Any) -> Any:
        response = self.api.request(method, f"/api/v1{path}", **extra)
        if response.status_code >= 400:
            raise SystemExit(f"{method} {path}: {response.status_code} {response.text[:300]}")
        return response.json() if response.content else None

    def keep(self, method: str, path: str, **extra: Any) -> Any:
        """Record an answer under the address and words the website will ask with."""
        answer = self.call(method, path, **extra)
        asked = extra.get("params") or extra.get("json")
        self.saved[key(method, path, asked)] = self.with_pictures(answer)
        return answer

    def with_pictures(self, value: Any) -> Any:
        if isinstance(value, dict):
            return {k: self.with_pictures(v) for k, v in value.items()}
        if isinstance(value, list):
            return [self.with_pictures(v) for v in value]
        if isinstance(value, str) and (link := MEDIA.match(value)):
            return self.picture(link[1], f"{link[2]}-{link[3]}")
        return value

    def picture(self, address: str, name: str) -> str:
        target = TOUR / f"{name}.jpg"
        if not target.exists():
            answer = self.api.get(address)
            answer.raise_for_status()
            image = Image.open(io.BytesIO(answer.content)).convert("RGB")
            image.thumbnail((720, 960))
            image.save(target, quality=80, optimize=True)
        return f"/tour/{target.name}"


def key(method: str, path: str, asked: dict[str, Any] | None = None) -> str:
    """The same rule as in frontend/src/lib/tour.ts."""
    words = {k: v for k, v in (asked or {}).items() if v is not None}
    return f"{method} {path} {json.dumps(words, sort_keys=True, separators=(',', ':'))}"


def fill(r: Recorder) -> dict[str, str]:
    """Do what a member would do, so that every page has something on it."""
    r.call("PUT", "/profile", json={
        "full_name": GUEST[1], "consent_photo_processing": True, "height_value": 168,
        "height_unit": "cm", "weight_value": 60, "weight_unit": "kg", "chest_cm": 90,
        "waist_cm": 72, "hips_cm": 97, "usual_top_size": "M", "usual_bottom_size": "M",
        "style_preferences": ["Formal", "Casual"],
    })  # fmt: skip
    photo = r.call("POST", "/photos", files={
        "file": ("photo.jpg", (FRONTEND / "public/img/look-blazer.jpg").read_bytes(), "image/jpeg")
    })  # fmt: skip
    avatar = r.call("POST", "/avatar", json={
        "photo_id": photo["id"], "frame": "women", "adult_confirmed": True,
        "height_cm": 168, "chest_cm": 90, "waist_cm": 72, "hips_cm": 97,
    })  # fmt: skip
    r.call("PUT", f"/avatar/{avatar['id']}/current")
    r.keep("POST", "/color-analysis", json={"photo_id": photo["id"]})
    _seed_wardrobe(r.api, {})
    return {"photo": photo["id"], "avatar": avatar["id"]}


def shop_and_sell(r: Recorder) -> None:
    r.call("POST", "/wallet/demo-grant")
    shop = {p["name"]: p for p in r.call("GET", "/products", params={"limit": 100})["items"]}

    def choose(name: str) -> None:
        size = "M" if "M" in shop[name]["sizes"] else shop[name]["sizes"][0]
        r.call(
            "POST",
            "/cart/items",
            json={"product_id": shop[name]["id"], "size": size, "quantity": 1},
        )

    for name, order in (("Ajrak Star Dupatta", "tour-1"), ("Floral Ruffle Blouse", "tour-2")):
        choose(name)
        placed = r.call(
            "POST", "/orders/checkout", json={"idempotency_key": f"{order}-demo-account"}
        )
    r.call("POST", f"/orders/{placed['id']}/cancel")
    for name in ("Truck Art Bloom Top", "Olive Linen Shirt"):
        choose(name)
    for name, title, price in (
        ("cream_tweed_jacket", "Cream Tweed Jacket", 420_000),
        ("black_blouse", "Black Button Blouse", 190_000),
    ):
        image = r.call(
            "POST",
            "/garment-images",
            data={"title": title},
            files={"file": ("g.jpg", (CLOTHES_DIR / f"{name}.jpg").read_bytes(), "image/jpeg")},
        )
        if name == "black_blouse":
            r.call("POST", "/seller/thrift-listings", json={
                "title": title, "description": "Sample pre-loved piece for the demo.",
                "category": "Tops",
                "condition": "like_new", "ratings": {"fabric": 5, "colour": 5, "stitching": 4},
                "size": "M",
                "style_tags": ["Formal"], "price_minor": price, "garment_image_id": image["id"],
            })  # fmt: skip
        else:
            r.call("POST", "/seller/products", json={
                "name": title, "description": "Sample piece for the demo.", "category": "Outerwear",
                "sizes": ["S", "M"], "price_minor": price, "stock": 3,
                "garment_image_id": image["id"],
                "style_tags": ["Formal"],
            })  # fmt: skip
    r.call("POST", "/tailor-requests", json={
        "garment_type": "Emerald lehenga with a gold border", "budget_pkr": 25000,
        "measurements_note": "Height 168 cm, bust 90, waist 72, hips 97",
    })  # fmt: skip


def record(r: Recorder, ids: dict[str, str]) -> None:
    wear = {"avatar_id": ids["avatar"], "adult_confirmed": True}
    for source, questions in ASKED.items():
        for question in questions:
            reply = r.keep("POST", "/stylist", json={"message": question, "source": source})
            if reply["idea"]:
                r.keep(
                    "POST", "/tryon", json={**wear, "garment_source": "idea", "idea": reply["idea"]}
                )
    sketch = r.keep(
        "POST", "/design/generate", json={"prompt": "Emerald lehenga with a gold border"}
    )
    r.call(
        "POST",
        "/designs",
        json={k: sketch[k] for k in ("title", "category", "fabric", "fit", "notes")}
        | {"colours": [colour["hex"] for colour in sketch["colours"]]},
    )
    for undertone in ("warm", "cool", "neutral", "uncertain"):
        for contrast in ("low", "medium", "high"):
            for lightness in range(0, 101, 10):
                choice = {"undertone": undertone, "contrast": contrast, "lightness": lightness}
                r.keep("POST", "/palette/preview", json=choice)
    pieces = [
        ("product", p["id"]) for p in r.call("GET", "/products", params={"limit": 100})["items"]
    ]
    pieces += [("thrift", p["id"]) for p in r.call("GET", "/thrift/for-you")["items"]]
    pieces += [("wardrobe", p["id"]) for p in r.call("GET", "/garment-images")["items"]]
    shown = []
    for source, piece in pieces:
        made = r.keep(
            "POST", "/tryon", json={**wear, "garment_source": source, "garment_id": piece}
        )
        shown.append(made["id"])
        if source == "product":
            for fit in ("slim", "regular", "relaxed"):
                r.keep("GET", "/size-recommendation", params={"product_id": piece, "fit_type": fit})
    print("pictures worn:", len(shown))
    for path in (
        "/profile", "/photos", "/garment-images", "/designs", "/palette", "/cart", "/wallet",
        "/wallet/transactions", "/orders", "/orders/sales", "/tailor-requests", "/ai/status",
        "/seller/products", "/seller/thrift-listings", "/products", "/thrift/for-you", "/me",
    ):  # fmt: skip
        r.keep("GET", path, params={"limit": 100} if path == "/products" else None)
    avatars = r.keep("GET", "/ai-images", params={"kind": "avatar"})["items"]
    tried = r.call("GET", "/ai-images", params={"kind": "tryon"})["items"]
    # The gallery shows a few pictures, not one of every piece in the shop.
    few = r.with_pictures(tried[:3] + tried[-5:])
    r.saved[key("GET", "/ai-images", {"kind": "tryon"})] = {"items": few}
    r.saved[key("GET", "/ai-images")] = {"items": r.with_pictures(avatars) + few}
    for colours in (True, False):
        for size in (True, False):
            r.keep("GET", "/products/for-you", params={"my_colours": colours, "my_size": size})


def main() -> None:
    settings = get_settings()
    if not settings.firebase_emulator or not settings.gemini_mock:
        raise SystemExit(
            "The demo account is only recorded on the emulators, with AI switched off."
        )
    get_app()
    _ensure_user(*GUEST)
    # Start from an empty account, so recording again never doubles anything.
    Recorder().call("DELETE", "/account")
    _ensure_user(*GUEST)
    shutil.rmtree(TOUR, ignore_errors=True)
    TOUR.mkdir(parents=True)
    r = Recorder()
    ids = fill(r)
    shop_and_sell(r)
    record(r, ids)
    text = json.dumps(r.saved, separators=(",", ":"), ensure_ascii=False)
    (TOUR / "account.json").write_text(text, encoding="utf-8")
    left = sorted(set(re.findall(r"https?://[^\"\\ ]{1,60}", text)))
    print(
        "answers",
        len(r.saved),
        "size",
        len(text) // 1024,
        "KB, pictures",
        len(list(TOUR.glob("*.jpg"))),
        sum(f.stat().st_size for f in TOUR.iterdir()) // 1024,
        "KB, other addresses",
        left[:5],
    )


if __name__ == "__main__":
    main()
