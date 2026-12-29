"""Deterministic CV skin-tone and colour analysis (T3.1, T3.2, T3.4)."""

from __future__ import annotations

import io
import math

import numpy as np
from PIL import Image
from pydantic import BaseModel

from app.errors import AppError
from app.palette_service import PaletteResponse, Undertone, compute_palette


class ColorAnalysisResponse(BaseModel):
    ita_angle: float
    tone_bucket: str
    undertone: Undertone
    lightness: int
    confidence: float
    guidance: str
    palette: PaletteResponse


def _rgb_to_lab_mean(rgb_pixels: np.ndarray) -> tuple[float, float, float]:
    """Convert an (N, 3) uint8 RGB array to mean CIELAB (L*, a*, b*)."""
    srgb = rgb_pixels.astype(np.float64) / 255.0
    linear = np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4)

    # sRGB to XYZ (D65)
    m = np.array(
        [
            [0.4124564, 0.3575761, 0.1804375],
            [0.2126729, 0.7151522, 0.0721750],
            [0.0193339, 0.1191920, 0.9503041],
        ]
    )
    xyz = linear @ m.T
    xyz_ref = np.array([0.95047, 1.00000, 1.08883])
    norm = xyz / xyz_ref

    eps = 0.008856
    kappa = 903.3
    f = np.where(norm > eps, np.cbrt(norm), (kappa * norm + 16.0) / 116.0)

    l_star = 116.0 * f[:, 1] - 16.0
    a_star = 500.0 * (f[:, 0] - f[:, 1])
    b_star = 200.0 * (f[:, 1] - f[:, 2])

    return float(np.median(l_star)), float(np.median(a_star)), float(np.median(b_star))


def _ita_bucket(ita: float) -> str:
    if ita > 55:
        return "Very Light"
    if ita > 41:
        return "Light"
    if ita > 28:
        return "Intermediate"
    if ita > 10:
        return "Tan"
    if ita > -30:
        return "Brown"
    return "Deep"


def analyze_skin_tone(image_bytes: bytes) -> ColorAnalysisResponse:
    try:
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    except Exception as exc:
        raise AppError(
            status_code=422,
            code="invalid_image",
            message="Could not decode image for colour analysis.",
        ) from exc

    w, h = img.size
    if w < 32 or h < 32:
        raise AppError(
            status_code=422,
            code="image_too_small",
            message="Image is too small for colour analysis.",
        )

    # Sample central cheek/forehead region (middle 40% x 40%)
    x0, x1 = int(w * 0.3), int(w * 0.7)
    y0, y1 = int(h * 0.3), int(h * 0.7)
    crop = np.asarray(img.crop((x0, y0, x1, y1))).reshape(-1, 3)

    l_val, a_val, b_val = _rgb_to_lab_mean(crop)
    ita = math.degrees(math.atan2(l_val - 50.0, b_val if abs(b_val) > 1e-3 else 1e-3))

    # Lighting confidence: penalize extreme dark (<20) or blown-out (>92) L*
    confidence = 0.85
    if l_val < 20 or l_val > 92:
        confidence = 0.35
    elif l_val < 30 or l_val > 85:
        confidence = 0.6

    if confidence < 0.5:
        undertone: Undertone = "uncertain"
        guidance = "Low lighting confidence. Retake in natural daylight facing the camera."
    else:
        if b_val - a_val > 4.0:
            undertone = "warm"
        elif a_val - b_val > 2.0 or b_val < 8.0:
            undertone = "cool"
        else:
            undertone = "neutral"
        guidance = f"Detected {undertone} undertone ({_ita_bucket(ita)} tone)."

    lightness = max(0, min(100, int(round(l_val))))
    palette = compute_palette(undertone=undertone, lightness=lightness, contrast="medium")

    return ColorAnalysisResponse(
        ita_angle=round(ita, 2),
        tone_bucket=_ita_bucket(ita),
        undertone=undertone,
        lightness=lightness,
        confidence=round(confidence, 2),
        guidance=guidance,
        palette=palette,
    )
