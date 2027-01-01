"""Thrift marketplace listings: owner CRUD, deterministic moderation and public browse.

Each listing is a single pre-loved garment (``stock`` is 0 or 1). Creating or
editing a listing never touches a wallet or ledger: sellers are only credited
when a buyer completes a sale (Q10, separate transactional settlement). A
listing becomes public only when it is active, has stock 1 and passed
deterministic moderation (``moderation_status == "approved"``).
"""

from __future__ import annotations

import re
import uuid
from datetime import UTC, datetime
from typing import Any

from fastapi import Request
from google.api_core.exceptions import FailedPrecondition
from google.cloud.firestore_v1.base_query import FieldFilter
from pydantic import BaseModel, Field, field_validator

from app.deps import CurrentUser
from app.errors import AppError, not_found
from app.firebase import get_db
from app.garment_service import build_garment_access_url
from app.outfit import worn_fields
from app.seller_product_service import (
    ALLOWED_SIZES,
    ALLOWED_STYLE_TAGS,
    MAX_PRICE_MINOR,
    SELLER_CATEGORIES,
    require_owned_garment_image,
)

THRIFT_COLLECTION = "thrift_listings"
CONDITIONS = ("new_with_tags", "like_new", "good", "fair")
STYLE_TAG_LIMIT = 4

_CONTACT_PATTERNS = (
    re.compile(r"https?://", re.IGNORECASE),
    re.compile(r"www\.", re.IGNORECASE),
    re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+"),
    re.compile(
        r"\b(?:whatsapp|instagram|facebook|telegram|tiktok|snapchat)\b",
        re.IGNORECASE,
    ),
    re.compile(r"(?<!\d)(?:\+?\d[\s-]?){10,}(?!\d)"),
)
_PROHIBITED_TERMS = (
    "replica",
    "counterfeit",
    "first copy",
    "fake brand",
    "fake designer",
)


class ThriftRatings(BaseModel):
    """How the seller rates the piece, from 1 (worn) to 5 (as new)."""

    fabric: int = Field(ge=1, le=5)
    colour: int = Field(ge=1, le=5)
    stitching: int = Field(ge=1, le=5)


