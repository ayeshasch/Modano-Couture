"""Avatar and try-on pictures: inputs, consent, generation, private storage."""

from __future__ import annotations

import threading
import time
import uuid
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime
from io import BytesIO
from pathlib import Path
from typing import Any, Literal

from fastapi import Request
from google.api_core.exceptions import NotFound
from google.cloud.firestore_v1.base_query import FieldFilter
from PIL import Image, ImageOps
from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.ai.gemini_client import (
    ReferenceImage,
    generate_live_image,
    image_model,
    is_live,
    request_fingerprint,
)
from app.ai.previews import sample_board
from app.config import ROOT, get_settings
from app.deps import CurrentUser
from app.errors import AppError, not_found
from app.firebase import get_bucket, get_db
from app.media_signing import sign_media, verify_media_signature
from app.photo_service import has_photo_consent, load_owned_photo

AI_IMAGES_COLLECTION = "ai_images"
AI_MEDIA_RESOURCE = "ai_image"
AVATAR_PROMPT_VERSION = "avatar_v2"
TRYON_PROMPT_VERSION = "tryon_v2"
PUBLIC_DIR = ROOT / "frontend" / "public"

GarmentSource = Literal["product", "thrift", "wardrobe"]
Frame = Literal["women", "men", "neutral"]


class AvatarRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    photo_id: str = Field(min_length=1, max_length=80)
    frame: Frame = "neutral"
    height_cm: int = Field(ge=100, le=250)
    chest_cm: int = Field(ge=50, le=200)
    waist_cm: int = Field(ge=40, le=200)
    hips_cm: int = Field(ge=50, le=220)
    adult_confirmed: bool = False
    regenerate: bool = False


class TryOnRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    photo_id: str | None = Field(default=None, max_length=80)
    avatar_id: str | None = Field(default=None, max_length=80)
    garment_source: GarmentSource
    garment_id: str = Field(min_length=1, max_length=128)
    adult_confirmed: bool = False
    regenerate: bool = False

    @model_validator(mode="after")
    def _one_person_image(self) -> TryOnRequest:
        if bool(self.photo_id) == bool(self.avatar_id):
            raise ValueError("Choose either a photo or an avatar to try the garment on.")
        return self


class AiImageRecord(BaseModel):
    id: str
    kind: str
    title: str
    url: str
    expires_at: datetime
    is_sample: bool
    model: str
    garment_source: str | None = None
    garment_id: str | None = None
    created_at: datetime
    reused: bool = False


class AiImageListResponse(BaseModel):
    items: list[AiImageRecord]


class AiImageDeleteResponse(BaseModel):
    deleted: bool
    id: str


class AiStatusResponse(BaseModel):
    avatar_live: bool
    tryon_live: bool


def ai_status() -> AiStatusResponse:
    return AiStatusResponse(avatar_live=is_live("avatar"), tryon_live=is_live("tryon"))


# --- inputs -----------------------------------------------------------------


def _require_person_consent(uid: str, adult_confirmed: bool) -> None:
    if not has_photo_consent(uid):
        raise AppError(
            403,
            "photo_consent_required",
            "Turn on photo processing consent in your profile first.",
        )
    if not adult_confirmed:
        raise AppError(
            422,
            "adult_confirmation_required",
            "Confirm that the person in the photo is an adult who agreed to this.",
        )


def _shrink(data: bytes) -> ReferenceImage:
    """Send at most 1024 px: enough for the model, and the cheapest input size."""
    image = ImageOps.exif_transpose(Image.open(BytesIO(data)))
    if image.mode in ("RGBA", "LA", "P"):
        rgba = image.convert("RGBA")
        flat = Image.new("RGB", rgba.size, "white")
        flat.paste(rgba, mask=rgba.getchannel("A"))
        image = flat
    image = image.convert("RGB")
    image.thumbnail((1024, 1024))
    output = BytesIO()
    image.save(output, format="JPEG", quality=90)
    return ReferenceImage(output.getvalue(), "image/jpeg")


def _public_picture(image_url: str) -> bytes:
    """Read a catalogue picture that ships with the website, staying inside its folder."""
    root = PUBLIC_DIR.resolve()
    path = (root / image_url.lstrip("/")).resolve()
    if (
        not path.is_relative_to(root)
        or path.suffix.lower() not in (".png", ".jpg", ".jpeg")
        or not Path(path).is_file()
    ):
        raise AppError(
            409, "garment_picture_missing", "This item has no picture that can be tried on."
        )
    return path.read_bytes()


def _garment_image_bytes(image_id: str, owner_uid: str) -> bytes:
    snapshot = get_db().collection("garment_images").document(image_id).get()
    record = (snapshot.to_dict() or {}) if snapshot.exists else {}
    if not record or record.get("uid") != owner_uid:
        raise not_found("Garment picture not found.")
    try:
        return get_bucket().blob(str(record["storage_path"])).download_as_bytes()
    except NotFound:
        raise not_found("Garment picture not found.") from None


