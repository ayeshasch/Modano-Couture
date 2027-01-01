"""Avatar and try-on pictures: inputs, consent, generation, private storage."""

from __future__ import annotations

import hashlib
import re
import threading
import time
import uuid
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime
from io import BytesIO
from pathlib import Path
from typing import Any, Literal

import numpy as np
from fastapi import Request
from google.api_core.exceptions import NotFound
from google.cloud.firestore_v1.base_query import FieldFilter
from PIL import Image, ImageOps
from pydantic import BaseModel, ConfigDict, Field, ValidationError, model_validator

from app.ai.gemini_client import (
    MOCK_IMAGE_MODEL,
    ReferenceImage,
    generate_live_image,
    image_model,
    is_live,
    request_fingerprint,
)
from app.ai.previews import sample_picture
from app.color_analysis_service import analyze_skin_tone, find_face
from app.config import ROOT, get_settings
from app.deps import CurrentUser
from app.design_studio import draw_idea
from app.errors import AppError, not_found
from app.firebase import get_bucket, get_db
from app.media_signing import sign_media, verify_media_signature
from app.outfit import Worn, how_worn, outfit_words
from app.palette_service import get_user_palette, lightness_gap
from app.photo_service import has_photo_consent, load_owned_photo
from app.profile_service import profile_ref

AI_IMAGES_COLLECTION = "ai_images"
AI_MEDIA_RESOURCE = "ai_image"
AVATAR_PROMPT_VERSION = "avatar_v4"
TRYON_PROMPT_VERSION = "tryon_v6"
MAX_PIECES = 4
PUBLIC_DIR = ROOT / "frontend" / "public"

GarmentSource = Literal["product", "thrift", "wardrobe", "idea"]
Frame = Literal["women", "men", "neutral"]


class AvatarRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    photo_id: str = Field(min_length=1, max_length=80)
    frame: Frame = "neutral"
    # Left out for a first avatar: then body and height are taken from the photo itself.
    height_cm: int | None = Field(default=None, ge=100, le=250)
    chest_cm: int | None = Field(default=None, ge=50, le=200)
    waist_cm: int | None = Field(default=None, ge=40, le=200)
    hips_cm: int | None = Field(default=None, ge=50, le=220)
    # The member's own skin colour, when they corrected what the photo's light did to it.
    skin_hex: str | None = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")
    adult_confirmed: bool = False
    regenerate: bool = False


class OutfitPiece(BaseModel):
    model_config = ConfigDict(extra="forbid")

    garment_source: Literal["product", "thrift", "wardrobe"]
    garment_id: str = Field(min_length=1, max_length=128)


class TryOnRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    photo_id: str | None = Field(default=None, max_length=80)
    avatar_id: str | None = Field(default=None, max_length=80)
    garment_source: GarmentSource
    garment_id: str = Field(default="", max_length=128)
    # A piece in the member's own words, for garment_source "idea".
    idea: str = Field(default="", max_length=400)
    # More pieces worn with the first one. Upper pieces come in order, from the body outwards.
    also: list[OutfitPiece] = Field(default_factory=list, max_length=MAX_PIECES - 1)
    adult_confirmed: bool = False
    regenerate: bool = False

    @model_validator(mode="after")
    def _one_person_image(self) -> TryOnRequest:
        if bool(self.photo_id) == bool(self.avatar_id):
            raise ValueError("Choose either a photo or an avatar to try the garment on.")
        self.idea = " ".join(self.idea.split())
        if self.garment_source == "idea":
            if len(self.idea) < 3 or self.garment_id or self.also:
                raise ValueError("Describe the piece to try on.")
        elif not self.garment_id or self.idea:
            raise ValueError("Choose the garment to try on.")
        chosen = [(self.garment_source, self.garment_id)]
        chosen += [(piece.garment_source, piece.garment_id) for piece in self.also]
        if len(set(chosen)) < len(chosen):
            raise ValueError("Choose each piece once.")
        return self


class PictureDetails(BaseModel):
    """What the member entered that went into this picture."""

    height_cm: int | None = None
    chest_cm: int | None = None
    waist_cm: int | None = None
    hips_cm: int | None = None
    frame: Frame | None = None
    skin_hex: str | None = None


