"""Personal stylist grounded in the live catalogue and the member's own colours.

It looks up the shop, the saved palette (read from their photo) and their measurements for
every answer, so it never invents an item. A garment that was asked for by name is never
swapped for another one: when the shop has none, it says so and draws the idea instead.
"""

from __future__ import annotations

import re
from typing import Any, Literal

from fastapi import Request
from pydantic import BaseModel, ConfigDict, Field

from app.ai.gemini_client import is_live
from app.ai_image_service import current_avatar
from app.catalog_service import catalog_view, list_active_products
from app.deps import CurrentUser
from app.design_studio import (
    FABRICS,
    FITS,
    DesignSketchResponse,
    colour_hex,
    colour_words,
    idea_text,
    is_design_request,
    sketch_design,
    undrawn_garment,
)
from app.errors import AppError
from app.firebase import get_db
from app.garment_art import named_garment, template_for
from app.garment_service import list_garment_images
from app.palette_service import (
    PaletteResponse,
    PaletteSwatch,
    colour_distance,
    get_user_palette,
)
from app.personal_shop import colour_match, has_personal_colours, my_styles, style_match
from app.profile_service import profile_ref

_STOP = {
    "the", "and", "for", "with", "that", "this", "want", "need", "show", "find", "something",
    "some", "please", "can", "you", "give", "looking", "look", "wear", "what", "should", "like",
    "under", "below", "less", "than", "max", "pkr", "rs", "rupees", "budget", "within", "outfit",
    "have", "any", "are", "there", "get", "from", "his", "her", "him", "our", "your", "would",
}
_SYNONYMS = {
    "wedding": ["formal", "couture"], "mehndi": ["saffron", "mustard", "formal"],
    "eid": ["formal", "kurta"], "party": ["couture", "formal"], "evening": ["couture", "formal"],
    "office": ["formal", "tailored"], "work": ["formal", "tailored"],
    "interview": ["formal", "blazer"], "university": ["casual"], "college": ["casual"],
    "everyday": ["casual"], "summer": ["linen", "cotton"], "winter": ["wool", "knitwear"],
    "warm": ["wool", "knitwear"], "green": ["sage", "olive", "forest"], "yellow": ["mustard"],
    "red": ["rust", "terracotta", "burgundy"], "orange": ["terracotta", "rust"],
    "blue": ["navy"], "purple": ["plum"], "pink": ["blush"], "white": ["ivory", "cream"],
    "grey": ["charcoal"], "gray": ["charcoal"], "pants": ["trousers", "bottoms"],
    "shirt": ["blouse", "tops"], "gift": ["merch"], "print": ["exclusive"], "sweater": ["knitwear"],
}


class StylistRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    message: str = Field(min_length=2, max_length=500)
    max_price_minor: int | None = Field(default=None, gt=0)
    # Where to look: any piece they can think of, their own clothes, or the shop.
    source: Literal["idea", "wardrobe", "shop"] = "idea"


# Asking what suits them, rather than for a certain piece.
_ABOUT_ME = re.compile(
    r"\b(suits?|flatters?|flattering|looks? (?:good|best|nice)|best|match(?:es)?|go(?:es)? with)\b"
    r".*\b(me|my|i|face|skin|complexion|tone)\b"
    r"|\bmy (?:face|skin|complexion|undertone|skin tone|colou?rs?|palette)\b"
    r"|\b(?:which|what) (?:colou?rs?|designs?|styles?|shades?)\b"
)
_ABOUT_ME_WORDS = {
    "which", "color", "colors", "colour", "colours", "design", "designs", "style", "styles",
    "shade", "shades", "suit", "suits", "face", "skin", "tone", "complexion", "undertone", "best",
    "good", "nice", "looks", "flatter", "flatters", "flattering", "match", "matches", "palette",
    "according", "based", "recommend", "suggest", "clothes", "pieces", "goes", "saved", "near",
    "pick", "picks", "photo", "picture",
}
# Garment names that mean the same kind of piece.
_FAMILIES = ({"dress", "slipdress"}, {"knit", "cardigan"}, {"coat", "jacket"}, {"blazer", "coord"})


