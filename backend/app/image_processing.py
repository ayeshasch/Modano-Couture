"""Decode, validate and re-encode uploaded images so metadata is removed."""

from __future__ import annotations

from dataclasses import dataclass
from io import BytesIO
from threading import Lock

from PIL import Image, ImageOps, UnidentifiedImageError

# A phone photo takes over 100 MB while it is open, so a small server reads one at a time.
_ONE_AT_A_TIME = Lock()

_ALLOWED_FORMATS: dict[str, tuple[str, str]] = {
    "JPEG": ("image/jpeg", ".jpg"),
    "PNG": ("image/png", ".png"),
}


class ImageValidationError(ValueError):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


@dataclass(frozen=True)
class SanitizedImage:
    data: bytes
    content_type: str
    extension: str
    width: int
    height: int
    format: str


def _invalid() -> ImageValidationError:
    return ImageValidationError("invalid_image", "Upload a valid JPEG or PNG image.")


def sanitize_image(
    data: bytes,
    *,
    max_bytes: int,
    max_dimension: int,
    max_pixels: int,
) -> SanitizedImage:
    """Return a freshly encoded image with all EXIF/text chunks stripped."""
    if not data:
        raise _invalid()
    if len(data) > max_bytes:
        raise ImageValidationError(
            "file_too_large", "Image exceeds the upload size limit."
        )

    try:
        with Image.open(BytesIO(data)) as probe:
            image_format = probe.format
            if image_format not in _ALLOWED_FORMATS:
                raise _invalid()
            width, height = probe.size
            if width < 1 or height < 1:
                raise _invalid()
            if (
                width > max_dimension
                or height > max_dimension
                or width * height > max_pixels
            ):
                raise ImageValidationError(
                    "image_dimensions_too_large",
                    "Image dimensions exceed the allowed limit.",
                )
            probe.verify()
    except ImageValidationError:
        raise
    except (
        UnidentifiedImageError,
        Image.DecompressionBombError,
        OSError,
        SyntaxError,
        ValueError,
    ):
        raise _invalid() from None

    content_type, extension = _ALLOWED_FORMATS[image_format]
    try:
        with _ONE_AT_A_TIME, Image.open(BytesIO(data)) as source:
            source.load()
            if getattr(source, "is_animated", False):
                raise _invalid()
            image = ImageOps.exif_transpose(source)
            if image_format == "JPEG":
                output = image.convert("RGB")
                buffer = BytesIO()
                output.save(buffer, format="JPEG", quality=90, optimize=True)
            else:
                if image.mode in ("RGB", "RGBA", "L", "LA"):
                    output = image
                elif image.mode == "P" and "transparency" in image.info:
                    output = image.convert("RGBA")
                else:
                    output = image.convert("RGB")
                buffer = BytesIO()
                output.save(buffer, format="PNG", optimize=True)
    except ImageValidationError:
        raise
    except (
        UnidentifiedImageError,
        Image.DecompressionBombError,
        OSError,
        SyntaxError,
        ValueError,
    ):
        raise _invalid() from None

    sanitized = buffer.getvalue()
    if len(sanitized) > max_bytes:
        raise ImageValidationError(
            "file_too_large", "Image exceeds the upload size limit after sanitisation."
        )
    return SanitizedImage(
        data=sanitized,
        content_type=content_type,
        extension=extension,
        width=output.width,
        height=output.height,
        format=image_format,
    )