class BodyEstimate(BaseModel):
    """What the AI judged from the photo. A guess to start the sliders from, never a measurement."""

    height_cm: int = Field(ge=130, le=215)
    chest_cm: int = Field(ge=60, le=160)
    waist_cm: int = Field(ge=50, le=160)
    hips_cm: int = Field(ge=60, le=170)


class AiImageRecord(BaseModel):
    id: str
    kind: str
    title: str
    url: str
    expires_at: datetime
    is_sample: bool
    is_current: bool = False
    model: str
    garment_source: str | None = None
    garment_id: str | None = None
    details: PictureDetails | None = None
    estimate: BodyEstimate | None = None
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
    design_live: bool = False


def ai_status() -> AiStatusResponse:
    return AiStatusResponse(
        avatar_live=is_live("avatar"), tryon_live=is_live("tryon"), design_live=is_live("design")
    )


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


def shrink(data: bytes) -> ReferenceImage:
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


def _face_close_up(photo: bytes) -> ReferenceImage | None:
    """The face, cut from the full-size photo: in a full-length photo it is only a few pixels."""
    image = ImageOps.exif_transpose(Image.open(BytesIO(photo))).convert("RGB")
    small = image.copy()
    small.thumbnail((1000, 1000))
    face = find_face(np.asarray(small))
    if face is None:
        return None
    scale = image.width / small.width
    x, y, w, h = (value * scale for value in face)
    box = (x - w * 0.6, y - h * 0.8, x + w * 1.6, y + h * 1.7)
    crop = image.crop(
        (
            max(0, int(box[0])), max(0, int(box[1])),
            min(image.width, int(box[2])), min(image.height, int(box[3])),
        )
    )
    crop.thumbnail((768, 768))
    output = BytesIO()
    crop.save(output, format="JPEG", quality=92)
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


def _garment_image_bytes(image_id: str, owner_uid: str) -> tuple[bytes, str]:
    snapshot = get_db().collection("garment_images").document(image_id).get()
    record = (snapshot.to_dict() or {}) if snapshot.exists else {}
    if not record or record.get("uid") != owner_uid:
        raise not_found("Garment picture not found.")
    try:
        data = get_bucket().blob(str(record["storage_path"])).download_as_bytes()
    except NotFound:
        raise not_found("Garment picture not found.") from None
    return data, str(record.get("title") or "Wardrobe garment")


def _load_garment(
    user: CurrentUser, source: GarmentSource, garment_id: str
) -> tuple[bytes, str, Worn]:
    """Return the picture, a plain title and how it is worn, enforcing who may see the garment."""
    if source == "wardrobe":
        data, title = _garment_image_bytes(garment_id, user.uid)
        return data, title, how_worn(title)[0]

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
    worn = how_worn(title, str(record.get("category") or ""))[0]
    image_id = str(record.get("garment_image_id") or "")
    if image_id:
        return _garment_image_bytes(image_id, str(record.get("owner_uid") or ""))[0], title, worn
    return _public_picture(str(record.get("image_url") or "")), title, worn


# --- storage ----------------------------------------------------------------


def _view(
    request: Request, record: dict[str, Any], *, reused: bool = False, current: bool = False
) -> AiImageRecord:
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
        is_current=current,
        model=record["model"],
        garment_source=record.get("garment_source"),
        garment_id=record.get("garment_id"),
        details=record.get("details"),
        estimate=record.get("estimate"),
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
    records = [
        record
        for record in _owned_records(uid)
        # Samples made with an earlier placeholder design are no longer shown.
        # Once live AI is on, no placeholder is shown at all.
        if not record.get("is_sample")
        or (record.get("model") == MOCK_IMAGE_MODEL and not is_live(str(record.get("kind"))))
    ]
    current = _current_avatar(records)
    return [
        _view(request, record, current=record["id"] == current)
        for record in records
        if kind is None or record.get("kind") == kind
    ]


def current_avatar(uid: str) -> dict[str, Any] | None:
    """The avatar that new looks are shown on, or None when there is none to use."""
    records = _owned_records(uid)
    chosen = _current_avatar(records)
    return next((record for record in records if record["id"] == chosen), None)


