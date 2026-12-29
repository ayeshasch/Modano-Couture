"""The shop seen through one member's colours, liked colours and measurements.

Everything here is rule-based. Pieces outside the member's colours are never
hidden: they come back separately, so there is always more variety to look at.
"""

from __future__ import annotations

from typing import Any, Literal

from fastapi import Request
from pydantic import BaseModel

from app.catalog_service import catalog_view, filter_products, list_active_products
from app.firebase import get_db
from app.palette_service import (
    LIKED_COLOURS,
    PaletteResponse,
    colour_distance,
    get_user_palette,
)
from app.profile_service import profile_ref
from app.sizing_service import recommend_size

SUITS_DISTANCE = 18
LIKED_DISTANCE = 27  # a wider family, so "lilac" also finds its nearest neighbours
# The size guide is trusted only when the item comes in the member's own size.
_MIN_SIZE_CONFIDENCE = 0.31

ColourReason = Literal["liked", "suits"]


class PersonalMatch(BaseModel):
    colour_reason: ColourReason | None = None
    colour: str | None = None
    your_size: str | None = None


class PersonalProfile(BaseModel):
    has_colours: bool
    has_measurements: bool
    season: str | None = None
    skin_hex: str | None = None
    liked_colours: list[str] = []


def has_personal_colours(palette: PaletteResponse) -> bool:
    return palette.source != "default" or bool(palette.liked_colours)


def colour_match(
    product: dict[str, Any], palette: PaletteResponse
) -> tuple[ColourReason, str] | None:
    """Why this piece belongs to the member's colours, or None."""
    colours = [
        (str(c.get("name", "")), str(c["hex"]))
        for c in product.get("colours") or []
        if c.get("hex")
    ]
    for liked in palette.liked_colours:
        for name, hex_code in colours:
            near = colour_distance(hex_code, LIKED_COLOURS[liked]) < LIKED_DISTANCE
            if name.lower() == liked.lower() or near:
                return "liked", name
    if palette.source == "default":
        return None
    good = [*palette.best_colours, *palette.neutrals]
    good_names = {swatch.name.lower() for swatch in good}
    for name, hex_code in colours:
        if any(colour_distance(hex_code, c.hex) < SUITS_DISTANCE for c in palette.avoid_colours):
            # White is only "avoided" as stark optic white; a named best colour still counts.
            if name.lower() not in good_names:
                continue
        if name.lower() in good_names or any(
            colour_distance(hex_code, c.hex) < SUITS_DISTANCE for c in good
        ):
            return "suits", name
    return None


def your_size(product: dict[str, Any], profile: dict[str, Any]) -> str | None:
    sizes = [str(size) for size in product.get("sizes") or []]
    if not sizes:
        return None
    advice = recommend_size(
        chest_cm=profile.get("chest_cm"),
        waist_cm=profile.get("waist_cm"),
        hips_cm=profile.get("hips_cm"),
        category=str(product.get("category") or "Tops"),
        available_sizes=sizes,
    )
    return advice.recommended_size if advice.confidence >= _MIN_SIZE_CONFIDENCE else None


def _member(uid: str) -> tuple[PaletteResponse, dict[str, Any]]:
    snap = profile_ref(get_db(), uid).get()
    return get_user_palette(uid), (snap.to_dict() or {}) if snap.exists else {}


def _personal(palette: PaletteResponse, profile: dict[str, Any]) -> PersonalProfile:
    known = palette.source != "default"
    return PersonalProfile(
        has_colours=has_personal_colours(palette),
        has_measurements=any(profile.get(k) for k in ("chest_cm", "waist_cm", "hips_cm")),
        season=palette.season if known else None,
        skin_hex=palette.skin_hex if known else None,
        liked_colours=list(palette.liked_colours),
    )


def read_personal_catalog(
    request: Request, uid: str, *, my_colours: bool, my_size: bool, filters: dict[str, Any]
) -> dict[str, Any]:
    palette, profile = _member(uid)
    products = list_active_products()
    my_colours = my_colours and has_personal_colours(palette)
    inside: list[tuple[int, dict[str, Any]]] = []
    outside: list[dict[str, Any]] = []
    for product in filter_products(products, **filters):
        match = colour_match(product, palette)
        size = your_size(product, profile)
        if my_size and size is None:
            continue
        view = catalog_view(request, product)
        view["match"] = PersonalMatch(
            colour_reason=match[0] if match else None,
            colour=match[1] if match else None,
            your_size=size,
        ).model_dump()
        if my_colours and match is None:
            outside.append(view)
        else:
            # Liked colours first when the colour filter is on; otherwise shop order.
            inside.append((0 if my_colours and match and match[0] == "liked" else 1, view))
    if my_colours:
        inside.sort(key=lambda row: row[0])
    return {
        "items": [view for _, view in inside],
        "others": outside,
        "total": len(inside),
        "catalog_total": len(products),
        "personal": _personal(palette, profile),
    }


class OutfitIdea(BaseModel):
    title: str
    product_ids: list[str]
    note: str


_OUTFITS: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("Everyday", ("Tops", "Bottoms")),
    ("Layered", ("Knitwear", "Bottoms", "Outerwear")),
    ("Dressed up", ("Dresses", "Outerwear")),
    ("One and done", ("Co-ords",)),
)


def outfit_ideas(items: list[dict[str, Any]]) -> list[OutfitIdea]:
    """Pair pieces that already suit the member, without repeating a piece or a colour."""
    used: set[str] = set()
    ideas: list[OutfitIdea] = []
    for title, slots in _OUTFITS:
        chosen: list[dict[str, Any]] = []
        for slot in slots:
            taken = {str(item["match"]["colour"]) for item in chosen}
            options = [
                item
                for item in items
                if item.get("category") == slot
                and item["id"] not in used
                and int(item.get("stock", 0)) > 0
            ]
            fresh = [item for item in options if str(item["match"]["colour"]) not in taken]
            if not options:
                break
            chosen.append((fresh or options)[0])
        if len(chosen) != len(slots):
            continue
        used.update(str(item["id"]) for item in chosen)
        colours = list(dict.fromkeys(str(item["match"]["colour"]) for item in chosen))
        ideas.append(
            OutfitIdea(
                title=title,
                product_ids=[str(item["id"]) for item in chosen],
                note=" with ".join(colours),
            )
        )
    return ideas
