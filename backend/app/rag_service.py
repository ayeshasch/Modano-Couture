"""RAG service over the Firestore product catalog using cached Gemini embeddings."""

from __future__ import annotations

import logging
import math
from typing import Any

from app.ai.gemini_client import embed_texts, generate_text
from app.cart_service import PRODUCTS_COLLECTION
from app.firebase import get_db

logger = logging.getLogger("modano.rag")

_PRODUCT_EMBED_CACHE: dict[str, list[float]] = {}


def _cosine(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b, strict=False))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    if na == 0.0 or nb == 0.0:
        return 0.0
    return dot / (na * nb)


def _keyword_score(query: str, prod: dict[str, Any]) -> float:
    tokens = [t.strip().lower() for t in query.split() if len(t.strip()) > 2]
    haystack = " ".join(
        [
            str(prod.get("name", "")),
            str(prod.get("category", "")),
            str(prod.get("brand", "")),
            str(prod.get("description", "")),
            " ".join(str(t) for t in (prod.get("style_tags") or [])),
        ]
    ).lower()
    return sum(1.0 for t in tokens if t in haystack)


def rag_recommend_products(
    *,
    uid: str,
    query: str,
    max_price_minor: int | None = None,
    limit: int = 5,
) -> dict[str, Any]:
    db = get_db()
    candidates: list[dict[str, Any]] = []
    for snap in db.collection(PRODUCTS_COLLECTION).stream():
        prod = snap.to_dict() or {}
        if prod.get("status") == "archived" or int(prod.get("stock", 0)) <= 0:
            continue
        price = int(prod.get("price_minor", 0))
        if max_price_minor is not None and price > max_price_minor:
            continue
        candidates.append({"id": snap.id, **prod})

    if not candidates:
        return {
            "advice": "No in-stock catalog items matched your budget.",
            "items": [],
        }

    # Fast deterministic pre-ranking keeps RAG responsive without 60 sequential API calls.
    candidates.sort(key=lambda c: (-_keyword_score(query, c), int(c.get("price_minor", 0))))
    shortlist = candidates[: max(limit * 3, 12)]

    top_items: list[dict[str, Any]]
    try:
        q_vec = embed_texts(texts=[query])[0]
        missing = [
            c for c in shortlist if c["id"] not in _PRODUCT_EMBED_CACHE
        ]
        if missing:
            texts = [
                f"{c.get('name', '')} {c.get('category', '')} {c.get('brand', '')} {c.get('description', '')}"
                for c in missing
            ]
            vecs = embed_texts(texts=texts)
            for c, v in zip(missing, vecs, strict=False):
                _PRODUCT_EMBED_CACHE[c["id"]] = v

        scored = [
            (_cosine(q_vec, _PRODUCT_EMBED_CACHE[c["id"]]), c)
            for c in shortlist
        ]
        scored.sort(key=lambda pair: -pair[0])
        top_items = [pair[1] for pair in scored[:limit]]
    except Exception as exc:
        logger.warning("Embedding lookup failed; falling back to keyword ranking: %s", exc)
        top_items = shortlist[:limit]

    context_lines = [
        f"- {item.get('name')} ({item.get('brand')}, {item.get('category')}, PKR {int(item.get('price_minor', 0)) // 100})"
        for item in top_items
    ]
    prompt = (
        "You are MODANO's personal stylist. Recommend outfits from ONLY these verified catalog items:\n"
        + "\n".join(context_lines)
        + f"\nUser request: {query}\nKeep the response concise and grounded in the listed items."
    )
    ai_res = generate_text(uid=uid, prompt=prompt, prompt_version="stylist_rag_v1")
    return {
        "advice": ai_res["text"],
        "model": ai_res["model"],
        "items": top_items,
    }