class StylistItem(BaseModel):
    id: str
    name: str
    brand: str
    category: str
    price_minor: int
    image_url: str
    colours: list[str]
    sizes: list[str]
    reason: str


class WardrobePick(BaseModel):
    id: str
    title: str
    image_url: str
    reason: str


class StylistResponse(BaseModel):
    advice: str
    items: list[StylistItem]
    budget_minor: int | None = None
    used_palette: bool = False
    design: DesignSketchResponse | None = None
    colours: list[PaletteSwatch] = []
    wardrobe: list[WardrobePick] = []
    # A piece in words that can be shown on the member's avatar.
    idea: str | None = None
    # True when they asked to see it, so the page puts it on the avatar straight away.
    show_on_me: bool = False


def parse_budget_minor(message: str) -> int | None:
    """Read limits such as "under 10,000", "below 8k" or "budget 5000"."""
    match = re.search(
        r"(?:under|below|less than|up ?to|within|max(?:imum)?|budget(?: of| is)?)\s*"
        r"(?:pkr|rs\.?|rupees)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k)?\b",
        message.lower(),
    )
    if not match:
        return None
    value = float(match.group(1).replace(",", "")) * (1000 if match.group(2) else 1)
    return int(value * 100) or None


def _tokens(message: str) -> list[str]:
    words = [w for w in re.findall(r"[a-z]+", message.lower()) if len(w) > 2 and w not in _STOP]
    return list(dict.fromkeys(words))


def _haystack(product: dict[str, Any]) -> set[str]:
    text = " ".join(
        [
            str(product.get("name", "")),
            str(product.get("category", "")),
            str(product.get("brand", "")),
            str(product.get("description", "")),
            " ".join(str(tag) for tag in product.get("style_tags") or []),
            " ".join(str(c.get("name", "")) for c in product.get("colours") or []),
        ]
    ).lower()
    words = set(re.findall(r"[a-z]+", text))
    return words | {word[:-1] for word in words if word.endswith("s")}


def _score(product: dict[str, Any], tokens: list[str]) -> tuple[float, list[str]]:
    words = _haystack(product)
    name_words = set(re.findall(r"[a-z]+", str(product.get("name", "")).lower()))
    score, matched = 0.0, []
    for token in tokens:
        stem = token[:-1] if token.endswith("s") else token
        if token in words or stem in words:
            score += 3.0 if (token in name_words or stem in name_words) else 2.0
            matched.append(token)
        elif any(alt in words for alt in _SYNONYMS.get(token, [])):
            score += 1.0
            matched.append(token)
    return score, matched


def _family(template: str) -> set[str]:
    return next((group for group in _FAMILIES if template in group), {template})


def _shape_tip(profile: dict[str, Any]) -> str:
    """One general cutting-room rule from the saved measurements."""
    chest, waist, hips = (float(profile.get(k) or 0) for k in ("chest_cm", "waist_cm", "hips_cm"))
    if not (chest and waist and hips):
        return ""
    if hips - chest > 6:
        return " For your measurements, try detail at the neckline and an A-line shape below."
    if chest - hips > 6:
        return " For your measurements, try an open neckline and a fuller skirt or wide trousers."
    if waist / hips < 0.75:
        return " For your measurements, wrap and belted shapes follow your waist well."
    return " For your measurements, straight cuts and long open layers fall well."


def _garment_phrase(message: str, garment: str) -> str:
    """"Show me a red saree for a wedding" becomes "red saree"."""
    return " ".join([*colour_words(message)[:2], garment])


def _drawing(message: str, uid: str, *, allow_live: bool) -> DesignSketchResponse:
    return sketch_design(message, uid, allow_live=allow_live)