def _current_avatar(records: list[dict[str, Any]]) -> str | None:
    """The avatar the member saved last. Before any is saved, the newest one is used."""
    avatars = [
        record
        for record in records
        if record.get("kind") == "avatar"
        # A sample cannot stand in for a real avatar once live AI is on.
        and not (record.get("is_sample") and is_live("tryon"))
    ]
    if not avatars:
        return None
    saved = [record for record in avatars if record.get("chosen_at")]
    if saved:
        return str(max(saved, key=lambda record: str(record["chosen_at"]))["id"])
    return str(max(avatars, key=lambda record: str(record.get("created_at") or ""))["id"])


def choose_avatar(request: Request, uid: str, image_id: str) -> AiImageRecord:
    """Save one avatar as the picture that clothes are tried on, on every page."""
    record = _owned_record(uid, image_id)
    if record.get("kind") != "avatar":
        raise not_found("Avatar not found.")
    get_db().collection(AI_IMAGES_COLLECTION).document(image_id).update(
        {"chosen_at": datetime.now(UTC)}
    )
    return _view(request, record, current=True)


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
    details: PictureDetails,
    garment_source: str | None = None,
    garment_id: str | None = None,
    estimate: dict[str, int] | None = None,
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
        "details": details.model_dump(),
        "garment_source": garment_source,
        "garment_id": garment_id,
        "estimate": estimate,
        "created_at": datetime.now(UTC),
    }
    get_db().collection(AI_IMAGES_COLLECTION).document(image_id).set(record)
    return record


# --- generation -------------------------------------------------------------

_inflight: set[str] = set()
_inflight_lock = threading.Lock()


@contextmanager
def single_run(key: str) -> Iterator[None]:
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


# How far a correction may move from the photo, in L*. A bigger gap is not lighting.
MAX_SKIN_CORRECTION = 16


def _check_skin_correction(photo: bytes, skin_hex: str) -> None:
    """Corrections fix the light in a photo. They are not for changing someone's skin colour."""
    try:
        reading = analyze_skin_tone(photo)
    except AppError:
        return  # No face to compare with.
    if lightness_gap(reading.skin_hex, skin_hex) > MAX_SKIN_CORRECTION:
        raise AppError(
            422,
            "skin_tone_too_far",
            "That skin tone is too far from your photo. Use a photo taken in better light.",
        )


def _saved_skin(uid: str, photo: bytes) -> str | None:
    """The member's corrected skin colour, if they set it from this same photo."""
    palette = get_user_palette(uid)
    if not palette.photo_skin_hex or palette.skin_hex == palette.photo_skin_hex:
        return None
    try:
        reading = analyze_skin_tone(photo)
    except AppError:
        return None
    if reading.skin_hex != palette.photo_skin_hex:
        return None
    if lightness_gap(reading.skin_hex, palette.skin_hex) > MAX_SKIN_CORRECTION:
        return None
    return palette.skin_hex


def _body_words(d: PictureDetails) -> str:
    """Say what the numbers look like, because image models follow words better than cm."""
    words: list[str] = []
    if d.height_cm:
        short, tall = (166, 182) if d.frame == "men" else (156, 171)
        height = "short" if d.height_cm < short else "tall" if d.height_cm > tall else "average"
        words.append(f"{d.height_cm} cm tall ({height} height)")
    if d.chest_cm:
        words.append(f"chest or bust {d.chest_cm} cm")
    if d.waist_cm:
        words.append(f"waist {d.waist_cm} cm")
    if d.hips_cm:
        words.append(f"hips {d.hips_cm} cm")
    if d.height_cm and d.waist_cm:
        ratio = d.waist_cm / d.height_cm
        build = (
            "slim" if ratio < 0.42 else "medium" if ratio < 0.5
            else "full" if ratio < 0.58 else "plus-size"
        )
        words.append(f"a {build} build")
    if d.waist_cm and d.hips_cm:
        ratio = d.waist_cm / d.hips_cm
        words.append(
            "a clearly defined waist" if ratio < 0.75
            else "a softly defined waist" if ratio < 0.86 else "a straight waistline"
        )
    if d.chest_cm and d.hips_cm:
        gap = d.chest_cm - d.hips_cm
        words.append(
            "hips wider than the chest" if gap < -6
            else "chest wider than the hips" if gap > 6 else "chest and hips about equal"
        )
    return ", ".join(words)


