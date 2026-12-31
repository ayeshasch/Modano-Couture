"""Single Gemini API wrapper: mock by default, live only for allowed features.

``GEMINI_MOCK=true`` keeps everything offline. When it is false, only features
named in ``GEMINI_LIVE_FEATURES`` may call Google, and each call must first get
past ``spend_guard``. Everything else keeps returning labelled sample output.
"""

from __future__ import annotations

import hashlib
import logging
from dataclasses import dataclass
from typing import Any

from app.ai import spend_guard
from app.config import get_settings
from app.errors import AppError

logger = logging.getLogger("modano.ai")

LIVE_FEATURES = ("avatar", "tryon", "design")
MOCK_IMAGE_MODEL = "sample-preview-3"  # change this when the sample pictures change


@dataclass(frozen=True)
class ReferenceImage:
    data: bytes
    mime_type: str


@dataclass(frozen=True)
class GeneratedImage:
    data: bytes
    mime_type: str
    model: str
    text: str = ""


def is_live(feature: str) -> bool:
    settings = get_settings()
    return (
        not settings.gemini_mock
        and feature in LIVE_FEATURES
        and feature in settings.gemini_live_feature_list
    )


def image_model(feature: str) -> str:
    return get_settings().gemini_image_model if is_live(feature) else MOCK_IMAGE_MODEL


def _live_client() -> Any:
    settings = get_settings()
    if not settings.gemini_api_key.strip() or not settings.gemini_image_model.strip():
        raise AppError(
            503,
            "ai_not_configured",
            "AI images are not set up on this server yet.",
        )
    import ssl

    from google import genai
    from google.genai import types

    return genai.Client(
        api_key=settings.gemini_api_key.strip(),
        http_options=types.HttpOptions(
            api_version="v1beta",  # Google asks for this version for its newest picture models.
            timeout=settings.gemini_timeout_seconds * 1000,
            # One attempt per reservation: silent retries could be billed twice.
            retry_options=types.HttpRetryOptions(attempts=1),
            # The Windows certificate store is needed behind some antivirus proxies.
            client_args={"verify": ssl.create_default_context()},
        ),
    )


def generate_live_image(
    *,
    uid: str,
    feature: str,
    prompt: str,
    references: list[ReferenceImage],
    aspect_ratio: str = "3:4",
    with_text: bool = False,
) -> GeneratedImage:
    """Make one paid image call. Callers must handle mock mode themselves."""
    if not is_live(feature):
        raise AppError(503, "ai_not_live", "Live AI images are switched off for this feature.")

    import httpx2  # what Google's library sends requests with
    from google.genai import errors, types

    client = _live_client()
    model = get_settings().gemini_image_model.strip()
    price = spend_guard.price_for(model)
    contents: list[Any] = [
        types.Part.from_bytes(data=ref.data, mime_type=ref.mime_type) for ref in references
    ]
    contents.append(prompt)

    call_id = spend_guard.reserve(uid, feature)
    try:
        response = client.models.generate_content(
            model=model,
            contents=contents,
            config=types.GenerateContentConfig(
                response_modalities=["TEXT", "IMAGE"] if with_text else ["IMAGE"],
                image_config=types.ImageConfig(aspect_ratio=aspect_ratio, image_size="1K"),
            ),
        )
    except (errors.APIError, httpx2.ConnectError, httpx2.ConnectTimeout) as exc:
        # Google does not bill requests that fail with an error status, and a
        # failed connection never delivered the request.
        spend_guard.release(call_id)
        status = getattr(exc, "code", None)
        logger.warning("gemini_rejected code=%s feature=%s", status, feature)
        if status == 400 or status == 404:
            raise AppError(
                502, "ai_rejected", "The AI service did not accept this request."
            ) from exc
        if status in (401, 403):
            raise AppError(
                503, "ai_not_configured", "The AI service refused this server's access key."
            ) from exc
        if status == 429 and "free_tier" in str(exc) and "limit: 0" in str(exc):
            raise AppError(
                503,
                "ai_billing_required",
                "Live AI pictures need billing switched on for this project's Gemini key.",
            ) from exc
        if status == 429:
            raise AppError(
                429, "ai_busy", "The AI service is busy or out of quota. Please try again shortly."
            ) from exc
        raise AppError(
            503, "ai_unavailable", "The AI service cannot be reached right now. Please try again."
        ) from exc
    except Exception as exc:
        logger.warning("gemini_failed type=%s feature=%s", type(exc).__name__, feature)
        raise AppError(
            504, "ai_unavailable", "The AI service did not answer in time. Please try again."
        ) from exc

    spend_guard.settle(
        call_id, spend_guard.cost_from_usage(getattr(response, "usage_metadata", None), price)
    )
    text = " ".join(
        str(part.text)
        for part in response.parts or []
        if getattr(part, "text", None) and not getattr(part, "thought", False)
    )
    for part in response.parts or []:
        inline = part.inline_data
        if inline and inline.data and not getattr(part, "thought", False):
            return GeneratedImage(inline.data, inline.mime_type or "image/png", model, text)
    raise AppError(
        422,
        "ai_no_image",
        "The AI could not make this picture. Try a clearer photo or a simpler description.",
    )


def request_fingerprint(*parts: str) -> str:
    return hashlib.sha256("\x1f".join(parts).encode("utf-8")).hexdigest()
