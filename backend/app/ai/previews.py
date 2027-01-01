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


def _tile(data: bytes, size: tuple[int, int]) -> Image.Image:
    """Fill a tile with the piece. One that would lose much of itself is shown whole instead."""
    piece = _open(data)
    shape = (piece.width / piece.height) / (size[0] / size[1])
    if 0.6 <= shape <= 1.6:
        return ImageOps.fit(piece, size)
    return ImageOps.pad(piece, size, color=piece.getpixel((2, 2)))  # type: ignore[arg-type]


def sample_picture(person: bytes, groups: Sequence[Sequence[bytes]] = ()) -> bytes:
    """The member's whole picture, never cropped, with the chosen pieces filling the side.

    Pieces in one group are worn over each other, inner one first, and say so."""
    tiles: list[tuple[bytes, str]] = []
    for group in groups:
        for place, data in enumerate(group):
            last = place == len(group) - 1
            words = "" if len(group) < 2 else "On top" if last else "In between"
            tiles.append((data, "Underneath" if words and not place else words))
    height, gap = 1200, 8
    photo = _open(person)
    photo = photo.resize((max(1, round(photo.width * height / photo.height)), height))
    if photo.width > 1800:
        photo = photo.resize((1800, max(1, round(height * 1800 / photo.width))))
    height = photo.height
    cell = height // max(1, len(tiles))
    side = min(cell, height * 3 // 4)
    picture = Image.new("RGB", (photo.width + (side + gap if tiles else 0), height), _CREAM)
    picture.paste(photo, (0, 0))
    draw = ImageDraw.Draw(picture)
    left = photo.width + gap
    for row, (data, words) in enumerate(tiles):
        top = row * cell + (gap if row else 0)
        bottom = height if row == len(tiles) - 1 else (row + 1) * cell
        picture.paste(_tile(data, (side, bottom - top)), (left, top))
        if words:
            draw.rounded_rectangle((left + 16, bottom - 62, left + 196, bottom - 16), 23, _CREAM)
            draw.text((left + 106, bottom - 39), words, fill=_INK, font=_font(25), anchor="mm")
    draw.rounded_rectangle((24, height - 76, 304, height - 24), radius=26, fill=_CREAM)
    draw.text((164, height - 50), "Sample, not AI", fill=_INK, font=_font(28), anchor="mm")
    output = BytesIO()
    picture.save(output, format="JPEG", quality=90)
    return output.getvalue()