_WARDROBE_WORDS = re.compile(
    r"\b(wardrobe|closet|my (?:own )?clothes|my own|(?:clothes|pieces|things) i (?:have|own))\b"
)
_SHOP_WORDS = re.compile(
    r"\b(shop|store|buy|price|cost|catalogue|catalog|exclusive|merch|pkr|rupees|for sale)\b"
)
_OCCASIONS = (
    ("wedding", r"wedding|shaadi|shadi|nikah|barat|baraat|walima|mehndi|mayun|bride|groom"),
    ("party", r"party|evening|dinner|formal|gala|reception"),
    ("office", r"office|work|interview|meeting|business|presentation"),
    ("eid", r"eid|jumma|ramadan|iftar"),
    ("casual", r"casual|university|college|everyday|daily|weekend|travel|summer|winter"),
)
# What to picture when they name an occasion or a colour, but no garment.
_USUAL = {
    "men": {
        "wedding": "sherwani", "party": "suit", "office": "suit", "eid": "shalwar kameez",
        "casual": "kurta",
    },
    "women": {
        "wedding": "lehenga", "party": "saree", "office": "blazer", "eid": "shalwar kameez",
        "casual": "kurta",
    },
    "neutral": {"office": "blazer", "casual": "kurta"},
}


def _occasion(message: str) -> str:
    lowered = message.lower()
    return next((name for name, words in _OCCASIONS if re.search(rf"\b({words})\b", lowered)), "")


def _frame(avatar: dict[str, Any] | None, profile: dict[str, Any]) -> str:
    frame = ((avatar or {}).get("details") or {}).get("frame")
    if frame in ("men", "women"):
        return str(frame)
    return {"masculine": "men", "feminine": "women"}.get(
        str(profile.get("gender_presentation") or ""), "neutral"
    )


def _profile(uid: str) -> dict[str, Any]:
    snap = profile_ref(get_db(), uid).get()
    return (snap.to_dict() or {}) if snap.exists else {}


NEEDS_FACE = (
    "I need to see your colouring first. Add a clear photo of your face in Avatar "
    "Studio or Colour Palette, then ask me again."
)


def _asks_about_me(message: str) -> bool:
    return bool(_ABOUT_ME.search(message.lower()))


def _suit_is_a_verb(message: str) -> bool:
    """"What would suit me" does not name a garment."""
    return not re.search(
        r"\b(?:a|an|the|this|some|of)\b[^.?!]*\bsuits?\b(?! (?:me|my)\b)", message.lower()
    )


def _names_something_else(described: str, asked: list[str]) -> bool:
    """"Red gharara" or "blue peplum top" names a piece this app has no word for."""
    if undrawn_garment(described):
        return True
    known = {*FABRICS, *FITS, "colour", "color", "shade", "nice", "new", "clothes", "wearing"}
    known |= {word for colour in asked for word in colour.split()}
    return bool(asked) and any(word not in known for word in _tokens(described))


