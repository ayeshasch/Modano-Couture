"""Offline sample pictures shown when live AI images are switched off.

These are never presented as AI results: every picture carries a small printed label
and the API marks the record with ``is_sample``.
"""

from __future__ import annotations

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


def sample_picture(person: bytes, garment: bytes | None = None) -> bytes:
    """The member's whole picture, never cropped, with the chosen piece on a panel beside it."""
    height, panel = 1200, 420
    photo = _open(person)
    photo = photo.resize((max(1, round(photo.width * height / photo.height)), height))
    if photo.width > 1800:
        photo = photo.resize((1800, max(1, round(height * 1800 / photo.width))))
    height = photo.height
    picture = Image.new("RGB", (photo.width + (panel if garment else 0), height), _CREAM)
    picture.paste(photo, (0, 0))
    draw = ImageDraw.Draw(picture)
    if garment:
        piece = ImageOps.contain(_open(garment), (panel - 48, height - 48))
        picture.paste(
            piece, (photo.width + (panel - piece.width) // 2, (height - piece.height) // 2)
        )
    draw.rounded_rectangle((24, height - 76, 304, height - 24), radius=26, fill=_CREAM)
    draw.text((164, height - 50), "Sample, not AI", fill=_INK, font=_font(28), anchor="mm")
    output = BytesIO()
    picture.save(output, format="JPEG", quality=90)
    return output.getvalue()
