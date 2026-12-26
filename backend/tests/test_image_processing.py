from __future__ import annotations

from io import BytesIO

import pytest
from PIL import Image, PngImagePlugin

from app.image_processing import ImageValidationError, sanitize_image

LIMITS = {"max_bytes": 5 * 1024 * 1024, "max_dimension": 6000, "max_pixels": 36_000_000}


def _jpeg_with_private_metadata(width: int = 40, height: int = 30) -> bytes:
    exif = Image.Exif()
    exif[0x010F] = "MODANO-TEST-CAMERA"
    exif[0x013B] = "Murtaza Private"
    exif[0x010E] = "Secret caption"
    exif[0x9003] = "2026:12:23 10:00:00"
    exif[0x8825] = {
        1: "N",
        2: (31.0, 30.0, 0.0),
        3: "E",
        4: (74.0, 20.0, 0.0),
    }
    image = Image.new("RGB", (width, height), (156, 175, 136))
    buffer = BytesIO()
    image.save(buffer, format="JPEG", exif=exif, quality=95)
    return buffer.getvalue()


def test_jpeg_exif_and_gps_are_stripped() -> None:
    original = _jpeg_with_private_metadata()
    with Image.open(BytesIO(original)) as input_image:
        input_exif = input_image.getexif()
        assert input_exif.get(0x013B) == "Murtaza Private"
        assert dict(input_exif.get_ifd(0x8825))

    sanitized = sanitize_image(original, **LIMITS)

    assert sanitized.format == "JPEG"
    assert sanitized.content_type == "image/jpeg"
    assert sanitized.extension == ".jpg"
    assert (sanitized.width, sanitized.height) == (40, 30)
    assert b"Murtaza Private" not in sanitized.data
    assert b"MODANO-TEST-CAMERA" not in sanitized.data
    with Image.open(BytesIO(sanitized.data)) as output_image:
        output_image.load()
        output_exif = output_image.getexif()
        assert dict(output_exif) == {}
        assert dict(output_exif.get_ifd(0x8825)) == {}
        assert output_image.info.get("exif") in (None, b"")


def test_png_text_and_exif_chunks_are_stripped() -> None:
    image = Image.new("RGBA", (12, 8), (10, 20, 30, 128))
    info = PngImagePlugin.PngInfo()
    info.add_text("Author", "Murtaza Private")
    info.add_text("Location", "31.5204,74.3587")
    exif = Image.Exif()
    exif[0x013B] = "Murtaza Private"
    buffer = BytesIO()
    image.save(buffer, format="PNG", pnginfo=info, exif=exif)
    original = buffer.getvalue()
    assert b"Murtaza Private" in original

    sanitized = sanitize_image(original, **LIMITS)

    assert sanitized.format == "PNG"
    assert sanitized.content_type == "image/png"
    assert sanitized.extension == ".png"
    assert b"Murtaza Private" not in sanitized.data
    assert b"31.5204" not in sanitized.data
    with Image.open(BytesIO(sanitized.data)) as output_image:
        output_image.load()
        assert output_image.mode == "RGBA"
        assert output_image.getpixel((0, 0)) == (10, 20, 30, 128)
        assert dict(output_image.getexif()) == {}
        assert "Author" not in output_image.info


def test_jpeg_orientation_is_applied_and_removed() -> None:
    exif = Image.Exif()
    exif[0x0112] = 6  # rotate 90 degrees clockwise for display
    image = Image.new("RGB", (40, 20), (120, 90, 60))
    buffer = BytesIO()
    image.save(buffer, format="JPEG", exif=exif)

    sanitized = sanitize_image(buffer.getvalue(), **LIMITS)

    assert (sanitized.width, sanitized.height) == (20, 40)
    with Image.open(BytesIO(sanitized.data)) as output_image:
        assert output_image.size == (20, 40)
        assert 0x0112 not in output_image.getexif()


def test_png_palette_transparency_is_preserved() -> None:
    image = Image.new("P", (6, 6), 0)
    palette = [0, 0, 0] * 256
    palette[0:3] = [255, 0, 0]
    image.putpalette(palette)
    buffer = BytesIO()
    image.save(buffer, format="PNG", transparency=0)

    sanitized = sanitize_image(buffer.getvalue(), **LIMITS)

    with Image.open(BytesIO(sanitized.data)) as output_image:
        output_image.load()
        assert output_image.mode in ("RGBA", "P")
        rgba = output_image.convert("RGBA")
        assert rgba.getpixel((0, 0)) == (255, 0, 0, 0)


@pytest.mark.parametrize(
    "payload",
    [
        b"",
        b"not an image at all",
        b"<svg xmlns='http://www.w3.org/2000/svg'></svg>",
        b"%PDF-1.7 fake pdf",
        b"\x89PNG\r\n\x1a\n" + b"0" * 32,
    ],
)
def test_non_images_are_rejected(payload: bytes) -> None:
    with pytest.raises(ImageValidationError) as exc_info:
        sanitize_image(payload, **LIMITS)
    assert exc_info.value.code == "invalid_image"


def test_gif_is_rejected_even_though_pillow_can_decode_it() -> None:
    image = Image.new("RGB", (8, 8), "blue")
    buffer = BytesIO()
    image.save(buffer, format="GIF")

    with pytest.raises(ImageValidationError) as exc_info:
        sanitize_image(buffer.getvalue(), **LIMITS)
    assert exc_info.value.code == "invalid_image"


def test_webp_is_rejected() -> None:
    image = Image.new("RGB", (8, 8), "blue")
    buffer = BytesIO()
    image.save(buffer, format="WEBP")

    with pytest.raises(ImageValidationError) as exc_info:
        sanitize_image(buffer.getvalue(), **LIMITS)
    assert exc_info.value.code == "invalid_image"


def test_oversized_payload_is_rejected() -> None:
    original = _jpeg_with_private_metadata()

    with pytest.raises(ImageValidationError) as exc_info:
        sanitize_image(
            original,
            max_bytes=len(original) - 1,
            max_dimension=6000,
            max_pixels=36_000_000,
        )
    assert exc_info.value.code == "file_too_large"


def test_excessive_dimensions_are_rejected() -> None:
    image = Image.new("RGB", (200, 10), "red")
    buffer = BytesIO()
    image.save(buffer, format="PNG")

    with pytest.raises(ImageValidationError) as exc_info:
        sanitize_image(
            buffer.getvalue(),
            max_bytes=1024 * 1024,
            max_dimension=100,
            max_pixels=1_000_000,
        )
    assert exc_info.value.code == "image_dimensions_too_large"


def test_excessive_pixel_count_is_rejected() -> None:
    image = Image.new("RGB", (100, 50), "red")
    buffer = BytesIO()
    image.save(buffer, format="PNG")

    with pytest.raises(ImageValidationError) as exc_info:
        sanitize_image(
            buffer.getvalue(),
            max_bytes=1024 * 1024,
            max_dimension=6000,
            max_pixels=1000,
        )
    assert exc_info.value.code == "image_dimensions_too_large"


def test_truncated_jpeg_is_rejected() -> None:
    original = _jpeg_with_private_metadata()
    truncated = original[: len(original) // 2]

    with pytest.raises(ImageValidationError) as exc_info:
        sanitize_image(truncated, **LIMITS)
    assert exc_info.value.code == "invalid_image"
