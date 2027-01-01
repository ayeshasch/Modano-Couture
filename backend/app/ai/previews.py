"""Offline sample pictures shown when live AI images are switched off.

These are never presented as AI results: every picture carries a small printed label
and the API marks the record with ``is_sample``.
"""

from __future__ import annotations

from collections.abc import Sequence
from io import BytesIO

from PIL import Image, ImageDraw, ImageFont, ImageOps

_CREAM = "#FAF8F4"
_INK = "#3D4A35"


def _font(size: int) -> ImageFont.ImageFont | ImageFont.FreeTypeFont:
    return ImageFont.load_default(size)


def _open(data: bytes) -> Image.Image:
    image = ImageOps.exif_transpose(Image.open(BytesIO(data)))
    if image.mode in ("RGBA", "LA", "P"):
        rgba = image.convert("RGBA")
        flat = Image.new("RGB", rgba.size, "white")
        flat.paste(rgba, mask=rgba.getchannel("A"))
        return flat
    return image.convert("RGB")


def sample_picture(person: bytes, groups: Sequence[Sequence[bytes]] = ()) -> bytes:
    """The member's whole picture, never cropped, with the chosen pieces on a panel beside it.

    Pieces in one group are worn over each other, so they overlap, inner one first."""
    groups = [group for group in groups if group]
    height, panel = 1200, 420
    photo = _open(person)
    photo = photo.resize((max(1, round(photo.width * height / photo.height)), height))
    if photo.width > 1800:
        photo = photo.resize((1800, max(1, round(height * 1800 / photo.width))))
    height = photo.height
    picture = Image.new("RGB", (photo.width + (panel if groups else 0), height), _CREAM)
    picture.paste(photo, (0, 0))
    draw = ImageDraw.Draw(picture)
    cell = height // max(1, len(groups))
    for row, group in enumerate(groups):
        step = 64 if len(group) > 1 else 0
        room = step * (len(group) - 1)
        pieces = [
            ImageOps.contain(_open(data), (panel - 48 - room, cell - 32 - room)) for data in group
        ]
        left = photo.width + (panel - max(p.width for p in pieces) - room) // 2
        top = row * cell + (cell - max(p.height for p in pieces) - room) // 2
        for place, piece in enumerate(pieces):
            at = (left + place * step, top + place * step)
            if place:
                edge = (at[0] - 6, at[1] - 6, at[0] + piece.width + 5, at[1] + piece.height + 5)
                draw.rectangle(edge, fill=_CREAM)
            picture.paste(piece, at)
    draw.rounded_rectangle((24, height - 76, 304, height - 24), radius=26, fill=_CREAM)
    draw.text((164, height - 50), "Sample, not AI", fill=_INK, font=_font(28), anchor="mm")
    output = BytesIO()
    picture.save(output, format="JPEG", quality=90)
    return output.getvalue()