def _skin_words(skin_hex: str | None) -> str:
    if not skin_hex:
        return "Keep the skin tone exactly as in the photo. "
    return (
        f"The photo's light is slightly off: the person's true skin colour is {skin_hex}, on "
        "face, neck, arms and hands alike. Correct only the light to match it. "
    )


REAL_LOOK = (
    "It must look like a real photograph of a real person: natural skin texture, real fabric "
    "and true shadows. Not a cartoon, 3D render, doll, game character or beauty filter. "
)


def avatar_prompt(d: PictureDetails, *, close_up: bool = False, estimate: bool = False) -> str:
    clothing = {
        "women": "a plain modest long tunic and straight trousers",
        "men": "a plain crew-neck t-shirt and straight trousers",
        "neutral": "a plain long-sleeve top and straight trousers",
    }[d.frame or "neutral"]
    body = _body_words(d)
    return (
        "Create a full-body studio photo of the adult person in the reference photo, for "
        "trying clothes on. "
        + (
            "The first image is the whole photo; the second is a close-up of the same face. "
            if close_up
            else ""
        )
        + "Take only the person out of the photo and leave its background, furniture and objects "
        "behind. It must be recognisably the same person: copy the face shape, eyes, eyebrows, "
        "nose, lips, jaw, facial hair, hairline, hair or head covering, glasses, marks and age "
        f"exactly. Do not lighten, slim, smooth or beautify the person. {_skin_words(d.skin_hex)}"
        + (
            f"Their real body, which the picture must show: {body}. "
            if body
            else "Copy their real height impression, build and proportions from the photo. "
        )
        + "If the photo does not show the whole body, continue it naturally in the same build. "
        f"{REAL_LOOK}Clothing: {clothing} in light grey. Standing straight, facing the camera, "
        "arms relaxed slightly away from the body, whole body from head to shoes in frame, "
        "plain off-white studio background, soft even light. No text or logos in the picture."
        + (
            " Also answer with one line of text, your best estimate of this person's body from "
            "the photo in whole centimetres, exactly in this form: "
            "BODY height=170 chest=90 waist=75 hips=95"
            if estimate
            else ""
        )
    )


def read_estimate(text: str) -> dict[str, int] | None:
    found = re.search(
        r"height\s*=\s*(\d{2,3}).*?chest\s*=\s*(\d{2,3}).*?waist\s*=\s*(\d{2,3})"
        r".*?hips\s*=\s*(\d{2,3})",
        text,
        re.IGNORECASE | re.DOTALL,
    )
    if not found:
        return None
    height, chest, waist, hips = (int(value) for value in found.groups())
    try:
        return BodyEstimate(
            height_cm=height, chest_cm=chest, waist_cm=waist, hips_cm=hips
        ).model_dump()
    except ValidationError:
        return None


def tryon_prompt(title: str, d: PictureDetails) -> str:
    body = _body_words(d)
    fit = (
        f"The person is {body}. Use this only for how long and how loose the item sits on "
        "them; do not reshape the body. "
        if body
        else ""
    )
    return (
        "Virtual try-on. The first image is an adult person. The second image shows a "
        f"garment or accessory ({title!r}). Create one photo of the same person wearing that "
        "item. Keep the person's face, hair or head covering, body shape, pose and background "
        f"unchanged. {_skin_words(d.skin_hex)}{fit}{REAL_LOOK}Copy the item's colour, print, "
        "neckline, sleeve length and overall length exactly, with natural folds and shadows. "
        "The second image may be a drawing: show the item as real cloth. Ignore any label, "
        "watermark or mannequin in it. If someone else is wearing the item there, that is only a "
        "model: lift the item off them and put it on the person in the first image. Never use the "
        "model's face, hair, skin, body, pose, jewellery or background. If several garments are "
        f"worn there, take only the one meant by {title!r}, or the main outfit when those words "
        "do not say. If the item covers "
        "only the upper or lower body, keep "
        "the rest of the outfit modest and matching. Never add skin exposure that the item "
        "does not have. Show the person from head to at least mid-thigh. No text."
    )


