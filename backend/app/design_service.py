"""Owner-scoped saved wardrobe designs service (T7.3)."""

from __future__ import annotations

import re
import uuid
from datetime import UTC, datetime
from typing import Any

from fastapi import Request
from google.cloud import firestore
from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.deps import CurrentUser
from app.errors import AppError
from app.firebase import get_db
from app.garment_service import (
    DESIGN_PURPOSE,
    GARMENT_IMAGES_COLLECTION,
    GARMENT_PURPOSE,
    build_garment_access_url,
    delete_garment_image,
)
from app.seller_product_service import SELLER_CATEGORIES, require_owned_garment_image

DESIGNS_COLLECTION = "designs"
_HEX_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")


def _now_iso() -> str:
    return datetime.now(UTC).isoformat()


class DesignCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=3, max_length=120)
    category: str
    colours: list[str] = Field(default_factory=list, max_length=4)
    fabric: str = Field(default="", max_length=60)
    fit: str = Field(default="", max_length=40)
    notes: str = Field(default="", max_length=500)
    garment_image_id: str | None = Field(default=None, max_length=128)

    @field_validator("title", "fabric", "fit", "notes", mode="before")
    @classmethod
    def _strip_text(cls, value: Any) -> str:
        return str(value or "").strip()

    @field_validator("category")
    @classmethod
    def _validate_category(cls, value: str) -> str:
        cleaned = value.strip()
        if cleaned not in SELLER_CATEGORIES:
            raise ValueError(f"Category must be one of: {', '.join(SELLER_CATEGORIES)}.")
        return cleaned

    @field_validator("colours")
    @classmethod
    def _validate_colours(cls, values: list[str]) -> list[str]:
        cleaned: list[str] = []
        for item in values:
            c = item.strip().upper()
            if not _HEX_RE.match(c):
                raise ValueError("Each colour must be a valid 6-digit hex code like #C8A97E.")
            if c not in cleaned:
                cleaned.append(c)
        return cleaned


class DesignRecord(BaseModel):
    id: str
    owner_uid: str
    title: str
    category: str
    colours: list[str]
    fabric: str
    fit: str
    notes: str
    garment_image_id: str | None = None
    image_url: str | None = None
    source: str
    created_at: str


class DesignListResponse(BaseModel):
    items: list[DesignRecord]


class DesignDeleteResponse(BaseModel):
    deleted: bool
    id: str


def _to_record(doc_id: str, data: dict[str, Any], request: Request) -> DesignRecord:
    garment_image_id = data.get("garment_image_id")
    image_url: str | None = None
    if isinstance(garment_image_id, str) and garment_image_id:
        image_url, _ = build_garment_access_url(request, garment_image_id)
    return DesignRecord(
        id=doc_id,
        owner_uid=str(data.get("owner_uid", "")),
        title=str(data.get("title", "")),
        category=str(data.get("category", "")),
        colours=[str(c) for c in (data.get("colours") or [])],
        fabric=str(data.get("fabric", "")),
        fit=str(data.get("fit", "")),
        notes=str(data.get("notes", "")),
        garment_image_id=garment_image_id if isinstance(garment_image_id, str) else None,
        image_url=image_url,
        source=str(data.get("source", "manual")),
        created_at=str(data.get("created_at", "")),
    )


def create_design(
    *,
    user: CurrentUser,
    payload: DesignCreateRequest,
    request: Request,
) -> DesignRecord:
    db = get_db()
    garment_image_id = payload.garment_image_id.strip() if payload.garment_image_id else None
    if garment_image_id:
        require_owned_garment_image(
            garment_image_id, user, purposes=(GARMENT_PURPOSE, DESIGN_PURPOSE)
        )

    design_id = f"design-{uuid.uuid4().hex}"
    doc_data: dict[str, Any] = {
        "id": design_id,
        "owner_uid": user.uid,
        "title": payload.title,
        "category": payload.category,
        "colours": payload.colours,
        "fabric": payload.fabric,
        "fit": payload.fit,
        "notes": payload.notes,
        "garment_image_id": garment_image_id,
        "source": "manual",
        "created_at": _now_iso(),
    }
    db.collection(DESIGNS_COLLECTION).document(design_id).set(doc_data)
    return _to_record(design_id, doc_data, request)


def list_designs(*, uid: str, request: Request) -> list[DesignRecord]:
    db = get_db()
    docs = (
        db.collection(DESIGNS_COLLECTION)
        .where(filter=firestore.FieldFilter("owner_uid", "==", uid))
        .stream()
    )
    items = [_to_record(doc.id, doc.to_dict() or {}, request) for doc in docs]
    items.sort(key=lambda item: item.created_at, reverse=True)
    return items


def delete_design(*, uid: str, design_id: str) -> DesignDeleteResponse:
    db = get_db()
    ref = db.collection(DESIGNS_COLLECTION).document(design_id)
    snap = ref.get()
    if not snap.exists:
        raise AppError(status_code=404, code="design_not_found", message="Design not found.")
    data = snap.to_dict() or {}
    if data.get("owner_uid") != uid:
        raise AppError(status_code=404, code="design_not_found", message="Design not found.")
    ref.delete()
    image_id = str(data.get("garment_image_id") or "")
    if image_id:
        image = db.collection(GARMENT_IMAGES_COLLECTION).document(image_id).get()
        if image.exists and (image.to_dict() or {}).get("purpose") == DESIGN_PURPOSE:
            try:
                delete_garment_image(CurrentUser(uid=uid), image_id)
            except AppError:
                pass  # Still used by a listing, so it has to stay.
    return DesignDeleteResponse(deleted=True, id=design_id)
