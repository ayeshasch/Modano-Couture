"""What kind of piece something is, so that several can be worn together in the right order."""

from __future__ import annotations

import re
from typing import Literal

Worn = Literal["top", "layer", "bottom", "full", "extra", "unknown"]

# (words, how it is worn, how far out it sits). The first match wins.
_KINDS: tuple[tuple[str, Worn, int], ...] = (
    (r"belt|bag|tote|scarf|shawl|dupatta|stole|hijab|hat|cap|shoes?|heels?|sandals?|sneakers?"
     r"|boots?|khussa|necklace|earrings?|watch|tie", "extra", 9),
    (r"shalwar kameez|salwar kameez|shalwar suit|sarees?|saris?|lehenga|lehnga|ghagra|sherwani"
     r"|achkan|abaya|kameez|gown|(shirt |slip |wrap |maxi |sun)?dress|maxi|jumpsuit|co-?ords?"
     r"|(satin|skirt|trouser) suit|suit", "full", 0),
    (r"trousers?|pants?|jeans?|denims|chinos?|leggings?|joggers?|shorts?|skirts?|palazzos?"
     r"|culottes|shalwar|salwar|pyjamas?", "bottom", 1),
    (r"overcoat|peacoat|(trench )?coat|parka|puffer", "layer", 7),
    (r"blazer|tuxedo|jacket|bomber|overshirt|shacket", "layer", 6),
    (r"cardigan|waistcoat|gilet|vest|shrug|kimono", "layer", 5),
    (r"hoodie|sweatshirt|sweater|jumper|pullover", "top", 4),
    (r"turtleneck|roll[ -]?neck|camisole|corset|tank|t-?shirts?|tees?", "top", 2),
    (r"shirts?|blouses?|polos?|kurtas?|kurtis?|tunics?|tops?|button[ -]downs?|knit", "top", 3),
)  # fmt: skip
_CATEGORIES: dict[str, tuple[Worn, int]] = {
    "Bottoms": ("bottom", 1),
    "Dresses": ("full", 0),
    "Co-ords": ("full", 0),
    "Formal": ("full", 0),
    "Outerwear": ("layer", 6),
    "Accessories": ("extra", 9),
    "Tops": ("top", 3),
    "Knitwear": ("top", 4),
}
_SURE = {"Bottoms", "Dresses", "Co-ords", "Accessories"}


def how_worn(title: str, category: str = "") -> tuple[Worn, int]:
    """("top", 3) for a shirt. Larger numbers go over smaller ones."""
    if category in _SURE:
        return _CATEGORIES[category]
    lowered = title.lower()
    # The last word says what it is: a "shirt dress" is a dress, a "denim jacket" a jacket.
    found = [
        (match.end(), -order, worn, place)
        for order, (words, worn, place) in enumerate(_KINDS)
        for match in re.finditer(rf"\b(?:{words})\b", lowered)
    ]
    if found:
        _, _, worn, place = max(found)
        return worn, place
    return _CATEGORIES.get(category, ("unknown", 8))


def worn_fields(title: str, category: str = "") -> dict[str, str | int]:
    worn, place = how_worn(title, category)
    return {"worn": worn, "place": place}


def outfit_words(pieces: list[tuple[str, Worn]]) -> str:
    """Tell the picture maker what each picture shows and how the pieces go together."""
    layered = sum(worn in ("top", "layer") for _, worn in pieces) > 1
    under = ""
    says = {
        "bottom": "trousers, skirt or shorts, worn on the lower body",
        "full": "the main outfit, worn on the whole body",
        "extra": "an accessory, worn the usual way",
        "unknown": "look at the picture to see what it is and wear it the usual way",
    }
    lines = []
    for number, (title, worn) in enumerate(pieces, start=2):
        if worn in says:
            text = says[worn]
        else:
            text = "worn on the upper body"
            if layered:
                text = f"worn over {under}" if under else "the inner layer, worn against the body"
            under = f"image {number}"
        lines.append(f"Image {number} is {title!r}: {text}.")
    layers = (
        "The upper pieces are layered in that order. Wear the outer one open or let the collar, "
        "neckline, cuffs or hem of the inner one show, so that every layer can be seen. "
        if layered
        else ""
    )
    return " ".join(lines) + " " + layers