def imagine(uid: str, message: str) -> StylistResponse:
    """Picture any piece they describe, whether or not a shop sells it."""
    profile, palette, avatar = _profile(uid), get_user_palette(uid), current_avatar(uid)
    about_me, knows_face = _asks_about_me(message), palette.source != "default"
    named, asked, occasion = named_garment(message), colour_words(message), _occasion(message)
    if about_me and named and named[0] == "suit" and _suit_is_a_verb(message):
        named = None
    if about_me and not knows_face and not asked:
        return StylistResponse(advice=NEEDS_FACE, items=[])

    described = idea_text(message)
    if named and not about_me:
        idea = described if asked or not knows_face else None
        garment = named[0]
    elif not named and not about_me and (
        undrawn_garment(described) or (not occasion and _names_something_else(described, asked))
    ):
        idea = garment = described
    elif named or about_me or asked or occasion:
        idea = None
        garment = named[0] if named else _USUAL[_frame(avatar, profile)].get(
            occasion, "shalwar kameez"
        )
    elif is_design_request(message):
        idea = garment = described
    else:
        return StylistResponse(
            advice="Tell me a piece, a colour or an occasion, for example 'a navy sherwani', "
            "'something for a wedding' or 'which colours suit me', and I will show it on you.",
            items=[],
        )
    chosen_for_them = idea is None and not asked and knows_face
    if idea is None:
        colour = asked[0] if asked else palette.best_colours[0].name.lower() if knows_face else ""
        # Keep the rest of their words, such as the fabric, when they named the garment.
        keep = described if named and not about_me else garment
        idea = f"{colour} {keep}".strip()

    can_wear = avatar is not None
    design = None
    try:
        # One paid picture is enough: with an avatar, that is the picture of them wearing it.
        design = _drawing(idea, uid, allow_live=not can_wear)
    except AppError as exc:
        if exc.code != "garment_not_known":
            raise
        if not (can_wear and is_live("tryon")):
            return StylistResponse(advice=exc.message, items=[])

    parts = []
    if about_me and knows_face:
        parts.append(_colour_advice(palette, profile))
    elif chosen_for_them:
        parts.append(f"I chose {palette.best_colours[0].name.lower()} because it suits you.")
    parts.append(f"Here is the {idea[:1].lower()}{idea[1:]}{' on you' if can_wear else ''}.")
    if not can_wear:
        parts.append("Make your avatar first and I will show it on you.")
    return StylistResponse(
        advice=" ".join(parts),
        items=[],
        design=design,
        idea=idea,
        show_on_me=can_wear,
        used_palette=about_me or chosen_for_them,
        colours=palette.best_colours if about_me and knows_face else [],
    )


_BOTTOMS = {"trousers", "skirt", "shorts"}
_WHOLE = {
    "dress", "slipdress", "saree", "lehenga", "sherwani", "kameez", "abaya", "coord", "kurta",
}
_FESTIVE = {"saree", "lehenga", "sherwani"}
_SMART = {"blazer", "coat", "shirt", "trousers", *_WHOLE}


def from_wardrobe(request: Request, user: CurrentUser, message: str) -> StylistResponse:
    """Use only clothes the member owns, going by the names they gave them."""
    pieces = list_garment_images(request, user)
    if not pieces:
        return StylistResponse(
            advice="Your wardrobe is empty. Add photos of your clothes in Wardrobe first.",
            items=[],
        )
    named = named_garment(message)
    if named and named[0] == "suit" and _asks_about_me(message) and _suit_is_a_verb(message):
        named = None
    palette, asked, occasion = get_user_palette(user.uid), colour_words(message), _occasion(message)
    rows: list[tuple[float, dict[str, Any], str, str]] = []
    for piece in pieces:
        kind = named_garment(piece["title"])
        if kind is None or (named and kind[1] not in _family(named[1])):
            continue
        score, reasons = 0.0, []
        colours = colour_words(piece["title"])
        if set(asked) & set(colours):
            score += 4
            reasons.append(f"it is {next(c for c in asked if c in colours)}")
        if palette.source != "default" and any(
            colour_distance(colour_hex(colour), best.hex) < 24
            for colour in colours
            for best in palette.best_colours
        ):
            score += 2
            reasons.append("the colour suits you")
        if occasion in ("wedding", "party", "office", "eid") and kind[1] in _SMART:
            if kind[1] in _FESTIVE:
                score += -1 if occasion == "office" else 2
                reasons.append("it is made for occasions")
            else:
                score += 1
                reasons.append("it is smart enough")
        elif occasion == "casual" and kind[1] not in _SMART:
            score += 1
            reasons.append("it is relaxed")
        rows.append((score, piece, kind[1], ", ".join(reasons)))
    if not rows:
        advice = (
            f"There is no {named[0]} in your wardrobe."
            if named
            else "I go by the names of your clothes. Name them in Wardrobe, such as 'Navy kurta', "
            "then ask me again."
        )
        return StylistResponse(advice=advice, items=[])

    rows.sort(key=lambda row: -row[0])
    if named:
        chosen = rows[:3]
    else:
        # One outfit: a whole look, or a top with something to wear below it.
        chosen = [rows[0]]
        if rows[0][2] not in _WHOLE:
            below = rows[0][2] in _BOTTOMS
            other = next(
                (r for r in rows[1:] if r[2] not in _WHOLE and (r[2] in _BOTTOMS) != below), None
            )
            chosen += [other] if other else []
    first = chosen[0][1]["title"]
    advice = f"From your wardrobe, I would wear the {first[:1].lower()}{first[1:]}"
    if not named and len(chosen) > 1:
        second = chosen[1][1]["title"]
        advice += f" with the {second[:1].lower()}{second[1:]}"
    advice += "."
    if asked and not any(set(asked) & set(colour_words(row[1]["title"])) for row in chosen):
        advice = f"Nothing you own is named as {asked[0]}. {advice}"
    can_wear = current_avatar(user.uid) is not None
    if not can_wear:
        advice += " Make your avatar first and I will show it on you."
    return StylistResponse(
        advice=advice,
        items=[],
        used_palette=palette.source != "default",
        wardrobe=[
            WardrobePick(
                id=piece["id"], title=piece["title"], image_url=piece["url"],
                reason=(reason or "goes with the rest").capitalize(),
            )
            for _, piece, _, reason in chosen
        ],
        show_on_me=can_wear,
    )


