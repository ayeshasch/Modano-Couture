"""Private photo storage, consent enforcement and short-lived signed URLs."""

from __future__ import annotations

import time
import uuid
from datetime import UTC, datetime

from fastapi import Request
from google.api_core.exceptions import NotFound
from google.cloud.firestore_v1.base_query import FieldFilter

from app.config import get_settings
from app.deps import CurrentUser
from app.errors import AppError, not_found
from app.firebase import get_bucket, get_db
from app.image_processing import ImageValidationError, sanitize_image
from app.media_signing import sign_media, verify_media_signature
from app.profile_service import profile_ref

PHOTOS_COLLECTION = "photos"
PHOTO_MEDIA_RESOURCE = "photo"


def _sign(photo_id: str, expires: int, secret: str) -> str:
    return sign_media(PHOTO_MEDIA_RESOURCE, photo_id, expires, secret)


def build_photo_access_url(
    request: Request, photo_id: str, *, now: int | None = None
) -> tuple[str, datetime]:
    settings = get_settings()
    current = int(time.time() if now is None else now)
    expires = current + settings.media_url_ttl_seconds
    signature = _sign(photo_id, expires, settings.media_signing_secret)
    base = str(request.base_url).rstrip("/")
    path = request.app.url_path_for("read_photo_media", photo_id=photo_id)
    return (
        f"{base}{path}?expires={expires}&signature={signature}",
        datetime.fromtimestamp(expires, UTC),
    )


def verify_photo_signature(
    photo_id: str, expires: int, signature: str, *, now: int | None = None
) -> None:
    verify_media_signature(
        PHOTO_MEDIA_RESOURCE, photo_id, expires, signature, now=now
    )


def has_photo_consent(uid: str) -> bool:
    snapshot = profile_ref(get_db(), uid).get()
    if not snapshot.exists:
        return False
    return bool((snapshot.to_dict() or {}).get("consent_photo_processing", False))


def save_photo(
    request: Request,
    user: CurrentUser,
    raw: bytes,
    *,
    purpose: str = "photo",
) -> dict:
    settings = get_settings()
    if len(raw) > settings.max_upload_bytes:
        raise AppError(
            413,
            "file_too_large",
            f"Image exceeds the {settings.max_upload_bytes // (1024 * 1024)} MB limit.",
        )
    if not has_photo_consent(user.uid):
        raise AppError(
            403,
            "photo_consent_required",
            "Enable photo processing consent before uploading photos.",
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

    photo_id = uuid.uuid4().hex
    storage_path = f"users/{user.uid}/photos/{photo_id}{sanitized.extension}"
    blob = get_bucket().blob(storage_path)
    blob.upload_from_string(sanitized.data, content_type=sanitized.content_type)

    now = datetime.now(UTC)
    record = {
        "id": photo_id,
        "uid": user.uid,
        "purpose": purpose,
        "storage_path": storage_path,
        "content_type": sanitized.content_type,
        "size_bytes": len(sanitized.data),
        "width": sanitized.width,
        "height": sanitized.height,
        "created_at": now,
    }
    try:
        get_db().collection(PHOTOS_COLLECTION).document(photo_id).set(record)
    except Exception:
        try:
            blob.delete()
        except Exception:  # noqa: BLE001 - best-effort cleanup of the orphan blob
            pass
        raise

    url, expires_at = build_photo_access_url(request, photo_id)
    return {
        **record,
        "url": url,
        "expires_at": expires_at,
    }


def read_photo_media(photo_id: str, expires: int, signature: str) -> tuple[bytes, str]:
    verify_photo_signature(photo_id, expires, signature)
    snapshot = get_db().collection(PHOTOS_COLLECTION).document(photo_id).get()
    if not snapshot.exists:
        raise not_found("Photo not found.")
    record = snapshot.to_dict() or {}
    storage_path = record.get("storage_path")
    if not isinstance(storage_path, str) or not storage_path:
        raise not_found("Photo not found.")
    try:
        content = get_bucket().blob(storage_path).download_as_bytes()
    except NotFound:
        raise not_found("Photo not found.") from None
    content_type = str(record.get("content_type") or "application/octet-stream")
    return content, content_type


def _view(request: Request, record: dict) -> dict:
    url, expires_at = build_photo_access_url(request, str(record["id"]))
    return {**record, "url": url, "expires_at": expires_at}


def list_photos(request: Request, uid: str) -> list[dict]:
    query = get_db().collection(PHOTOS_COLLECTION).where(filter=FieldFilter("uid", "==", uid))
    records = [doc.to_dict() or {} for doc in query.stream()]
    records.sort(key=lambda record: str(record.get("created_at") or ""), reverse=True)
    return [_view(request, record) for record in records if record.get("id")]


def owned_photo(uid: str, photo_id: str) -> dict:
    snapshot = get_db().collection(PHOTOS_COLLECTION).document(photo_id).get()
    record = (snapshot.to_dict() or {}) if snapshot.exists else {}
    if not record or record.get("uid") != uid:
        raise not_found("Photo not found.")
    return record


def load_owned_photo(uid: str, photo_id: str) -> tuple[bytes, str]:
    record = owned_photo(uid, photo_id)
    try:
        content = get_bucket().blob(str(record["storage_path"])).download_as_bytes()
    except NotFound:
        raise not_found("Photo not found.") from None
    return content, str(record.get("content_type") or "image/jpeg")


def delete_photo(uid: str, photo_id: str) -> dict:
    record = owned_photo(uid, photo_id)
    try:
        get_bucket().blob(str(record["storage_path"])).delete()
    except NotFound:
        pass
    get_db().collection(PHOTOS_COLLECTION).document(photo_id).delete()
    return {"deleted": True, "id": photo_id}
