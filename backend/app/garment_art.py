"""Tint the grey garment templates to make sample product, merch and design pictures."""

from __future__ import annotations

import re
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageChops

ASSETS = Path(__file__).resolve().parent / "assets"
BACKGROUND = "#F3EFE8"

# First matching word wins, so more specific garments come first.
_WORDS: tuple[tuple[str, str], ...] = (
    ("shalwar kameez", "kameez"),
    ("salwar kameez", "kameez"),
    ("shalwar suit", "kameez"),
    ("saree", "saree"),
    ("sari", "saree"),
    ("lehenga", "lehenga"),
    ("lehnga", "lehenga"),
    ("ghagra", "lehenga"),
    ("sherwani", "sherwani"),
    ("achkan", "sherwani"),
    ("abaya", "abaya"),
    ("kameez", "kameez"),
    ("co-ord", "coord"),
    ("skirt suit", "coord"),
    ("shorts set", "coord"),
    ("lounge set", "coord"),
    ("shirt dress", "dress"),
    ("slip dress", "slipdress"),
    ("sundress", "slipdress"),
    ("maxi", "slipdress"),
    ("tunic", "kurta"),
    ("kurta", "kurta"),
    ("shalwar", "kurta"),
    ("dress", "dress"),
    ("gown", "slipdress"),
    ("camisole", "camisole"),
    ("corset", "camisole"),
    ("waistcoat", "vest"),
    ("gilet", "vest"),
    ("vest", "vest"),
    ("cardigan", "cardigan"),
    ("sweatshirt", "knit"),
    ("sweater", "knit"),
    ("jumper", "knit"),
    ("pullover", "knit"),
    ("turtleneck", "knit"),
    ("roll neck", "knit"),
    ("hoodie", "hoodie"),
    ("overcoat", "coat"),
    ("peacoat", "coat"),
    ("coat", "coat"),
    ("blazer", "blazer"),
    ("tuxedo", "blazer"),
    ("suit", "blazer"),
    ("bomber", "jacket"),
    ("jacket", "jacket"),
    ("overshirt", "shirt"),
    ("shirt", "shirt"),
    ("blouse", "shirt"),
    ("t-shirt", "tee"),
    ("tee", "tee"),
    ("skirt", "skirt"),
    ("shorts", "shorts"),
    ("trouser", "trousers"),
    ("pants", "trousers"),
    ("jeans", "trousers"),
    ("palazzo", "trousers"),
    ("tote", "tote"),
    ("scarf", "scarf"),
    ("dupatta", "scarf"),
)
_CATEGORY_DEFAULT = {
    "Dresses": "dress",
    "Tops": "shirt",
    "Outerwear": "jacket",
    "Bottoms": "trousers",
    "Knitwear": "knit",
    "Co-ords": "coord",
}
_PRINT_BOX = {
    "tee": (225, 300, 270),
    "hoodie": (245, 330, 230),
    "knit": (235, 320, 250),
    "kurta": (250, 440, 220),
    "tote": (205, 415, 310),
}


def named_garment(text: str) -> tuple[str, str] | None:
    """The garment a sentence names, as (word, template). Whole words only, plurals allowed."""
    lowered = text.lower()
    for word, template in _WORDS:
        if re.search(rf"\b{re.escape(word)}(?:s|es)?\b", lowered):
            return word, template
    return None


def template_for(name: str, category: str) -> str:
    named = named_garment(name)
    return named[1] if named else _CATEGORY_DEFAULT.get(category, "shirt")


def render_garment(
    template: str, colour_hex: str, print_name: str | None = None, accent_hex: str | None = None
) -> bytes:
    base = Image.open(ASSETS / "garments" / f"{template}.png").convert("RGBA")
    shade = base.convert("RGB")
    tinted = ImageChops.multiply(shade, Image.new("RGB", base.size, colour_hex))
    # Lift dark colours a little so folds stay visible.
    tinted = Image.blend(tinted, shade, 0.07)

    accent = ASSETS / "garments" / f"{template}_accent.png"
    if accent_hex and accent.is_file():
        border = ImageChops.multiply(shade, Image.new("RGB", base.size, accent_hex))
        tinted.paste(border, mask=Image.open(accent).convert("L"))

    if print_name:
        art = Image.open(ASSETS / "prints" / f"{print_name}.png").convert("RGBA")
        layer = Image.new("RGBA", base.size)
        if template == "scarf":
            for top in range(150, 750, 210):
                for left in range(150, 570, 210):
                    layer.paste(art.resize((210, 210)), (left, top))
            layer = Image.composite(
                layer, Image.new("RGBA", base.size), _rect_mask(base.size, (150, 150, 570, 750))
            )
        else:
            left, top, size = _PRINT_BOX[template]
            layer.paste(art.resize((size, size)), (left, top))
        shaded = ImageChops.multiply(layer.convert("RGB"), shade)
        tinted.paste(shaded, mask=layer.getchannel("A"))

    canvas = Image.new("RGB", base.size, BACKGROUND)
    canvas.paste(tinted, mask=base.getchannel("A"))
    output = BytesIO()
    canvas.save(output, format="JPEG", quality=88)
    return output.getvalue()


def _rect_mask(size: tuple[int, int], box: tuple[int, int, int, int]) -> Image.Image:
    mask = Image.new("L", size, 0)
    mask.paste(255, box)
    return mask