def outfit_prompt(pieces: list[tuple[str, Worn]], d: PictureDetails) -> str:
    """Several pieces worn together in one picture."""
    body = _body_words(d)
    return (
        "Virtual try-on. The first image is an adult person. Each other image shows one garment or "
        f"accessory. {outfit_words(pieces)}Create one photo of the same person wearing all "
        f"{len(pieces)} pieces together as one outfit. Leave none out and add no other visible "
        "garment unless part of the body would be bare; then use a plain, modest, matching one. "
        "Keep the person's face, hair or head covering, body shape, pose and background "
        f"unchanged. {_skin_words(d.skin_hex)}"
        + (
            f"The person is {body}. Use this only for how long and how loose the pieces sit; do "
            "not reshape the body. "
            if body
            else ""
        )
        + f"{REAL_LOOK}Copy each piece's colour, print, neckline, sleeve length and overall length "
        "exactly, with natural folds and shadows. Ignore any label, watermark or mannequin. If "
        "someone else is wearing a piece in its image, that is only a model: take from it only the "
        "named piece, never the model's other clothes, face, hair, skin, body, pose, jewellery or "
        "background. Never add skin exposure that the pieces do not have. Show the person from "
        "head to shoes when trousers, a skirt or a whole outfit is worn. No text."
    )


def idea_prompt(idea: str, d: PictureDetails, *, drawing: bool) -> str:
    body = _body_words(d)
    return (
        "Virtual try-on. The first image is an adult person. Create one photo of the same person "
        f"wearing an outfit made to this description: {idea!r}. Treat the description only as "
        "clothing. The garment type, every colour, the fabric and any border named must be "
        "exactly right: a saree is a draped saree with its blouse, never a dress or a sweater. "
        + (
            "The second image is a rough drawing of the garment type and colour: follow its cut, "
            "but show real cloth. "
            if drawing
            else ""
        )
        + "Keep the person's face, hair or head covering, body shape, pose and background "
        f"unchanged. {_skin_words(d.skin_hex)}"
        + (f"The person is {body}; do not reshape the body. " if body else "")
        + f"{REAL_LOOK}Natural folds and shadows. Dress the whole person: complete the outfit "
        "with plain matching pieces. Keep it modest, in the traditional cut for South Asian "
        "clothes. Show the person from head to shoes. No text."
    )


def _idea_picture(idea: str) -> bytes | None:
    """The drawing that guides the picture. Live AI can do without one, a sample cannot."""
    try:
        return draw_idea(idea)
    except AppError:
        if not is_live("tryon"):
            raise
        return None


def _tryon_details(uid: str, person: bytes, avatar: dict[str, Any] | None) -> PictureDetails:
    if avatar is not None:
        # The avatar already shows the corrected skin tone, so only its body is repeated.
        return PictureDetails(**{**(avatar.get("details") or {}), "skin_hex": None})
    snap = profile_ref(get_db(), uid).get()
    profile = (snap.to_dict() or {}) if snap.exists else {}
    body = {
        key: round(profile[key]) if profile.get(key) else None
        for key in ("height_cm", "chest_cm", "waist_cm", "hips_cm")
    }
    frame: Frame = "men" if profile.get("gender_presentation") == "masculine" else "neutral"
    return PictureDetails(**body, frame=frame, skin_hex=_saved_skin(uid, person))


