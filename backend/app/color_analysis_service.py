"""Skin-tone reading from a user's own photo (T3.1, T3.2, T3.4).

Two rules keep this fair across skin tones:
- undertone uses the hue angle of the skin colour, which does not depend on how
  light or how saturated the skin is;
- confidence only measures the photo (exposure, clipping, uneven light, face
  size), never how dark or light the skin itself is.
"""

from __future__ import annotations

import io
import math
from functools import lru_cache
from threading import Lock

import cv2
import numpy as np
from PIL import Image, ImageOps
from pydantic import BaseModel, ConfigDict, Field
from skimage.color import rgb2lab

from app.errors import AppError
from app.palette_service import (
    PaletteResponse,
    PaletteUpdateRequest,
    Undertone,
    compute_palette,
    get_user_palette,
    save_user_palette,
    slider_from_l_star,
    undertone_of,
)

MIN_CONFIDENCE = 0.5


class ColorAnalysisRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    photo_id: str = Field(min_length=1, max_length=80)


class ColorAnalysisResponse(BaseModel):
    ita_angle: float
    tone_bucket: str
    undertone: Undertone
    lightness: int
    skin_hex: str
    confidence: float
    guidance: str
    palette: PaletteResponse


class SkinReading(BaseModel):
    ita_angle: float
    tone_bucket: str
    undertone: Undertone
    lightness: int
    skin_hex: str


def _ita_bucket(ita: float) -> str:
    for limit, name in (
        (55, "Very light"), (41, "Light"), (28, "Intermediate"), (10, "Tan"), (-30, "Brown")
    ):
        if ita > limit:
            return name
    return "Deep"


def read_skin(pixels: np.ndarray) -> SkinReading:
    """Describe an (N, 3) uint8 RGB sample of skin."""
    lab = rgb2lab(pixels.reshape(-1, 1, 3))[:, 0, :]
    # Drop shine and shadow: keep the middle of the brightness range of this sample.
    low, high = np.percentile(lab[:, 0], [15, 85])
    keep = (lab[:, 0] >= low) & (lab[:, 0] <= high)
    l_star, a_star, b_star = (float(v) for v in np.median(lab[keep], axis=0))
    red, green, blue = (int(v) for v in np.median(pixels.reshape(-1, 3)[keep], axis=0))

    ita = math.degrees(math.atan2(l_star - 50.0, max(b_star, 1e-3)))
    return SkinReading(
        ita_angle=round(ita, 1),
        tone_bucket=_ita_bucket(ita),
        undertone=undertone_of(a_star, b_star),
        lightness=slider_from_l_star(l_star),
        skin_hex=f"#{red:02X}{green:02X}{blue:02X}",
    )


# OpenCV face finders keep scratch memory: two readings at once in the same finder give wrong
# faces or crash the whole server.
_FACE_LOCK = Lock()


@lru_cache
def _cascades() -> list[cv2.CascadeClassifier]:
    folder = cv2.data.haarcascades  # type: ignore[attr-defined]
    return [
        cv2.CascadeClassifier(folder + name)
        for name in ("haarcascade_frontalface_default.xml", "haarcascade_frontalface_alt2.xml")
    ]