def answer(request: Request, user: CurrentUser, payload: StylistRequest) -> StylistResponse:
    """Their words decide where to look; otherwise the choice made on the page does."""
    lowered = payload.message.lower()
    if payload.source == "wardrobe" or _WARDROBE_WORDS.search(lowered):
        return from_wardrobe(request, user, payload.message)
    wants_shop = payload.source == "shop" and not is_design_request(payload.message)
    if wants_shop or _SHOP_WORDS.search(lowered) or parse_budget_minor(payload.message):
        return recommend_products(request, user.uid, payload)
    return imagine(user.uid, payload.message)


def _names(swatches: list[PaletteSwatch]) -> str:
    names = [swatch.name.lower() for swatch in swatches]
    return names[0] if len(names) == 1 else f"{', '.join(names[:-1])} and {names[-1]}"


def _colour_advice(palette: PaletteResponse, profile: dict[str, Any]) -> str:
    where = {
        "photo": "From your photo",
        "manual": "From the colours you set",
    }.get(palette.source, "")
    tone = "" if palette.undertone == "uncertain" else f" with a {palette.undertone} undertone"
    return (
        f"{where}, your colouring is {palette.season}{tone}. "
        f"Wear {_names(palette.best_colours[:4])} near your face, "
        f"with {_names(palette.neutrals[:2])} as neutrals. "
        f"I would go easy on {_names(palette.avoid_colours[:2])}."
        f"{_shape_tip(profile)}"
    )


