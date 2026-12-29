"""Deterministic budget-first shopping search (T9.4 & Q13)."""

from __future__ import annotations

from typing import Any

from fastapi import Request
from pydantic import BaseModel, ConfigDict, Field

from app.cart_service import PRODUCTS_COLLECTION
from app.catalog_service import catalog_view
from app.firebase import get_db


class BudgetSearchRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    query: str = Field(default="", max_length=200)
    category: str | None = Field(default=None, max_length=60)
    colour: str | None = Field(default=None, max_length=32)
    min_price_minor: int = Field(default=0, ge=0)
    max_price_minor: int = Field(gt=0, le=100_000_000)
    limit: int = Field(default=12, ge=1, le=50)


class BudgetSearchItem(BaseModel):
    id: str
    name: str
    brand: str
    category: str
    price_minor: int
    currency: str = "PKR"
    stock: int
    colour: str | None = None
    image_url: str | None = None
    score: float
    is_sample: bool = False


class BudgetSearchResponse(BaseModel):
    within_budget: list[BudgetSearchItem]
    above_budget: list[BudgetSearchItem]
    total_within_budget: int


def _score_product(
    prod: dict[str, Any],
    *,
    tokens: list[str],
    category: str | None,
    colour: str | None,
) -> float:
    score = 0.0
    if category and str(prod.get("category", "")).lower() == category.lower():
        score += 3.0
    names = [str(c.get("name", "")).lower() for c in prod.get("colours") or []]
    if colour and colour.lower() in names:
        score += 2.0
    haystack = " ".join(
        [
            str(prod.get("name", "")),
            str(prod.get("description", "")),
            str(prod.get("brand", "")),
            str(prod.get("category", "")),
            " ".join(str(t) for t in (prod.get("style_tags") or [])),
            " ".join(names),
        ]
    ).lower()
    for tok in tokens:
        if tok in haystack:
            score += 1.0
    return score


def search_within_budget(
    request: Request, payload: BudgetSearchRequest
) -> BudgetSearchResponse:
    db = get_db()
    tokens = [t.strip().lower() for t in payload.query.split() if t.strip()]

    within: list[BudgetSearchItem] = []
    above: list[BudgetSearchItem] = []

    for snap in db.collection(PRODUCTS_COLLECTION).stream():
        prod = snap.to_dict() or {}
        if prod.get("status") == "archived" or int(prod.get("stock", 0)) <= 0:
            continue
        price = int(prod.get("price_minor", 0))
        if price < payload.min_price_minor:
            continue

        score = _score_product(
            prod,
            tokens=tokens,
            category=payload.category,
            colour=payload.colour,
        )
        if score == 0 and (tokens or payload.category or payload.colour):
            continue
        item = BudgetSearchItem(
            id=snap.id,
            name=str(prod.get("name") or prod.get("title") or snap.id),
            brand=str(prod.get("brand") or prod.get("seller_name") or "MODANO"),
            category=str(prod.get("category") or ""),
            price_minor=price,
            stock=int(prod.get("stock", 0)),
            colour=next((str(c.get("name")) for c in prod.get("colours") or []), None),
            image_url=catalog_view(request, prod).get("image_url"),
            score=score,
            is_sample=bool(prod.get("is_sample", False)),
        )
        if price <= payload.max_price_minor:
            within.append(item)
        else:
            above.append(item)

    within.sort(key=lambda x: (-x.score, x.price_minor, x.id))
    above.sort(key=lambda x: (x.price_minor, -x.score, x.id))

    return BudgetSearchResponse(
        within_budget=within[: payload.limit],
        above_budget=above[:5] if not within else [],
        total_within_budget=len(within),
    )
