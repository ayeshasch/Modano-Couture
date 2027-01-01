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
from app.thrift_service import read_thrift_catalog

# What each "Styles you wear" choice in the profile means for the tags sellers put on pieces.
STYLE_TAGS: dict[str, tuple[str, ...]] = {
    "casual": ("Casual",),
    "high-couture": ("Couture",),
    "streetwear": ("Streetwear",),
    "avant-garde": ("Couture", "Streetwear"),
    "resort": ("Casual",),
    "tailoring": ("Formal",),
}
SUITS_DISTANCE = 18
LIKED_DISTANCE = 27  # a wider family, so "lilac" also finds its nearest neighbours
# The size guide is trusted only when the item comes in the member's own size.
_MIN_SIZE_CONFIDENCE = 0.31

ColourReason = Literal["liked", "suits"]


class PersonalMatch(BaseModel):
    colour_reason: ColourReason | None = None
    colour: str | None = None
    your_size: str | None = None
    style: str | None = None


class PersonalProfile(BaseModel):
    has_colours: bool
    has_measurements: bool
    season: str | None = None
    skin_hex: str | None = None
    liked_colours: list[str] = []
    styles: list[str] = []


def my_styles(profile: dict[str, Any]) -> list[str]:
    chosen = [str(choice) for choice in profile.get("style_preferences") or []]
    return list(dict.fromkeys(tag for c in chosen for tag in STYLE_TAGS.get(c, ())))


def style_match(piece: dict[str, Any], styles: list[str]) -> str | None:
    return next((tag for tag in styles if tag in (piece.get("style_tags") or [])), None)


def _added(piece: dict[str, Any]) -> str:
    """When a member put the piece up. Modano's own sample pieces have no date."""
    return str(piece.get("created_at") or "") if piece.get("owner_uid") else ""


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
        styles=my_styles(profile),
    )


def read_personal_catalog(
    request: Request, uid: str, *, my_colours: bool, my_size: bool, filters: dict[str, Any]
) -> dict[str, Any]:
    palette, profile = _member(uid)
    products = list_active_products()
    # What sellers added last comes first, so a new piece is seen by everyone at once.
    products.sort(key=_added, reverse=True)
    styles = my_styles(profile)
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
            style=style_match(product, styles),
        ).model_dump()
        # A seller may leave the colour out. That is no reason to hide the piece.
        if my_colours and match is None and product.get("colours"):
            outside.append(view)
        else:
            # Liked colours first when the colour filter is on; otherwise shop order.
            inside.append((0 if my_colours and match and match[0] == "liked" else 1, view))
    # Within that, pieces in the member's own styles come first.
    inside.sort(key=lambda row: (row[0], row[1]["match"]["style"] is None))
    outside.sort(key=lambda view: view["match"]["style"] is None)
    return {
        "items": [view for _, view in inside],
        "others": outside,
        "total": len(inside),
        "catalog_total": len(products),
        "personal": _personal(palette, profile),
    }


def read_personal_thrift(request: Request, uid: str, filters: dict[str, Any]) -> dict[str, Any]:
    """The thrift store with the member's own styles and size first. Nothing is hidden."""
    _, profile = _member(uid)
    styles = my_styles(profile)
    found = read_thrift_catalog(request, limit=None, **filters)
    for view in found["items"]:
        sized = {"sizes": [view["size"]], "category": view["category"]}
        view["match"] = PersonalMatch(
            your_size=your_size(sized, profile), style=style_match(view, styles)
        ).model_dump()
    found["items"].sort(
        key=lambda v: -((v["match"]["style"] is not None) + (v["match"]["your_size"] is not None))
    )
    return found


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