def _load_garment(user: CurrentUser, source: GarmentSource, garment_id: str) -> tuple[bytes, str]:
    """Return the picture and a plain title, enforcing who may see the garment."""
    if source == "wardrobe":
        return _garment_image_bytes(garment_id, user.uid), "Wardrobe garment"

    collection = "products" if source == "product" else "thrift_listings"
    snapshot = get_db().collection(collection).document(garment_id).get()
    record = (snapshot.to_dict() or {}) if snapshot.exists else {}
    if source == "product":
        visible = bool(record) and record.get("status") != "archived"
    else:
        visible = (
            record.get("status") == "active" and record.get("moderation_status") == "approved"
        )
    if not visible:
        raise not_found("This item is no longer available.")
    title = str(record.get("name") or record.get("title") or "Garment")
    image_id = str(record.get("garment_image_id") or "")
    if image_id:
        return _garment_image_bytes(image_id, str(record.get("owner_uid") or "")), title
    return _public_picture(str(record.get("image_url") or "")), title


# --- storage ----------------------------------------------------------------


def _view(request: Request, record: dict[str, Any], *, reused: bool = False) -> AiImageRecord:
    settings = get_settings()
    expires = int(time.time()) + settings.media_url_ttl_seconds
    signature = sign_media(
        AI_MEDIA_RESOURCE, str(record["id"]), expires, settings.media_signing_secret
    )
    base = str(request.base_url).rstrip("/")
    path = request.app.url_path_for("read_ai_image_media", image_id=record["id"])
    return AiImageRecord(
        id=record["id"],
        kind=record["kind"],
        title=record["title"],
        url=f"{base}{path}?expires={expires}&signature={signature}",
        expires_at=datetime.fromtimestamp(expires, UTC),
        is_sample=bool(record["is_sample"]),
        model=record["model"],
        garment_source=record.get("garment_source"),
        garment_id=record.get("garment_id"),
        created_at=record["created_at"],
        reused=reused,
    )


def _owned_records(uid: str) -> list[dict[str, Any]]:
    query = (
        get_db().collection(AI_IMAGES_COLLECTION).where(filter=FieldFilter("owner_uid", "==", uid))
    )
    records = [doc.to_dict() or {} for doc in query.stream()]
    records.sort(key=lambda record: str(record.get("created_at") or ""), reverse=True)
    return records


def _owned_record(uid: str, image_id: str) -> dict[str, Any]:
    snapshot = get_db().collection(AI_IMAGES_COLLECTION).document(image_id).get()
    record = (snapshot.to_dict() or {}) if snapshot.exists else {}
    if not record or record.get("owner_uid") != uid:
        raise not_found("Picture not found.")
    return record


def list_ai_images(request: Request, uid: str, kind: str | None) -> list[AiImageRecord]:
    return [
        _view(request, record)
        for record in _owned_records(uid)
        if kind is None or record.get("kind") == kind
    ]


def delete_ai_image(uid: str, image_id: str) -> AiImageDeleteResponse:
    record = _owned_record(uid, image_id)
    try:
        get_bucket().blob(str(record["storage_path"])).delete()
    except NotFound:
        pass
    get_db().collection(AI_IMAGES_COLLECTION).document(image_id).delete()
    return AiImageDeleteResponse(deleted=True, id=image_id)


def read_ai_image_media(image_id: str, expires: int, signature: str) -> tuple[bytes, str]:
    verify_media_signature(AI_MEDIA_RESOURCE, image_id, expires, signature)
    snapshot = get_db().collection(AI_IMAGES_COLLECTION).document(image_id).get()
    record = (snapshot.to_dict() or {}) if snapshot.exists else {}
    if not record:
        raise not_found("Picture not found.")
    try:
        content = get_bucket().blob(str(record["storage_path"])).download_as_bytes()
    except NotFound:
        raise not_found("Picture not found.") from None
    return content, str(record["content_type"])


def _save(
    uid: str,
    *,
    kind: str,
    title: str,
    data: bytes,
    content_type: str,
    model: str,
    is_sample: bool,
    fingerprint: str,
    garment_source: str | None = None,
    garment_id: str | None = None,
) -> dict[str, Any]:
    image_id = uuid.uuid4().hex
    extension = ".png" if content_type == "image/png" else ".jpg"
    storage_path = f"users/{uid}/ai/{image_id}{extension}"
    get_bucket().blob(storage_path).upload_from_string(data, content_type=content_type)
    record: dict[str, Any] = {
        "id": image_id,
        "owner_uid": uid,
        "kind": kind,
        "title": title,
        "storage_path": storage_path,
        "content_type": content_type,
        "model": model,
        "is_sample": is_sample,
        "fingerprint": fingerprint,
        "garment_source": garment_source,
        "garment_id": garment_id,
        "created_at": datetime.now(UTC),
    }
    get_db().collection(AI_IMAGES_COLLECTION).document(image_id).set(record)
    return record


# --- generation -------------------------------------------------------------

_inflight: set[str] = set()
_inflight_lock = threading.Lock()


@contextmanager
def _single_run(key: str) -> Iterator[None]:
    """A double click must not pay for the same picture twice."""
    with _inflight_lock:
        if key in _inflight:
            raise AppError(409, "ai_in_progress", "This picture is already being made.")
        _inflight.add(key)
    try:
        yield
    finally:
        with _inflight_lock:
            _inflight.discard(key)


