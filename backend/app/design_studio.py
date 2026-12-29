"""Design studio: turn a short description into a design spec and a flat sketch.

This runs offline. It recognises garments, colours, fabrics and fits by name and
draws the matching template, so the result is a sketch and not an AI picture.
"""

from __future__ import annotations

import base64
import re

from pydantic import BaseModel, ConfigDict, Field

from app.garment_art import render_garment, template_for
from app.sample_catalog import COLOURS

_EXTRA_COLOURS = {
    "white": "#F7F5F0",
    "red": "#B3262E",
    "maroon": "#6D1A36",
    "burgundy": "#6D1A36",
    "pink": "#E3A0AE",
    "blue": "#2F5D8C",
    "teal": "#1F6F78",
    "emerald": "#1B6B4A",
    "green": "#3F7A4F",
    "yellow": "#E8C547",
    "gold": "#C9A227",
    "orange": "#D9772B",
    "brown": "#6B4A33",
    "beige": "#D8C3A5",
    "grey": "#8A8A86",
    "gray": "#8A8A86",
    "lilac": "#B8A2C8",
    "purple": "#6B3F8E",
    "peach": "#F0B99A",
    "mint": "#A8D5BA",
}
_FABRICS = (
    "linen", "cotton", "silk", "chiffon", "velvet", "satin", "crepe", "khadi", "lawn",
    "organza", "wool", "denim", "karandi", "jamawar", "cashmere", "net",
)
_FITS = ("relaxed", "slim", "tailored", "oversized", "flowy", "cropped", "straight", "a-line")
_CATEGORY = {
    "dress": "Dresses", "slipdress": "Dresses", "shirt": "Tops", "tee": "Tops",
    "camisole": "Tops", "kurta": "Kurta & Shalwar", "vest": "Outerwear", "coat": "Outerwear",
    "blazer": "Suiting", "jacket": "Outerwear", "hoodie": "Knitwear", "knit": "Knitwear",
    "cardigan": "Knitwear", "trousers": "Bottoms", "skirt": "Bottoms", "shorts": "Bottoms",
    "coord": "Co-ords", "tote": "Accessories", "scarf": "Accessories",
}


class DesignGenerateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    prompt: str = Field(min_length=3, max_length=400)


class DesignColour(BaseModel):
    name: str
    hex: str


class DesignSketchResponse(BaseModel):
    title: str
    category: str
    colours: list[DesignColour]
    fabric: str
    fit: str
    notes: str
    image_data_url: str
    is_sample: bool = True


def sketch_design(prompt: str) -> DesignSketchResponse:
    text = " ".join(prompt.split())
    words = re.findall(r"[a-z-]+", text.lower())
    palette = {**COLOURS, **_EXTRA_COLOURS}
    colours = list(dict.fromkeys(word for word in words if word in palette))[:4] or ["sage"]
    template = template_for(text, "Dresses" if "wear" in words else "Tops")
    fabric = next((word for word in words if word in _FABRICS), "")
    fit = next((word for word in words if word in _FITS), "")
    picture = render_garment(template, palette[colours[0]])
    return DesignSketchResponse(
        title=text[:1].upper() + text[1:80],
        category=_CATEGORY.get(template, "Tops"),
        colours=[DesignColour(name=name.capitalize(), hex=palette[name]) for name in colours],
        fabric=fabric.capitalize(),
        fit=fit.capitalize(),
        notes=text,
        image_data_url="data:image/jpeg;base64," + base64.b64encode(picture).decode("ascii"),
    )
