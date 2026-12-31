"""Deterministic rule-based colour palette generator and persistence (T3.3 & T3.5)."""

from __future__ import annotations

import math
import warnings
from datetime import UTC, datetime
from typing import Any, Literal

import numpy as np
from pydantic import BaseModel, ConfigDict, Field, field_validator
from skimage.color import lab2rgb, rgb2lab

from app.firebase import get_db

PALETTES_COLLECTION = "palettes"

Undertone = Literal["warm", "cool", "neutral", "uncertain"]
ContrastLevel = Literal["low", "medium", "high"]

# Colours a member can pick as favourites, whatever their skin tone.
LIKED_COLOURS: dict[str, str] = {
    "Lilac": "#C8A2C8", "Plum": "#6B3F5E", "Blush": "#E8C4C0", "Rose": "#C96A7B",
    "Burgundy": "#7A1F2B", "Red": "#B3262E", "Rust": "#A64B2A", "Terracotta": "#B85C38",
    "Mustard": "#C99A2E", "Saffron": "#E3A21A", "Olive": "#6B7A4A", "Sage": "#9CAF88",
    "Forest": "#2F4F3A", "Teal": "#2A6F77", "Sky blue": "#8DB4D6", "Navy": "#24364B",
    "Ivory": "#F2EDE4", "Charcoal": "#3A3A38", "Black": "#1F1F1D",
}

