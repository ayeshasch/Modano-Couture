"""Deterministic rule-based colour palette generator and persistence (T3.3 & T3.5)."""

from __future__ import annotations

import warnings
from datetime import UTC, datetime
from typing import Any, Literal

import numpy as np
from pydantic import BaseModel, ConfigDict, Field
from skimage.color import lab2rgb, rgb2lab

from app.firebase import get_db

PALETTES_COLLECTION = "palettes"

Undertone = Literal["warm", "cool", "neutral", "uncertain"]
ContrastLevel = Literal["low", "medium", "high"]

# Rule-based seasonal & undertone palette data (heuristic, not objective diagnosis).
_UNDERTONE_PALETTES: dict[Undertone, dict[str, Any]] = {
    "warm": {
        "season": "Warm Autumn",
        "best_colours": [
            {"name": "Terracotta", "hex": "#C86D51"},
            {"name": "Olive", "hex": "#6B705C"},
            {"name": "Mustard", "hex": "#D4A373"},
            {"name": "Rust", "hex": "#9C4A33"},
            {"name": "Forest", "hex": "#3A5A40"},
            {"name": "Camel", "hex": "#C19A6B"},
        ],
        "neutrals": [
            {"name": "Warm Ivory", "hex": "#FAF3E0"},
            {"name": "Espresso", "hex": "#3D2B1F"},
            {"name": "Sand", "hex": "#D8C3A5"},
        ],
        "avoid_colours": [
            {"name": "Icy Neon Pink", "hex": "#FF6EC7"},
            {"name": "Stark Optic White", "hex": "#FFFFFF"},
        ],
        "metals": ["Gold", "Brass", "Copper"],
    },
    "cool": {
        "season": "Cool Winter",
        "best_colours": [
            {"name": "Emerald", "hex": "#1B4332"},
            {"name": "Sapphire", "hex": "#1D3557"},
            {"name": "Plum", "hex": "#5E3056"},
            {"name": "Rosewood", "hex": "#9E4770"},
            {"name": "Slate Blue", "hex": "#457B9D"},
            {"name": "Burgundy", "hex": "#6D1A36"},
        ],
        "neutrals": [
            {"name": "Crisp White", "hex": "#F8F9FA"},
            {"name": "Charcoal", "hex": "#2B2D42"},
            {"name": "Cool Taupe", "hex": "#8D99AE"},
        ],
        "avoid_colours": [
            {"name": "Mustard Yellow", "hex": "#D4A017"},
            {"name": "Warm Orange", "hex": "#E76F51"},
        ],
        "metals": ["Silver", "Platinum", "White Gold"],
    },
    "neutral": {
        "season": "Soft Neutral",
        "best_colours": [
            {"name": "Sage", "hex": "#748E73"},
            {"name": "Dusty Rose", "hex": "#B5838D"},
            {"name": "Teal", "hex": "#2A6F77"},
            {"name": "Champagne", "hex": "#D6C5B3"},
            {"name": "Muted Navy", "hex": "#2F3E56"},
            {"name": "Mauve", "hex": "#8E7C93"},
        ],
        "neutrals": [
            {"name": "Alabaster", "hex": "#F5F2EB"},
            {"name": "Graphite", "hex": "#3C3F45"},
            {"name": "Stone", "hex": "#B8B2A6"},
        ],
        "avoid_colours": [
            {"name": "Neon Lime", "hex": "#B5FF00"},
            {"name": "Harsh Magenta", "hex": "#FF0090"},
        ],
        "metals": ["Champagne Gold", "Rose Gold", "Brushed Silver"],
    },
    "uncertain": {
        "season": "Balanced Classic",
        "best_colours": [
            {"name": "Deep Teal", "hex": "#1F5E63"},
            {"name": "Soft Burgundy", "hex": "#7A2E3A"},
            {"name": "Warm Navy", "hex": "#263850"},
            {"name": "Sage Olive", "hex": "#6E7F68"},
        ],
        "neutrals": [
            {"name": "Off-White", "hex": "#F7F5F0"},
            {"name": "Soft Black", "hex": "#232323"},
            {"name": "Greige", "hex": "#BEB8AE"},
        ],
        "avoid_colours": [
            {"name": "Fluorescent Yellow", "hex": "#E8FF00"},
        ],
        "metals": ["Gold", "Silver"],
    },
}