def recommend_products(
    request: Request, uid: str, payload: StylistRequest, limit: int = 4
) -> StylistResponse:
    named = named_garment(payload.message)
    budget = payload.max_price_minor or parse_budget_minor(payload.message)
    profile = _profile(uid)
    if budget is None:
        saved = profile.get("default_budget_minor")
        budget = int(saved) if saved else None

    palette = get_user_palette(uid)
    about_me = _asks_about_me(payload.message)
    if about_me and palette.source == "default":
        return StylistResponse(advice=NEEDS_FACE, items=[])

    available = [p for p in list_active_products() if int(p.get("stock", 0)) > 0]
    affordable = [
        p for p in available if budget is None or int(p.get("price_minor", 0)) <= budget
    ]
    if not affordable:
        cheapest = min((int(p["price_minor"]) for p in available), default=0)
        advice = "Nothing in the shop fits that budget right now."
        if cheapest:
            advice += f" The lowest price is PKR {cheapest // 100:,}."
        return StylistResponse(advice=advice, items=[], budget_minor=budget)

    tokens = _tokens(payload.message)
    if about_me:
        # "Suit" in "what suits me" is not a garment.
        if named and named[0] == "suit" and _suit_is_a_verb(payload.message):
            named = None
        tokens = [t for t in tokens if t not in _ABOUT_ME_WORDS]
    if named:
        family = _family(named[1])
        affordable_same = [
            p
            for p in affordable
            if template_for(str(p.get("name", "")), str(p.get("category", ""))) in family
        ]
        if not affordable_same:
            sold = any(
                template_for(str(p.get("name", "")), str(p.get("category", ""))) in family
                for p in available
            )
            if sold:
                return StylistResponse(
                    advice=f"The shop has nothing like a {named[0]} within that budget right now.",
                    items=[],
                    budget_minor=budget,
                )
            phrase = _garment_phrase(payload.message, named[0])
            return StylistResponse(
                advice=f"The shop has no {named[0]} right now, so I drew the idea for you instead. "
                "You can save it to your designs or send it to a tailor.",
                items=[],
                design=_drawing(phrase, uid, allow_live=False),
                idea=phrase,
            )
        affordable = affordable_same
    styles = my_styles(profile)
    ranked: list[tuple[float, bool, dict[str, Any], list[str]]] = []
    for product in affordable:
        score, matched = _score(product, tokens)
        suits = colour_match(product, palette) is not None
        if about_me and not suits:
            continue
        ranked.append((score, suits, product, matched))

    found = any(score > 0 for score, *_ in ranked)
    if about_me and not ranked:
        return StylistResponse(
            advice=_colour_advice(palette, profile) + " Nothing in the shop matches that today.",
            items=[],
            budget_minor=budget,
            used_palette=True,
            colours=palette.best_colours,
        )
    if tokens and not found and not named and not about_me:
        return StylistResponse(
            advice=(
                "I could not find a match for that in the shop. Try a garment, colour or "
                "occasion, for example 'olive kurta' or 'formal dress under 15,000'."
            ),
            items=[],
            budget_minor=budget,
        )
    if found:
        ranked = [row for row in ranked if row[0] > 0]
    ranked.sort(
        key=lambda row: (
            -row[0], style_match(row[2], styles) is None, not row[1],
            int(row[2]["price_minor"]), row[2]["id"],
        )
    )

    items = []
    for _, suits, product, matched in ranked[:limit]:
        reasons = []
        if matched:
            reasons.append("matches " + ", ".join(matched[:3]))
        if suits:
            reasons.append("in a colour that suits you")
        if style_match(product, styles):
            reasons.append("in your style")
        if budget is not None:
            reasons.append("within budget")
        view = catalog_view(request, product)
        items.append(
            StylistItem(
                id=str(product["id"]),
                name=str(product.get("name", "")),
                brand=str(product.get("brand", "")),
                category=str(product.get("category", "")),
                price_minor=int(product["price_minor"]),
                image_url=str(view.get("image_url") or ""),
                colours=[str(c.get("name", "")) for c in product.get("colours") or []],
                sizes=[str(size) for size in product.get("sizes") or []],
                reason=(", ".join(reasons) or "popular pick").capitalize(),
            )
        )

    first = items[0]
    advice = f"I would start with the {first.name} at PKR {first.price_minor // 100:,}."
    if len(items) > 1:
        advice += f" I also found {len(items) - 1} more that could work."
    asked = colour_words(payload.message)
    offered = {colour.lower() for item in items for colour in item.colours}
    if asked and not offered & set(asked):
        advice = f"Nothing here is exactly {asked[0]}, so these are the closest. {advice}"
    if about_me:
        advice = f"{_colour_advice(palette, profile)} {advice}"
    elif any("suits you" in item.reason for item in items):
        advice += " Some are in colours that suit you."
    advice += " Tap Try on to see any of them on your photo."
    return StylistResponse(
        advice=advice, items=items, budget_minor=budget, used_palette=has_personal_colours(palette),
        colours=palette.best_colours if about_me else [],
    )
