"""Deterministic rule-based colour palette generator and persistence (T3.3 & T3.5)."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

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


class PaletteUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    undertone: Undertone = "neutral"
    lightness: int = Field(default=50, ge=0, le=100)
    contrast: ContrastLevel = "medium"
    season: str | None = Field(default=None, max_length=60)


class PaletteResponse(BaseModel):
    undertone: Undertone
    lightness: int
    contrast: ContrastLevel
    season: str
    best_colours: list[PaletteSwatch]
    neutrals: list[PaletteSwatch]
    avoid_colours: list[PaletteSwatch]
    metals: list[str]
    source: str
    updated_at: str


def compute_palette(
    *,
    undertone: Undertone,
    lightness: int,
    contrast: ContrastLevel,
    season_override: str | None = None,
) -> PaletteResponse:
    base = _UNDERTONE_PALETTES[undertone]
    season = season_override.strip() if season_override and season_override.strip() else base["season"]
    if not season_override:
        if lightness <= 35:
            season = f"Deep {season}"
        elif lightness >= 70:
            season = f"Light {season}"
        if contrast == "high" and "Deep" not in season:
            season = f"Clear {season}"

    return PaletteResponse(
        undertone=undertone,
        lightness=lightness,
        contrast=contrast,
        season=season,
        best_colours=[PaletteSwatch(**c) for c in base["best_colours"]],
        neutrals=[PaletteSwatch(**c) for c in base["neutrals"]],
        avoid_colours=[PaletteSwatch(**c) for c in base["avoid_colours"]],
        metals=list(base["metals"]),
        source="manual",
        updated_at=datetime.now(UTC).isoformat(),
    )


def get_user_palette(uid: str) -> PaletteResponse:
    db = get_db()
    snap = db.collection(PALETTES_COLLECTION).document(uid).get()
    if snap.exists:
        data = snap.to_dict() or {}
        return PaletteResponse(**data)
    return compute_palette(undertone="neutral", lightness=50, contrast="medium")


def save_user_palette(uid: str, payload: PaletteUpdateRequest) -> PaletteResponse:
    palette = compute_palette(
        undertone=payload.undertone,
        lightness=payload.lightness,
        contrast=payload.contrast,
        season_override=payload.season,
    )
    db = get_db()
    db.collection(PALETTES_COLLECTION).document(uid).set(palette.model_dump())
    return palette


def reset_user_palette(uid: str) -> PaletteResponse:
    db = get_db()
    db.collection(PALETTES_COLLECTION).document(uid).delete()
    return compute_palette(undertone="neutral", lightness=50, contrast="medium")
