"""Offline sample pictures shown when live AI images are switched off.

These are never presented as AI results: every picture carries a printed label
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


def sample_board(images: list[tuple[str, bytes]], heading: str) -> bytes:
    """Place the user's own pictures side by side under a clear sample label."""
    width, height = 900, 1200
    board = Image.new("RGB", (width, height), _CREAM)
    draw = ImageDraw.Draw(board)
    draw.rectangle((0, 0, width, 110), fill=_INK)
    draw.text((width / 2, 38), "SAMPLE PREVIEW", fill="white", font=_font(32), anchor="mm")
    draw.text((width / 2, 80), "Not an AI result", fill="#D8DFD1", font=_font(22), anchor="mm")
    draw.text((width / 2, 150), heading[:60], fill=_INK, font=_font(24), anchor="mm")

    gap = 30
    cell_width = (width - gap * (len(images) + 1)) // max(len(images), 1)
    for index, (label, data) in enumerate(images):
        picture = ImageOps.contain(_open(data), (cell_width, 900))
        left = gap + index * (cell_width + gap)
        x = left + (cell_width - picture.width) // 2
        y = 190 + (900 - picture.height) // 2
        board.paste(picture, (x, y))
        draw.text(
            (left + cell_width / 2, 1130), label, fill=_INK, font=_font(22), anchor="mm"
        )
    output = BytesIO()
    board.save(output, format="JPEG", quality=88)
    return output.getvalue()