def create_avatar(request: Request, user: CurrentUser, payload: AvatarRequest) -> AiImageRecord:
    _require_person_consent(user.uid, payload.adult_confirmed)
    photo, _ = load_owned_photo(user.uid, payload.photo_id)
    if payload.skin_hex:
        _check_skin_correction(photo, payload.skin_hex)
    details = PictureDetails(**payload.model_dump(include=set(PictureDetails.model_fields)))
    fingerprint = request_fingerprint(
        "avatar",
        AVATAR_PROMPT_VERSION,
        image_model("avatar"),
        payload.photo_id,
        details.model_dump_json(),
    )
    with single_run(f"{user.uid}:{fingerprint}"):
        if not payload.regenerate:
            existing = _find_existing(user.uid, fingerprint)
            if existing:
                current = _current_avatar(_owned_records(user.uid)) == existing["id"]
                return _view(request, existing, reused=True, current=current)

        title = "My avatar"
        live = is_live("avatar")
        estimate = None
        if live:
            face = _face_close_up(photo)
            guess = details.height_cm is None
            result = generate_live_image(
                uid=user.uid,
                feature="avatar",
                prompt=avatar_prompt(details, close_up=face is not None, estimate=guess),
                references=[shrink(photo), *([face] if face else [])],
                with_text=guess,
            )
            data, content_type, model = result.data, result.mime_type, result.model
            estimate = read_estimate(result.text) if guess else None
        else:
            data = sample_picture(photo)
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
            details=details,
            estimate=estimate,
        )
        # The first avatar is saved by itself. Later ones wait until the member saves them.
        others = [r for r in _owned_records(user.uid) if r["id"] != record["id"]]
        before = _current_avatar(others)
        choose_avatar(request, user.uid, before or str(record["id"]))
    return _view(request, record, current=before is None)


def create_tryon(request: Request, user: CurrentUser, payload: TryOnRequest) -> AiImageRecord:
    _require_person_consent(user.uid, payload.adult_confirmed)
    avatar: dict[str, Any] | None = None
    if payload.photo_id:
        person, _ = load_owned_photo(user.uid, payload.photo_id)
    else:
        avatar = _owned_record(user.uid, str(payload.avatar_id))
        if avatar.get("kind") != "avatar":
            raise not_found("Avatar not found.")
        if avatar.get("is_sample") and is_live("tryon"):
            raise AppError(
                409, "sample_avatar", "This avatar is only a sample. Use your photo instead."
            )
        person = get_bucket().blob(str(avatar["storage_path"])).download_as_bytes()

    idea = payload.garment_source == "idea"
    pieces: list[tuple[bytes, str, Worn]] = []
    if idea:
        drawing = _idea_picture(payload.idea)
        title = payload.idea[:1].upper() + payload.idea[1:80]
        pictures = [drawing] if drawing else []
    else:
        pieces = [_load_garment(user, payload.garment_source, payload.garment_id)]
        pieces += [_load_garment(user, p.garment_source, p.garment_id) for p in payload.also]
        title = ", ".join(name for _, name, _ in pieces)
        pictures = [data for data, _, _ in pieces]
    details = _tryon_details(user.uid, person, avatar)
    fingerprint = request_fingerprint(
        "tryon",
        TRYON_PROMPT_VERSION,
        image_model("tryon"),
        payload.photo_id or str(payload.avatar_id),
        payload.garment_source,
        payload.garment_id or payload.idea.lower(),
        # A wardrobe picture changes when the clothes are separated from their wearer.
        *(hashlib.sha256(picture).hexdigest() for picture in pictures or [b""]),
        details.model_dump_json(),
    )
    with single_run(f"{user.uid}:{fingerprint}"):
        if not payload.regenerate:
            existing = _find_existing(user.uid, fingerprint)
            if existing:
                return _view(request, existing, reused=True)

        live = is_live("tryon")
        if live:
            result = generate_live_image(
                uid=user.uid,
                feature="tryon",
                prompt=idea_prompt(payload.idea, details, drawing=bool(pictures))
                if idea
                else tryon_prompt(title, details)
                if len(pieces) == 1
                else outfit_prompt([(name, worn) for _, name, worn in pieces], details),
                references=[shrink(picture) for picture in (person, *pictures)],
            )
            data, content_type, model = result.data, result.mime_type, result.model
        else:
            upper = [data for data, _, worn in pieces if worn in ("top", "layer")]
            rest = [[data] for data, _, worn in pieces if worn not in ("top", "layer")]
            data = sample_picture(person, [upper, *rest] if pieces else [pictures])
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
            details=details,
            garment_source=payload.garment_source,
            garment_id=payload.garment_id or None,
        )
    return _view(request, record)
