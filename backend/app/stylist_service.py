"""Personal stylist grounded in the live catalogue.

Matching is deterministic (words, colours, budget, saved palette), so it never
invents an item and costs nothing to run.
"""

from __future__ import annotations

import re
from typing import Any

from fastapi import Request
from pydantic import BaseModel, ConfigDict, Field

from app.catalog_service import catalog_view, list_active_products
from app.firebase import get_db
from app.palette_service import PALETTES_COLLECTION, colour_distance
from app.profile_service import profile_ref

_STOP = {
    "the", "and", "for", "with", "that", "this", "want", "need", "show", "find", "something",
    "some", "please", "can", "you", "give", "looking", "look", "wear", "what", "should", "like",
    "under", "below", "less", "than", "max", "pkr", "rs", "rupees", "budget", "within", "outfit",
    "have", "any", "are", "there", "get", "from", "his", "her", "him", "our", "your", "would",
}
_SYNONYMS = {
    "wedding": ["formal", "couture"], "mehndi": ["saffron", "mustard", "formal"],
    "eid": ["formal", "kurta"], "party": ["couture", "formal"], "evening": ["couture", "formal"],
    "office": ["formal", "tailored"], "work": ["formal", "tailored"],
    "interview": ["formal", "blazer"], "university": ["casual"], "college": ["casual"],
    "everyday": ["casual"], "summer": ["linen", "cotton"], "winter": ["wool", "knitwear"],
    "warm": ["wool", "knitwear"], "green": ["sage", "olive", "forest"], "yellow": ["mustard"],
    "red": ["rust", "terracotta", "burgundy"], "orange": ["terracotta", "rust"],
    "blue": ["navy"], "purple": ["plum"], "pink": ["blush"], "white": ["ivory", "cream"],
    "grey": ["charcoal"], "gray": ["charcoal"], "pants": ["trousers", "bottoms"],
    "shirt": ["blouse", "tops"], "gift": ["merch"], "print": ["exclusive"], "sweater": ["knitwear"],
}


class StylistRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    message: str = Field(min_length=2, max_length=500)
    max_price_minor: int | None = Field(default=None, gt=0)


class StylistItem(BaseModel):
    id: str
    name: str
    brand: str
    category: str
    price_minor: int
    image_url: str
    colours: list[str]
    sizes: list[str]
    reason: str


class StylistResponse(BaseModel):
    advice: str
    items: list[StylistItem]
    budget_minor: int | None = None
    used_palette: bool = False


def parse_budget_minor(message: str) -> int | None:
    """Read limits such as "under 10,000", "below 8k" or "budget 5000"."""
    match = re.search(
        r"(?:under|below|less than|up ?to|within|max(?:imum)?|budget(?: of| is)?)\s*"
        r"(?:pkr|rs\.?|rupees)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k)?\b",
        message.lower(),
    )
    if not match:
        return None
    value = float(match.group(1).replace(",", "")) * (1000 if match.group(2) else 1)
    return int(value * 100) or None


def _tokens(message: str) -> list[str]:
    words = [w for w in re.findall(r"[a-z]+", message.lower()) if len(w) > 2 and w not in _STOP]
    return list(dict.fromkeys(words))


def _haystack(product: dict[str, Any]) -> set[str]:
    text = " ".join(
        [
            str(product.get("name", "")),
            str(product.get("category", "")),
            str(product.get("brand", "")),
            str(product.get("description", "")),
            " ".join(str(tag) for tag in product.get("style_tags") or []),
            " ".join(str(c.get("name", "")) for c in product.get("colours") or []),
        ]
    ).lower()
    words = set(re.findall(r"[a-z]+", text))
    return words | {word[:-1] for word in words if word.endswith("s")}