# Rule-based seasonal & undertone palette data (heuristic, not objective diagnosis).
_UNDERTONE_PALETTES: dict[Undertone, dict[str, Any]] = {
    "warm": {
        "season": "Warm Autumn",
        "best_colours": [
            {"name": "Terracotta", "hex": "#C86D51"},
            {"name": "Olive", "hex": "#6B705C"},
            {"name": "Mustard", "hex": "#C99A2E"},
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


def advice_colours() -> dict[str, str]:
    """Every colour the advice can name, in lower case."""
    return {
        swatch["name"].lower(): swatch["hex"]
        for palette in _UNDERTONE_PALETTES.values()
        for swatch in [*palette["best_colours"], *palette["neutrals"]]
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
    # The colour read from the photo. It is kept apart from any correction by hand.
    photo_skin_hex: str | None = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")


class LikedColoursRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    colours: list[str] = Field(max_length=len(LIKED_COLOURS))

    @field_validator("colours")
    @classmethod
    def _known(cls, value: list[str]) -> list[str]:
        unknown = [name for name in value if name not in LIKED_COLOURS]
        if unknown:
            raise ValueError(f"Unknown colour: {unknown[0]}")
        return list(dict.fromkeys(value))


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
    skin_hex: str
    photo_skin_hex: str | None = None
    liked_colours: list[str] = []
    colour_choices: list[PaletteSwatch] = [
        PaletteSwatch(name=name, hex=code) for name, code in LIKED_COLOURS.items()
    ]
    updated_at: str


def _lab(hex_code: str) -> np.ndarray:
    rgb = np.array([[[int(hex_code[i : i + 2], 16) / 255 for i in (1, 3, 5)]]])
    return rgb2lab(rgb)[0, 0]


def colour_distance(first: str, second: str) -> float:
    """CIE76 difference between two hex colours; under about 10 looks similar."""
    return float(np.linalg.norm(_lab(first) - _lab(second)))


def lightness_gap(first: str, second: str) -> float:
    return abs(float(_lab(first)[0] - _lab(second)[0]))


def _to_hex(l_star: float, a_star: float, b_star: float) -> str:
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")  # out-of-gamut values are clipped on purpose
        rgb = np.clip(lab2rgb(np.array([[[l_star, a_star, b_star]]]))[0, 0], 0, 1)
    return "#" + "".join(f"{round(float(value) * 255):02X}" for value in rgb)


def undertone_of(a_star: float, b_star: float) -> Undertone:
    """Undertone from hue alone, which does not depend on how light the skin is."""
    if math.hypot(a_star, b_star) < 4:
        return "uncertain"
    hue = math.degrees(math.atan2(b_star, a_star))
    return "warm" if hue >= 62 else "cool" if hue <= 50 else "neutral"


# Human skin spans roughly L* 20 to 80; stretch that to the 0-100 slider.
def slider_from_l_star(l_star: float) -> int:
    return int(np.clip(round((l_star - 20) / 60 * 100), 0, 100))


_SKIN_HUE = {"warm": 66.0, "neutral": 56.0, "cool": 46.0}


def skin_colour(undertone: Undertone, lightness: int, photo_skin_hex: str | None) -> str:
    """The member's skin colour: the photo reading, moved only where they corrected it."""
    chroma, hue = 22.0, _SKIN_HUE.get(undertone, 56.0)
    l_star = 20 + lightness * 0.6
    if photo_skin_hex:
        photo_l, a_star, b_star = (float(v) for v in _lab(photo_skin_hex))
        same_tone = undertone in ("uncertain", undertone_of(a_star, b_star))
        if same_tone and lightness == slider_from_l_star(photo_l):
            return photo_skin_hex.upper()
        # Move from the photo itself, so very light and very dark skin (past the ends of the
        # slider) is corrected by the same small steps as everyone else's.
        l_star = photo_l + (lightness - slider_from_l_star(photo_l)) * 0.6
        chroma = math.hypot(a_star, b_star)
        if same_tone:
            hue = math.degrees(math.atan2(b_star, a_star))
    radians = math.radians(hue)
    return _to_hex(l_star, chroma * math.cos(radians), chroma * math.sin(radians))


def _adapt(hex_code: str, lightness: int, contrast: ContrastLevel) -> str:
    """Shift a base colour for the wearer: depth follows skin, strength follows contrast."""
    chroma, spread = {"low": (0.72, 0.8), "medium": (1.0, 1.0), "high": (1.25, 1.15)}[contrast]
    l_star, a_star, b_star = _lab(hex_code)
    l_star = 50 + (l_star - 50) * spread + (lightness - 50) * 0.24
    return _to_hex(float(np.clip(l_star, 14, 95)), a_star * chroma, b_star * chroma)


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
    photo_skin_hex: str | None = None,
    liked_colours: list[str] | None = None,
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
        skin_hex=skin_colour(undertone, lightness, photo_skin_hex),
        photo_skin_hex=photo_skin_hex,
        liked_colours=liked_colours or [],
        updated_at=datetime.now(UTC).isoformat(),
    )


def default_palette(liked_colours: list[str] | None = None) -> PaletteResponse:
    return compute_palette(
        undertone="neutral",
        lightness=50,
        contrast="medium",
        source="default",
        liked_colours=liked_colours,
    )


def get_user_palette(uid: str) -> PaletteResponse:
    """Only the member's choices are stored; the colours are worked out on each read."""
    snap = get_db().collection(PALETTES_COLLECTION).document(uid).get()
    data = (snap.to_dict() or {}) if snap.exists else {}
    liked = [name for name in data.get("liked_colours") or [] if name in LIKED_COLOURS]
    if not data.get("undertone"):
        return default_palette(liked)
    palette = compute_palette(
        undertone=data["undertone"],
        lightness=data["lightness"],
        contrast=data["contrast"],
        source=data["source"],
        photo_skin_hex=data.get("photo_skin_hex"),
        liked_colours=liked,
    )
    palette.updated_at = str(data.get("updated_at") or palette.updated_at)
    return palette


def save_user_palette(uid: str, payload: PaletteUpdateRequest) -> PaletteResponse:
    ref = get_db().collection(PALETTES_COLLECTION).document(uid)
    ref.set({**payload.model_dump(), "updated_at": datetime.now(UTC).isoformat()}, merge=True)
    return get_user_palette(uid)


def save_liked_colours(uid: str, payload: LikedColoursRequest) -> PaletteResponse:
    ref = get_db().collection(PALETTES_COLLECTION).document(uid)
    ref.set({"liked_colours": payload.colours}, merge=True)
    return get_user_palette(uid)


def reset_user_palette(uid: str) -> PaletteResponse:
    """Forget the skin tone settings. Favourite colours are a separate choice and stay."""
    liked = get_user_palette(uid).liked_colours
    get_db().collection(PALETTES_COLLECTION).document(uid).set({"liked_colours": liked})
    return default_palette(liked)