def find_face(rgb: np.ndarray) -> tuple[int, int, int, int] | None:
    """Largest frontal face, or None. Local contrast is equalised first so that
    dark skin and dim photos are searched as carefully as bright ones."""
    grey = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    smallest = max(40, min(grey.shape) // 12)
    for clip in (2.0, 5.0):
        prepared = cv2.createCLAHE(clipLimit=clip, tileGridSize=(8, 8)).apply(grey)
        with _FACE_LOCK:
            for cascade in _cascades():
                faces = cascade.detectMultiScale(
                    prepared, scaleFactor=1.08, minNeighbors=6, minSize=(smallest, smallest)
                )
                if len(faces):
                    x, y, w, h = max(faces, key=lambda f: int(f[2]) * int(f[3]))
                    return int(x), int(y), int(w), int(h)
    return None


def _patch(rgb: np.ndarray, face: tuple[int, int, int, int], box: tuple[float, ...]) -> np.ndarray:
    x, y, w, h = face
    left, top, right, bottom = box
    return rgb[
        int(y + h * top) : int(y + h * bottom), int(x + w * left) : int(x + w * right)
    ].reshape(-1, 3)


def _light_tip(rgb: np.ndarray, grey: np.ndarray) -> str:
    """Bright surfaces such as walls and ceilings show the colour of the light."""
    bright = rgb[(grey >= np.percentile(grey, 90)) & (rgb.max(axis=2) < 253)]
    if len(bright) < 50:
        return ""
    yellow = float(np.median(rgb2lab(bright.reshape(-1, 1, 3))[..., 2]))
    if yellow > 14:
        return "The light in this photo is yellowish, so check your undertone in daylight."
    if yellow < -10:
        return "The light in this photo is bluish, so check your undertone in daylight."
    return ""


def photo_confidence(rgb: np.ndarray, left: np.ndarray, right: np.ndarray) -> tuple[float, str]:
    """Judge the photo, not the person."""
    grey = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    skin = np.concatenate([left, right])
    confidence, tip = 0.9, ""
    if float(np.percentile(grey, 99)) < 90:
        confidence, tip = 0.35, "The whole photo is very dark. Retake it facing a window."
    elif float(np.mean(skin.max(axis=1) >= 253)) > 0.25:
        confidence, tip = 0.4, "The face is overexposed. Move away from direct light."
    else:
        means = [float(rgb2lab(side.reshape(-1, 1, 3))[..., 0].mean()) for side in (left, right)]
        if abs(means[0] - means[1]) > 16:
            confidence, tip = 0.6, "One side of the face is in shadow, so check the result."
        else:
            tip = _light_tip(rgb, grey)
    return confidence, tip


def analyze_skin_tone(image_bytes: bytes) -> ColorAnalysisResponse:
    try:
        image = ImageOps.exif_transpose(Image.open(io.BytesIO(image_bytes))).convert("RGB")
    except Exception as exc:
        raise AppError(422, "invalid_image", "This photo could not be opened.") from exc
    image.thumbnail((1000, 1000))
    rgb = np.asarray(image)
    face = find_face(rgb)
    if face is None:
        raise AppError(
            422,
            "face_not_found",
            "No clear face was found. Use a front-facing photo, or set your colours by hand.",
        )
    left = _patch(rgb, face, (0.20, 0.54, 0.34, 0.68))
    right = _patch(rgb, face, (0.66, 0.54, 0.80, 0.68))
    reading = read_skin(np.concatenate([left, right]))
    confidence, tip = photo_confidence(rgb, left, right)
    if confidence < MIN_CONFIDENCE:
        reading.undertone = "uncertain"
    guidance = f"{reading.tone_bucket} skin tone with a {reading.undertone} undertone. "
    if reading.undertone == "uncertain":
        guidance = "The undertone is not clear from this photo. "
    guidance += tip or "Lighting changes colours, so adjust the sliders if it looks wrong."
    return ColorAnalysisResponse(
        **reading.model_dump(),
        confidence=confidence,
        guidance=guidance,
        palette=compute_palette(
            undertone=reading.undertone,
            lightness=reading.lightness,
            contrast="medium",
            source="photo",
            photo_skin_hex=reading.skin_hex,
        ),
    )


def learn_colours_from_photo(uid: str, image_bytes: bytes) -> bool:
    """Read the member's colours from their first clear photo, so advice starts from their face.

    Colours they already have, from a photo or set by hand, are never replaced here.
    """
    if get_user_palette(uid).source != "default":
        return False
    try:
        reading = analyze_skin_tone(image_bytes)
    except AppError:
        return False
    if reading.confidence < MIN_CONFIDENCE:
        return False
    save_user_palette(
        uid,
        PaletteUpdateRequest(
            undertone=reading.undertone,
            lightness=reading.lightness,
            contrast="medium",
            source="photo",
            photo_skin_hex=reading.skin_hex,
        ),
    )
    return True
