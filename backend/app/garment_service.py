"""Private garment image upload, listing, deletion and signed previews.

Garment images reuse the validated sanitizer/storage pipeline but are not
biometric profile photos: they live in their own collection/storage prefix,
require no photo-processing consent, carry an explicit purpose and visibility,
and are not removed when photo-processing consent is withdrawn. Only the owner
can list or delete them; previews use short-lived signed capability URLs.
"""

from __future__ import annotations

import time
import uuid
from datetime import UTC, datetime
from typing import Any

from fastapi import Request
from google.api_core.exceptions import NotFound
from google.cloud.firestore_v1 import Client
from google.cloud.firestore_v1.base_query import FieldFilter

from app.config import get_settings
from app.deps import CurrentUser
from app.errors import AppError, not_found
from app.firebase import get_bucket, get_db
from app.image_processing import ImageValidationError, sanitize_image
from app.media_signing import sign_media, verify_media_signature

GARMENT_IMAGES_COLLECTION = "garment_images"
GARMENT_PURPOSE = "garment"
GARMENT_VISIBILITY_PRIVATE = "private"
GARMENT_MEDIA_RESOURCE = "garment_image"


def _collection(db: Client) -> Any:
    return db.collection(GARMENT_IMAGES_COLLECTION)


def build_garment_access_url(
    request: Request, image_id: str, *, now: int | None = None
) -> tuple[str, datetime]:
    settings = get_settings()
    current = int(time.time() if now is None else now)
    expires = current + settings.media_url_ttl_seconds
    signature = sign_media(
        GARMENT_MEDIA_RESOURCE, image_id, expires, settings.media_signing_secret
    )
    base = str(request.base_url).rstrip("/")
    path = request.app.url_path_for(
        "read_garment_image_media", image_id=image_id
    )
    return f"{base}{path}?expires={expires}&signature={signature}", datetime.fromtimestamp(
        expires, UTC
    )


def _view(request: Request, record: dict[str, Any]) -> dict[str, Any]:
    url, expires_at = build_garment_access_url(request, str(record["id"]))
    return {
        "id": record["id"],
        "url": url,
        "expires_at": expires_at,
        "content_type": record["content_type"],
        "width": record["width"],
        "height": record["height"],
        "size_bytes": record["size_bytes"],
        "created_at": record["created_at"],
        "purpose": record["purpose"],
        "visibility": record["visibility"],
    }


def save_garment_image(
    request: Request, user: CurrentUser, raw: bytes
) -> dict[str, Any]:
    settings = get_settings()
    if len(raw) > settings.max_upload_bytes:
        raise AppError(
            413,
            "file_too_large",
            f"Image exceeds the {settings.max_upload_bytes // (1024 * 1024)} MB limit.",
        )

    try:
        sanitized = sanitize_image(
            raw,
            max_bytes=settings.max_upload_bytes,
            max_dimension=settings.max_image_dimension,
            max_pixels=settings.max_image_pixels,
        )
    except ImageValidationError as exc:
        status = 413 if exc.code == "file_too_large" else 400
        raise AppError(status, exc.code, exc.message) from None

    image_id = uuid.uuid4().hex
    storage_path = f"users/{user.uid}/garments/{image_id}{sanitized.extension}"
    blob = get_bucket().blob(storage_path)
    blob.upload_from_string(sanitized.data, content_type=sanitized.content_type)

    record: dict[str, Any] = {
        "id": image_id,
        "uid": user.uid,
        "purpose": GARMENT_PURPOSE,
        "visibility": GARMENT_VISIBILITY_PRIVATE,
        "storage_path": storage_path,
        "content_type": sanitized.content_type,
        "size_bytes": len(sanitized.data),
        "width": sanitized.width,
        "height": sanitized.height,
        "created_at": datetime.now(UTC),
    }
    try:
        _collection(get_db()).document(image_id).set(record)
    except Exception:
        try:
            blob.delete()
        except Exception:  # noqa: BLE001 - best-effort cleanup of the orphan blob
            pass
        raise

    return _view(request, record)


def list_garment_images(request: Request, user: CurrentUser) -> list[dict[str, Any]]:
    query = _collection(get_db()).where(filter=FieldFilter("uid", "==", user.uid))
    records = [doc.to_dict() or {} for doc in query.stream()]
    records = [record for record in records if record.get("id")]
    records.sort(key=lambda record: str(record.get("created_at") or ""), reverse=True)
    return [_view(request, record) for record in records]


def delete_garment_image(user: CurrentUser, image_id: str) -> dict[str, Any]:
    db = get_db()
    ref = _collection(db).document(image_id)
    snapshot = ref.get()
    if not snapshot.exists:
        raise not_found("Garment image not found.")
    record = snapshot.to_dict() or {}
    if record.get("uid") != user.uid:
        raise not_found("Garment image not found.")

    used_by_product = any(
        True
        for _ in db.collection("products")
        .where(filter=FieldFilter("garment_image_id", "==", image_id))
        .limit(1)
        .stream()
    )
    used_by_listing = any(
        True
        for _ in db.collection("thrift_listings")
        .where(filter=FieldFilter("garment_image_id", "==", image_id))
        .limit(1)
        .stream()
    )
    if used_by_product or used_by_listing:
        raise AppError(
            409,
            "image_in_use",
            "This garment image is attached to a product or thrift listing. "
            "Change that image before deleting it.",
        )

    storage_path = record.get("storage_path")
    if (
        isinstance(storage_path, str)
        and storage_path.startswith(f"users/{user.uid}/garments/")
    ):
        try:
            get_bucket().blob(storage_path).delete()
        except NotFound:
            pass
    ref.delete()
    return {"deleted": True, "id": image_id}


def read_garment_media(
    image_id: str, expires: int, signature: str
) -> tuple[bytes, str]:
    verify_media_signature(GARMENT_MEDIA_RESOURCE, image_id, expires, signature)
    snapshot = _collection(get_db()).document(image_id).get()
    if not snapshot.exists:
        raise not_found("Garment image not found.")
    record = snapshot.to_dict() or {}
    storage_path = record.get("storage_path")
    if not isinstance(storage_path, str) or not storage_path:
        raise not_found("Garment image not found.")
    try:
        content = get_bucket().blob(storage_path).download_as_bytes()
    except NotFound:
        raise not_found("Garment image not found.") from None
    content_type = str(record.get("content_type") or "application/octet-stream")
    return content, content_type