def _find_existing(uid: str, fingerprint: str) -> dict[str, Any] | None:
    for record in _owned_records(uid):
        if record.get("fingerprint") == fingerprint:
            return record
    return None


def _build(waist: int, hips: int, chest: int) -> str:
    return f"chest {chest} cm, waist {waist} cm, hips {hips} cm"


def create_avatar(request: Request, user: CurrentUser, payload: AvatarRequest) -> AiImageRecord:
    _require_person_consent(user.uid, payload.adult_confirmed)
    photo, _ = load_owned_photo(user.uid, payload.photo_id)
    fingerprint = request_fingerprint(
        "avatar",
        AVATAR_PROMPT_VERSION,
        image_model("avatar"),
        payload.photo_id,
        payload.frame,
        str((payload.height_cm, payload.chest_cm, payload.waist_cm, payload.hips_cm)),
    )
    with _single_run(f"{user.uid}:{fingerprint}"):
        if not payload.regenerate:
            existing = _find_existing(user.uid, fingerprint)
            if existing:
                return _view(request, existing, reused=True)

        title = "My avatar"
        live = is_live("avatar")
        if live:
            clothing = {
                "women": "a plain modest long tunic and straight trousers",
                "men": "a plain crew-neck t-shirt and straight trousers",
                "neutral": "a plain long-sleeve top and straight trousers",
            }[payload.frame]
            body = _build(payload.waist_cm, payload.hips_cm, payload.chest_cm)
            prompt = (
                "Create a photorealistic full-body fitting avatar of the adult person in the "
                "reference photo. Keep the same face, skin tone, hair or head covering, and age. "
                "Do not lighten, slim or beautify the person. "
                f"Body: height {payload.height_cm} cm, {body}. "
                f"Clothing: {clothing} in light grey. Standing straight, facing the camera, arms "
                "relaxed slightly away from the body, whole body from head to shoes in frame, "
                "plain off-white studio background, soft even light. No text or logos."
            )
            result = generate_live_image(
                uid=user.uid, feature="avatar", prompt=prompt, references=[_shrink(photo)]
            )
            data, content_type, model = result.data, result.mime_type, result.model
        else:
            data = sample_board([("Your photo", photo)], "Your avatar will appear here")
            content_type, model = "image/jpeg", image_model("avatar")
        record = _save(
            user.uid,
            kind="avatar",
            title=title,
            data=data,
            content_type=content_type,
            model=model,
            is_sample=not live,
            fingerprint=fingerprint,
        )
    return _view(request, record)


def create_tryon(request: Request, user: CurrentUser, payload: TryOnRequest) -> AiImageRecord:
    _require_person_consent(user.uid, payload.adult_confirmed)
    if payload.photo_id:
        person, _ = load_owned_photo(user.uid, payload.photo_id)
    else:
        avatar = _owned_record(user.uid, str(payload.avatar_id))
        if avatar.get("kind") != "avatar":
            raise not_found("Avatar not found.")
        if avatar.get("is_sample"):
            raise AppError(
                409, "sample_avatar", "This avatar is only a sample. Use your photo instead."
            )
        person = get_bucket().blob(str(avatar["storage_path"])).download_as_bytes()

    garment, title = _load_garment(user, payload.garment_source, payload.garment_id)
    fingerprint = request_fingerprint(
        "tryon",
        TRYON_PROMPT_VERSION,
        image_model("tryon"),
        payload.photo_id or str(payload.avatar_id),
        payload.garment_source,
        payload.garment_id,
    )
    with _single_run(f"{user.uid}:{fingerprint}"):
        if not payload.regenerate:
            existing = _find_existing(user.uid, fingerprint)
            if existing:
                return _view(request, existing, reused=True)

        live = is_live("tryon")
        if live:
            prompt = (
                "Virtual try-on. The first image is an adult person. The second image shows a "
                f"garment or accessory ({title!r}). Create one photorealistic photo of the same "
                "person wearing that item. Keep the person's face, skin tone, hair or head "
                "covering, body shape, pose and background unchanged. Copy the item's colour, "
                "print, neckline, sleeve length and overall length exactly, with natural folds "
                "and shadows. Ignore any label, watermark or mannequin in the second image. If "
                "the item covers only the upper or lower body, keep the rest of the outfit "
                "modest and matching. Never add skin exposure that the item does not have. "
                "Show the person from head to at least mid-thigh. No text."
            )
            result = generate_live_image(
                uid=user.uid,
                feature="tryon",
                prompt=prompt,
                references=[_shrink(person), _shrink(garment)],
            )
            data, content_type, model = result.data, result.mime_type, result.model
        else:
            data = sample_board([("Your photo", person), (title[:34], garment)], title)
            content_type, model = "image/jpeg", image_model("tryon")
        record = _save(
            user.uid,
            kind="tryon",
            title=title,
            data=data,
            content_type=content_type,
            model=model,
            is_sample=not live,
            fingerprint=fingerprint,
            garment_source=payload.garment_source,
            garment_id=payload.garment_id,
        )
    return _view(request, record)
