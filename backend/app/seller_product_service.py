"""Seller-owned product creation, editing, archiving and listing.

Seller products live in the shared ``products`` catalogue collection with an
``owner_uid`` field so catalog reads can merge them with the synthetic sample
catalogue. Ownership is always checked against the verified token uid; other
sellers receive 404 without learning whether the product exists. Product
images must reference an uploaded ``garment_images`` record owned by the same
seller and are exposed through short-lived signed URLs.
"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any

from fastapi import Request
from google.cloud.firestore_v1.base_query import FieldFilter
from pydantic import BaseModel, Field, field_validator

from app.deps import CurrentUser
from app.errors import AppError, not_found
from app.firebase import get_db
from app.garment_service import (
    GARMENT_IMAGES_COLLECTION,
    GARMENT_PURPOSE,
    build_garment_access_url,
)
from app.sample_catalog import PRODUCTS_COLLECTION

SELLER_CATEGORIES = (
    "Dresses",
    "Tops",
    "Outerwear",
    "Bottoms",
    "Knitwear",
    "Co-ords",
    "Menswear",
    "Suiting",
    "Kurta & Shalwar",
    "Formal",
    "Accessories",
)
ALLOWED_STYLE_TAGS = ("Casual", "Formal", "Streetwear", "Couture")
ALLOWED_SIZES = ("XS", "S", "M", "L", "XL", "28", "30", "32", "34", "36")
MAX_PRICE_MINOR = 1_000_000_000
MAX_STOCK = 9999
SELLER_PRODUCT_NOTICE = "Seller-listed product (not a sample item)."


class ColourInput(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    hex: str = Field(pattern=r"^#[0-9A-Fa-f]{6}$")

    @field_validator("name")
    @classmethod
    def _non_blank_name(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("must not be blank")
        return stripped


class ProductWrite(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    description: str = Field(default="", max_length=2000)
    category: str = Field(min_length=1, max_length=60)
    style_tags: list[str] = Field(default_factory=list, max_length=4)
    colours: list[ColourInput] = Field(default_factory=list, max_length=5)
    sizes: list[str] = Field(min_length=1, max_length=12)
    price_minor: int = Field(gt=0, le=MAX_PRICE_MINOR)
    stock: int = Field(ge=0, le=MAX_STOCK)
    garment_image_id: str = Field(min_length=1, max_length=80)
    outlet: str = Field(default="Seller listing", min_length=1, max_length=120)
    location: str = Field(default="Not specified", min_length=1, max_length=120)

    @field_validator("name", "category", "outlet", "location", "garment_image_id")
    @classmethod
    def _non_blank_required(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("must not be blank")
        return stripped

    @field_validator("description")
    @classmethod
    def _strip_description(cls, value: str) -> str:
        return value.strip()

    @field_validator("style_tags", "sizes")
    @classmethod
    def _clean_list(cls, values: list[str]) -> list[str]:
        cleaned = [value.strip() for value in values]
        if any(not value for value in cleaned):
            raise ValueError("must not contain blank values")
        return cleaned


def _collection() -> Any:
    return get_db().collection(PRODUCTS_COLLECTION)


def _seller_identity(user: CurrentUser) -> tuple[str, str]:
    fallback = (user.email or "MODANO Seller").split("@")[0].replace(".", " ").strip()
    name = (user.name or "").strip() or fallback.title() or "MODANO Seller"
    return f"seller-{user.uid}", name


def _validate_domain(payload: ProductWrite) -> dict[str, Any]:
    if payload.category not in SELLER_CATEGORIES:
        raise AppError(
            422,
            "validation_error",
            f"Category must be one of: {', '.join(SELLER_CATEGORIES)}.",
        )
    style_tags = list(dict.fromkeys(payload.style_tags))
    invalid_styles = [tag for tag in style_tags if tag not in ALLOWED_STYLE_TAGS]
    if invalid_styles:
        raise AppError(
            422,
            "validation_error",
            "Style tags must be from: " + ", ".join(ALLOWED_STYLE_TAGS) + ".",
        )
    sizes = list(dict.fromkeys(payload.sizes))
    invalid_sizes = [size for size in sizes if size not in ALLOWED_SIZES]
    if invalid_sizes:
        raise AppError(
            422,
            "validation_error",
            "Sizes must be from: " + ", ".join(ALLOWED_SIZES) + ".",
        )
    return {
        "name": payload.name,
        "description": payload.description,
        "category": payload.category,
        "style_tags": style_tags,
        "colours": [
            {"name": colour.name, "hex": colour.hex.upper()}
            for colour in payload.colours
        ],
        "sizes": sizes,
        "price_minor": payload.price_minor,
        "stock": payload.stock,
        "garment_image_id": payload.garment_image_id,
        "outlet": payload.outlet,
        "location": payload.location,
    }


def require_owned_garment_image(
    image_id: str, user: CurrentUser, *, purposes: tuple[str, ...] = (GARMENT_PURPOSE,)
) -> dict[str, Any]:
    snapshot = (
        get_db().collection(GARMENT_IMAGES_COLLECTION).document(image_id).get()
    )
    record = snapshot.to_dict() if snapshot.exists else None
    if (
        record is None
        or record.get("uid") != user.uid
        or record.get("purpose") not in purposes
    ):
        raise AppError(
            400,
            "invalid_garment_image",
            "Select an uploaded garment image owned by your account.",
        )
    return record


def _view(request: Request, record: dict[str, Any]) -> dict[str, Any]:
    view = dict(record)
    view["description"] = str(record.get("description") or "")
    image_id = str(record.get("garment_image_id") or "")
    if image_id:
        url, _ = build_garment_access_url(request, image_id)
        view["image_url"] = url
    view["garment_image_id"] = image_id
    return view


def _get_owned_document(product_id: str, user: CurrentUser) -> tuple[Any, dict[str, Any]]:
    ref = _collection().document(product_id)
    snapshot = ref.get()
    if not snapshot.exists:
        raise not_found("Product not found.")
    record = snapshot.to_dict() or {}
    if record.get("owner_uid") != user.uid or record.get("is_sample"):
        raise not_found("Product not found.")
    return ref, record


def create_seller_product(
    request: Request, user: CurrentUser, payload: ProductWrite
) -> dict[str, Any]:
    fields = _validate_domain(payload)
    require_owned_garment_image(fields["garment_image_id"], user)
    brand_id, seller_name = _seller_identity(user)
    now = datetime.now(UTC)
    product_id = f"seller-{uuid.uuid4().hex}"
    record: dict[str, Any] = {
        "id": product_id,
        "owner_uid": user.uid,
        "seller_id": user.uid,
        "seller_name": seller_name,
        "brand_id": brand_id,
        "brand": seller_name,
        "currency": "PKR",
        "is_sample": False,
        "sample_notice": SELLER_PRODUCT_NOTICE,
        "status": "active",
        "image_url": "",
        "created_at": now,
        "updated_at": now,
        **fields,
    }
    _collection().document(product_id).set(record)
    return _view(request, record)


def list_seller_products(request: Request, user: CurrentUser) -> list[dict[str, Any]]:
    query = _collection().where(filter=FieldFilter("owner_uid", "==", user.uid))
    records = [
        record
        for doc in query.stream()
        if (record := (doc.to_dict() or {})) and record.get("id")
    ]
    records.sort(
        key=lambda record: str(record.get("updated_at") or record.get("created_at") or ""),
        reverse=True,
    )
    return [_view(request, record) for record in records]


def read_seller_product(
    request: Request, user: CurrentUser, product_id: str
) -> dict[str, Any]:
    _, record = _get_owned_document(product_id, user)
    return _view(request, record)


def update_seller_product(
    request: Request, user: CurrentUser, product_id: str, payload: ProductWrite
) -> dict[str, Any]:
    ref, record = _get_owned_document(product_id, user)
    if record.get("status") == "archived":
        raise AppError(409, "product_archived", "Archived products cannot be edited.")
    fields = _validate_domain(payload)
    require_owned_garment_image(fields["garment_image_id"], user)
    updates = {**fields, "updated_at": datetime.now(UTC)}
    ref.update(updates)
    return _view(request, {**record, **updates})


def archive_seller_product(
    request: Request, user: CurrentUser, product_id: str
) -> dict[str, Any]:
    ref, record = _get_owned_document(product_id, user)
    if record.get("status") == "archived":
        return _view(request, record)
    now = datetime.now(UTC)
    updates = {"status": "archived", "archived_at": now, "updated_at": now}
    ref.update(updates)
    return _view(request, {**record, **updates})
