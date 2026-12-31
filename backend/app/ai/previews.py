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
    """The member's own picture, with the chosen piece in a corner and a small sample label."""
    width, height = 900, 1200
    picture = ImageOps.fit(_open(person), (width, height), centering=(0.5, 0.15))
    draw = ImageDraw.Draw(picture)
    draw.rounded_rectangle((32, height - 84, 312, height - 32), radius=26, fill=_CREAM)
    draw.text((172, height - 58), "Sample, not AI", fill=_INK, font=_font(28), anchor="mm")
    if garment:
        left, top, right, bottom = width - 332, height - 432, width - 32, height - 32
        draw.rounded_rectangle((left, top, right, bottom), radius=28, fill=_CREAM)
        piece = ImageOps.contain(_open(garment), (right - left - 36, bottom - top - 36))
        picture.paste(
            piece,
            ((left + right - piece.width) // 2, (top + bottom - piece.height) // 2),
        )
    output = BytesIO()
    picture.save(output, format="JPEG", quality=90)
    return output.getvalue()