class PaletteSwatch(BaseModel):
    name: str
    hex: str


PaletteSource = Literal["default", "manual", "photo"]


class PaletteUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    undertone: Undertone = "neutral"
    lightness: int = Field(default=50, ge=0, le=100)
    contrast: ContrastLevel = "medium"
    source: Literal["manual", "photo"] = "manual"


class PaletteResponse(BaseModel):
    undertone: Undertone
    lightness: int
    contrast: ContrastLevel
    season: str
    best_colours: list[PaletteSwatch]
    neutrals: list[PaletteSwatch]
    avoid_colours: list[PaletteSwatch]
    metals: list[str]
    source: PaletteSource
    updated_at: str


def _lab(hex_code: str) -> np.ndarray:
    rgb = np.array([[[int(hex_code[i : i + 2], 16) / 255 for i in (1, 3, 5)]]])
    return rgb2lab(rgb)[0, 0]


def colour_distance(first: str, second: str) -> float:
    """CIE76 difference between two hex colours; under about 10 looks similar."""
    return float(np.linalg.norm(_lab(first) - _lab(second)))


def _adapt(hex_code: str, lightness: int, contrast: ContrastLevel) -> str:
    """Shift a base colour for the wearer: depth follows skin, strength follows contrast."""
    chroma, spread = {"low": (0.72, 0.8), "medium": (1.0, 1.0), "high": (1.25, 1.15)}[contrast]
    l_star, a_star, b_star = _lab(hex_code)
    l_star = 50 + (l_star - 50) * spread + (lightness - 50) * 0.24
    lab = np.array([[[np.clip(l_star, 14, 95), a_star * chroma, b_star * chroma]]])
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")  # out-of-gamut values are clipped on purpose
        rgb = np.clip(lab2rgb(lab)[0, 0], 0, 1)
    return "#" + "".join(f"{round(float(value) * 255):02X}" for value in rgb)


def _season(undertone: Undertone, lightness: int, contrast: ContrastLevel) -> str:
    depth = "Deep " if lightness <= 35 else "Light " if lightness >= 70 else ""
    clarity = "Clear " if contrast == "high" else "Muted " if contrast == "low" else ""
    return f"{clarity}{depth}{_UNDERTONE_PALETTES[undertone]['season']}"


def compute_palette(
    *,
    undertone: Undertone,
    lightness: int,
    contrast: ContrastLevel,
    source: PaletteSource = "manual",
) -> PaletteResponse:
    base = _UNDERTONE_PALETTES[undertone]
    return PaletteResponse(
        undertone=undertone,
        lightness=lightness,
        contrast=contrast,
        season=_season(undertone, lightness, contrast),
        best_colours=[
            PaletteSwatch(name=c["name"], hex=_adapt(c["hex"], lightness, contrast))
            for c in base["best_colours"]
        ],
        neutrals=[PaletteSwatch(**c) for c in base["neutrals"]],
        avoid_colours=[PaletteSwatch(**c) for c in base["avoid_colours"]],
        metals=list(base["metals"]),
        source=source,
        updated_at=datetime.now(UTC).isoformat(),
    )


def default_palette() -> PaletteResponse:
    return compute_palette(
        undertone="neutral", lightness=50, contrast="medium", source="default"
    )


def get_user_palette(uid: str) -> PaletteResponse:
    snap = get_db().collection(PALETTES_COLLECTION).document(uid).get()
    if snap.exists:
        return PaletteResponse(**(snap.to_dict() or {}))
    return default_palette()


def save_user_palette(uid: str, payload: PaletteUpdateRequest) -> PaletteResponse:
    palette = compute_palette(**payload.model_dump())
    get_db().collection(PALETTES_COLLECTION).document(uid).set(palette.model_dump())
    return palette


def reset_user_palette(uid: str) -> PaletteResponse:
    get_db().collection(PALETTES_COLLECTION).document(uid).delete()
    return default_palette()