def _score(product: dict[str, Any], tokens: list[str]) -> tuple[float, list[str]]:
    words = _haystack(product)
    name_words = set(re.findall(r"[a-z]+", str(product.get("name", "")).lower()))
    score, matched = 0.0, []
    for token in tokens:
        stem = token[:-1] if token.endswith("s") else token
        if token in words or stem in words:
            score += 3.0 if (token in name_words or stem in name_words) else 2.0
            matched.append(token)
        elif any(alt in words for alt in _SYNONYMS.get(token, [])):
            score += 1.0
            matched.append(token)
    return score, matched


def recommend_products(
    request: Request, uid: str, payload: StylistRequest, limit: int = 4
) -> StylistResponse:
    db = get_db()
    budget = payload.max_price_minor or parse_budget_minor(payload.message)
    if budget is None:
        profile = profile_ref(db, uid).get()
        saved = (profile.to_dict() or {}).get("default_budget_minor") if profile.exists else None
        budget = int(saved) if saved else None

    palette_snap = db.collection(PALETTES_COLLECTION).document(uid).get()
    best_hexes = (
        [str(c["hex"]) for c in (palette_snap.to_dict() or {}).get("best_colours", [])]
        if palette_snap.exists
        else []
    )

    available = [p for p in list_active_products() if int(p.get("stock", 0)) > 0]
    affordable = [
        p for p in available if budget is None or int(p.get("price_minor", 0)) <= budget
    ]
    if not affordable:
        cheapest = min((int(p["price_minor"]) for p in available), default=0)
        advice = "Nothing in the shop fits that budget right now."
        if cheapest:
            advice += f" The lowest price is PKR {cheapest // 100:,}."
        return StylistResponse(advice=advice, items=[], budget_minor=budget)

    tokens = _tokens(payload.message)
    ranked: list[tuple[float, bool, dict[str, Any], list[str]]] = []
    for product in affordable:
        score, matched = _score(product, tokens)
        hexes = [str(c.get("hex", "")) for c in product.get("colours") or [] if c.get("hex")]
        suits = bool(best_hexes) and any(
            colour_distance(a, b) < 22 for a in hexes for b in best_hexes
        )
        ranked.append((score, suits, product, matched))

    found = any(score > 0 for score, *_ in ranked)
    if tokens and not found:
        return StylistResponse(
            advice=(
                "I could not find a match for that in the shop. Try a garment, colour or "
                "occasion, for example 'olive kurta' or 'formal dress under 15,000'."
            ),
            items=[],
            budget_minor=budget,
        )
    if found:
        ranked = [row for row in ranked if row[0] > 0]
    ranked.sort(key=lambda row: (-row[0], not row[1], int(row[2]["price_minor"]), row[2]["id"]))

    items = []
    for _, suits, product, matched in ranked[:limit]:
        reasons = []
        if matched:
            reasons.append("matches " + ", ".join(matched[:3]))
        if suits:
            reasons.append("close to your palette")
        if budget is not None:
            reasons.append("within budget")
        view = catalog_view(request, product)
        items.append(
            StylistItem(
                id=str(product["id"]),
                name=str(product.get("name", "")),
                brand=str(product.get("brand", "")),
                category=str(product.get("category", "")),
                price_minor=int(product["price_minor"]),
                image_url=str(view.get("image_url") or ""),
                colours=[str(c.get("name", "")) for c in product.get("colours") or []],
                sizes=[str(size) for size in product.get("sizes") or []],
                reason=(", ".join(reasons) or "popular pick").capitalize(),
            )
        )

    first = items[0]
    advice = f"I would start with the {first.name} at PKR {first.price_minor // 100:,}."
    if len(items) > 1:
        advice += f" I also found {len(items) - 1} more that could work."
    if any("palette" in item.reason for item in items):
        advice += " Items marked 'close to your palette' suit the colours you saved."
    advice += " Tap Try on to see any of them on your photo."
    return StylistResponse(
        advice=advice, items=items, budget_minor=budget, used_palette=bool(best_hexes)
    )
