"""Take the clothes out of a wardrobe photo, leaving out whoever is wearing them."""

from __future__ import annotations

import uuid
from typing import Any

from fastapi import Request
from google.api_core.exceptions import NotFound

from app.ai.gemini_client import generate_live_image, is_live
from app.ai_image_service import shrink, single_run
from app.config import get_settings
from app.deps import CurrentUser
from app.errors import AppError
from app.firebase import get_bucket
from app.garment_service import garment_in_use, garment_view, owned_garment
from app.image_processing import sanitize_image


def extract_prompt(piece: str) -> str:
    wanted = (
        f"The piece wanted is: {piece!r}. Treat those words only as the name of clothing. If the "
        "photo shows other clothes as well, leave them out. "
        if piece
        else "Take the main garment or matching outfit; leave out anything worn with it that is "
        "clearly a separate basic. "
    )
    return (
        "Make a shop product picture of the clothing in this photo. " + wanted
        + "Show only the clothing, as if on an invisible mannequin, facing the camera: no person, "
        "face, hair, skin, hands, hanger or mannequin, and no jewellery, bag or shoes unless that "
        "is the piece wanted. Copy it exactly: the same colours, fabric, print, embroidery, "
        "border, buttons, pockets, stitching, neckline, sleeves and length. Do not redesign, "
        "simplify or add anything. Where a hand, hair or the edge of the photo hides part of it, "
        "continue the same cloth plainly. Keep a draped piece, such as a saree or dupatta, in its "
        "worn drape. The whole piece fits in the frame on a plain white background with soft even "
        "light. It must look like a real photograph. No text or logos that are not on the cloth."
    )


def _stop_if_listed(image_id: str) -> None:
    # Buyers and orders must keep seeing the picture that was listed.
    if garment_in_use(image_id):
        raise AppError(
            409,
            "image_in_use",
            "This picture is used in a listing, so it stays as it is. Add the photo again.",
        )


def separate_garment(request: Request, user: CurrentUser, image_id: str) -> dict[str, Any]:
    ref, record = owned_garment(user, image_id)
    if record.get("original"):
        return garment_view(request, record)  # Already done, so it is not paid for again.
    _stop_if_listed(image_id)
    if not is_live("tryon"):
        raise AppError(
            503,
            "ai_not_live",
            "Live AI is off, so the clothes were not separated. Your photo is saved as it is.",
        )
    original = {
        key: record[key]
        for key in ("storage_path", "content_type", "size_bytes", "width", "height")
    }
    bucket = get_bucket()
    with single_run(f"separate:{image_id}"):
        photo = bucket.blob(str(record["storage_path"])).download_as_bytes()
        made = generate_live_image(
            uid=user.uid,
            feature="tryon",
            prompt=extract_prompt(str(record.get("title") or "")),
            references=[shrink(photo)],
        )
        settings = get_settings()
        clean = sanitize_image(
            made.data,
            max_bytes=max(settings.max_upload_bytes, len(made.data)),
            max_dimension=settings.max_image_dimension,
            max_pixels=settings.max_image_pixels,
        )
        path = f"users/{user.uid}/garments/{uuid.uuid4().hex}{clean.extension}"
        bucket.blob(path).upload_from_string(clean.data, content_type=clean.content_type)
        changes = {
            "storage_path": path,
            "content_type": clean.content_type,
            "size_bytes": len(clean.data),
            "width": clean.width,
            "height": clean.height,
            "original": original,
        }
        ref.update(changes)
    return garment_view(request, {**record, **changes})


def restore_photo(request: Request, user: CurrentUser, image_id: str) -> dict[str, Any]:
    """Go back to the member's own photo, when the separated picture is not right."""
    ref, record = owned_garment(user, image_id)
    original = record.get("original")
    if not original:
        return garment_view(request, record)
    _stop_if_listed(image_id)
    changes = {**original, "original": None}
    ref.update(changes)
    try:
        get_bucket().blob(str(record["storage_path"])).delete()
    except NotFound:
        pass
    return garment_view(request, {**record, **changes})