class ThriftListingWrite(BaseModel):
    title: str = Field(min_length=3, max_length=120)
    description: str = Field(default="", max_length=2000)
    category: str = Field(min_length=1, max_length=60)
    condition: str = Field(min_length=1, max_length=30)
    size: str = Field(min_length=1, max_length=10)
    style_tags: list[str] = Field(default_factory=list, max_length=STYLE_TAG_LIMIT)
    price_minor: int = Field(gt=0, le=MAX_PRICE_MINOR)
    stock: int = Field(default=1, ge=0, le=1)
    garment_image_id: str = Field(min_length=1, max_length=80)
    ratings: ThriftRatings | None = None

    @field_validator("title", "category", "condition", "size", "garment_image_id")
    @classmethod
    def _non_blank(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("must not be blank")
        return stripped

    @field_validator("description")
    @classmethod
    def _strip_description(cls, value: str) -> str:
        return value.strip()

    @field_validator("style_tags")
    @classmethod
    def _clean_style_tags(cls, values: list[str]) -> list[str]:
        cleaned = [value.strip() for value in values]
        if any(not value for value in cleaned):
            raise ValueError("must not contain blank values")
        return cleaned


def _collection() -> Any:
    return get_db().collection(THRIFT_COLLECTION)


def _seller_name(user: CurrentUser) -> str:
    fallback = (user.email or "MODANO Seller").split("@")[0].replace(".", " ").strip()
    return (user.name or "").strip() or fallback.title() or "MODANO Seller"


def moderate_listing(title: str, description: str) -> tuple[str, str]:
    """Deterministic MVP moderation: prohibited items rejected, contact details held."""
    haystack = f"{title}\n{description}"
    lowered = haystack.lower()
    if any(term in lowered for term in _PROHIBITED_TERMS):
        return (
            "rejected",
            "Listing cannot be published: prohibited or counterfeit items are not allowed.",
        )
    if any(pattern.search(haystack) for pattern in _CONTACT_PATTERNS):
        return (
            "pending",
            "Listing is held for review: remove phone numbers, social handles, "
            "links or email addresses and save again.",
        )
    return ("approved", "")


def _validate_domain(payload: ThriftListingWrite) -> dict[str, Any]:
    if payload.category not in SELLER_CATEGORIES:
        raise AppError(
            422,
            "validation_error",
            f"Category must be one of: {', '.join(SELLER_CATEGORIES)}.",
        )
    if payload.condition not in CONDITIONS:
        raise AppError(
            422,
            "validation_error",
            f"Condition must be one of: {', '.join(CONDITIONS)}.",
        )
    if payload.size not in ALLOWED_SIZES:
        raise AppError(
            422,
            "validation_error",
            f"Size must be one of: {', '.join(ALLOWED_SIZES)}.",
        )
    style_tags = list(dict.fromkeys(payload.style_tags))
    if any(tag not in ALLOWED_STYLE_TAGS for tag in style_tags):
        raise AppError(
            422,
            "validation_error",
            "Style tags must be from: " + ", ".join(ALLOWED_STYLE_TAGS) + ".",
        )
    moderation_status, moderation_reason = moderate_listing(
        payload.title, payload.description
    )
    return {
        "title": payload.title,
        "description": payload.description,
        "category": payload.category,
        "condition": payload.condition,
        "size": payload.size,
        "style_tags": style_tags,
        "price_minor": payload.price_minor,
        "stock": payload.stock,
        "garment_image_id": payload.garment_image_id,
        "ratings": payload.ratings.model_dump() if payload.ratings else None,
        "moderation_status": moderation_status,
        "moderation_reason": moderation_reason,
    }


def _view(request: Request, record: dict[str, Any]) -> dict[str, Any]:
    view = {
        key: value
        for key, value in record.items()
        if key not in ("owner_uid", "moderation_checked_at", "buyer_uid", "order_id")
    }
    view.setdefault("description", "")
    view.setdefault("style_tags", [])
    view.setdefault("ratings", None)
    view.setdefault("picture_by_ai", False)
    view.setdefault("moderation_status", "approved")
    view.setdefault("moderation_reason", "")
    view.setdefault("archived_at", None)
    view.setdefault("sold_at", None)
    view.update(worn_fields(str(record.get("title") or ""), str(record.get("category") or "")))
    image_id = str(record.get("garment_image_id") or "")
    if image_id:
        url, _ = build_garment_access_url(request, image_id)
        view["image_url"] = url
    else:
        view["image_url"] = ""
    return view


def _get_owned_listing(
    listing_id: str, user: CurrentUser
) -> tuple[Any, dict[str, Any], Any]:
    ref = _collection().document(listing_id)
    snapshot = ref.get()
    if not snapshot.exists:
        raise not_found("Thrift listing not found.")
    record = snapshot.to_dict() or {}
    if record.get("owner_uid") != user.uid:
        raise not_found("Thrift listing not found.")
    return ref, record, snapshot.update_time


def _update_unchanged(ref: Any, updates: dict[str, Any], update_time: Any) -> None:
    """Save an edit only if nobody bought or changed the listing in the meantime."""
    try:
        ref.update(updates, option=get_db().write_option(last_update_time=update_time))
    except FailedPrecondition:
        raise AppError(
            409, "listing_changed", "This listing just changed. Refresh and try again."
        ) from None


def _is_publicly_browsable(record: dict[str, Any]) -> bool:
    return (
        record.get("status") == "active"
        and record.get("moderation_status") == "approved"
        and int(record.get("stock", 0)) == 1
    )


def _is_publicly_readable(record: dict[str, Any]) -> bool:
    return record.get("status") in ("active", "sold") and (
        record.get("moderation_status") == "approved"
    )


def create_thrift_listing(
    request: Request, user: CurrentUser, payload: ThriftListingWrite
) -> dict[str, Any]:
    fields = _validate_domain(payload)
    picture = require_owned_garment_image(fields["garment_image_id"], user)
    fields["picture_by_ai"] = bool(picture.get("original"))
    now = datetime.now(UTC)
    listing_id = f"thrift-{uuid.uuid4().hex}"
    record: dict[str, Any] = {
        "id": listing_id,
        "owner_uid": user.uid,
        "seller_id": user.uid,
        "seller_name": _seller_name(user),
        "currency": "PKR",
        "status": "active" if fields["stock"] == 1 else "sold",
        "image_url": "",
        "created_at": now,
        "updated_at": now,
        "archived_at": None,
        "sold_at": None if fields["stock"] == 1 else now,
        **fields,
    }
    _collection().document(listing_id).set(record)
    return _view(request, record)


def list_own_thrift_listings(
    request: Request, user: CurrentUser
) -> list[dict[str, Any]]:
    query = _collection().where(filter=FieldFilter("owner_uid", "==", user.uid))
    records = [
        record
        for doc in query.stream()
        if (record := (doc.to_dict() or {})) and record.get("id")
    ]
    records.sort(key=lambda record: str(record.get("id", "")))
    return [_view(request, record) for record in records]


def read_own_thrift_listing(
    request: Request, user: CurrentUser, listing_id: str
) -> dict[str, Any]:
    _, record, _ = _get_owned_listing(listing_id, user)
    return _view(request, record)


def update_thrift_listing(
    request: Request, user: CurrentUser, listing_id: str, payload: ThriftListingWrite
) -> dict[str, Any]:
    ref, record, update_time = _get_owned_listing(listing_id, user)
    if record.get("status") == "archived":
        raise AppError(409, "listing_archived", "Archived listings cannot be edited.")
    if record.get("status") == "sold" or int(record.get("stock", 0)) == 0:
        raise AppError(
            409,
            "listing_sold",
            "Sold listings cannot be edited or restocked.",
        )
    fields = _validate_domain(payload)
    picture = require_owned_garment_image(fields["garment_image_id"], user)
    fields["picture_by_ai"] = bool(picture.get("original"))
    now = datetime.now(UTC)
    updates: dict[str, Any] = {
        **fields,
        "updated_at": now,
        "status": "active" if fields["stock"] == 1 else "sold",
        "sold_at": None if fields["stock"] == 1 else now,
    }
    _update_unchanged(ref, updates, update_time)
    return _view(request, {**record, **updates})


def archive_thrift_listing(
    request: Request, user: CurrentUser, listing_id: str
) -> dict[str, Any]:
    ref, record, update_time = _get_owned_listing(listing_id, user)
    if record.get("status") == "sold" or int(record.get("stock", 0)) == 0:
        raise AppError(409, "listing_sold", "Sold listings cannot be archived.")
    if record.get("status") == "archived":
        return _view(request, record)
    now = datetime.now(UTC)
    updates = {"status": "archived", "archived_at": now, "updated_at": now}
    _update_unchanged(ref, updates, update_time)
    return _view(request, {**record, **updates})


def _public_records() -> list[dict[str, Any]]:
    records = [
        record
        for doc in _collection().stream()
        if (record := (doc.to_dict() or {})) and record.get("id")
    ]
    # Newest first, so a piece somebody just listed is seen at once.
    records.sort(key=lambda r: (str(r.get("created_at") or ""), str(r["id"])), reverse=True)
    return records


def _contains_ci(values: list[Any], expected: str) -> bool:
    target = expected.strip().lower()
    return any(str(value).strip().lower() == target for value in values)


def build_facets(records: list[dict[str, Any]]) -> dict[str, Any]:
    listed = [record for record in records if _is_publicly_browsable(record)]
    prices = [int(record.get("price_minor", 0)) for record in listed]
    sizes_set = {str(record.get("size", "")) for record in listed}
    sizes = sorted(
        sizes_set - {""},
        key=lambda value: (
            not value.isdigit(),
            int(value) if value.isdigit() else value,
        ),
    )
    return {
        "categories": sorted({str(item.get("category", "")) for item in listed} - {""}),
        "conditions": sorted({str(item.get("condition", "")) for item in listed} - {""}),
        "sizes": sizes,
        "styles": sorted(
            {
                str(tag)
                for item in listed
                for tag in item.get("style_tags", [])
                if str(tag)
            }
        ),
        "max_price_minor": max(prices) if prices else 0,
    }


def read_thrift_catalog(
    request: Request,
    *,
    q: str | None = None,
    category: str | None = None,
    condition: str | None = None,
    size: str | None = None,
    style: str | None = None,
    min_price_minor: int | None = None,
    max_price_minor: int | None = None,
    limit: int | None = 100,
    offset: int = 0,
) -> dict[str, Any]:
    all_records = _public_records()
    terms = [term for term in (q or "").lower().split() if term]
    matched: list[dict[str, Any]] = []
    for record in all_records:
        if not _is_publicly_browsable(record):
            continue
        haystack = " ".join(
            [
                str(record.get("title", "")),
                str(record.get("description", "")),
                str(record.get("category", "")),
                str(record.get("condition", "")),
                str(record.get("size", "")),
                " ".join(str(tag) for tag in record.get("style_tags", [])),
                str(record.get("seller_name", "")),
            ]
        ).lower()
        if terms and not all(term in haystack for term in terms):
            continue
        if category and str(record.get("category", "")).lower() != category.lower():
            continue
        if condition and str(record.get("condition", "")).lower() != condition.lower():
            continue
        if size and str(record.get("size", "")).lower() != size.lower():
            continue
        if style and not _contains_ci(list(record.get("style_tags", [])), style):
            continue
        price = int(record.get("price_minor", 0))
        if min_price_minor is not None and price < min_price_minor:
            continue
        if max_price_minor is not None and price > max_price_minor:
            continue
        matched.append(record)
    return {
        "items": [
            _view(request, record)
            for record in matched[offset : None if limit is None else offset + limit]
        ],
        "total": len(matched),
        "facets": build_facets(all_records),
    }


def read_public_thrift_listing(
    request: Request, listing_id: str
) -> dict[str, Any] | None:
    snapshot = _collection().document(listing_id).get()
    if not snapshot.exists:
        return None
    record = snapshot.to_dict() or {}
    if not record.get("id") or not _is_publicly_readable(record):
        return None
    return _view(request, record)

