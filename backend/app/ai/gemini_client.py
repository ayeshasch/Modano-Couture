"""Single Gemini API wrapper with mock mode, live google-genai SDK, cache, and quotas."""

from __future__ import annotations

import base64
import hashlib
import json
import os
from datetime import UTC, datetime
from typing import Any

from app.config import get_settings
from app.errors import AppError

_DAILY_QUOTA_DEFAULT = int(os.getenv("GEMINI_DAILY_QUOTA", "50"))
_USER_CACHE: dict[str, Any] = {}
_USER_DAILY_COUNTS: dict[tuple[str, str], int] = {}


def is_mock_mode() -> bool:
    return get_settings().gemini_mock


def _get_api_key() -> str:
    return get_settings().gemini_api_key.strip()


def _today_key() -> str:
    return datetime.now(UTC).strftime("%Y-%m-%d")


def _check_and_increment_quota(uid: str) -> None:
    key = (uid, _today_key())
    count = _USER_DAILY_COUNTS.get(key, 0)
    if count >= _DAILY_QUOTA_DEFAULT:
        raise AppError(
            status_code=429,
            code="ai_quota_exceeded",
            message="Daily AI generation quota exceeded. Please try again tomorrow.",
        )
    _USER_DAILY_COUNTS[key] = count + 1


def _cache_key(uid: str, op: str, payload: dict[str, Any]) -> str:
    raw = json.dumps({"uid": uid, "op": op, "payload": payload}, sort_keys=True)
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def _get_live_client() -> Any:
    api_key = _get_api_key()
    if not api_key:
        raise AppError(
            status_code=503,
            code="missing_gemini_key",
            message="GEMINI_API_KEY is not set in backend/.env.",
        )
    import ssl

    from google import genai  # type: ignore[import-untyped]
    from google.genai import types  # type: ignore[import-untyped]

    ctx = ssl.create_default_context()
    return genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(client_args={"verify": ctx}),
    )


def generate_text(*, uid: str, prompt: str, prompt_version: str = "v1") -> dict[str, Any]:
    ck = _cache_key(uid, "text", {"prompt": prompt, "v": prompt_version})
    if ck in _USER_CACHE:
        return {**_USER_CACHE[ck], "cached": True}

    _check_and_increment_quota(uid)
    if is_mock_mode():
        result = {
            "text": f"[Mock {prompt_version}] Tailored styling note for: {prompt[:80]}",
            "model": "mock-gemini-text",
            "prompt_version": prompt_version,
            "cached": False,
        }
        _USER_CACHE[ck] = result
        return result

    model = get_settings().gemini_text_model or "gemini-3.5-flash-lite"
    client = _get_live_client()
    response = client.models.generate_content(model=model, contents=prompt)
    text = getattr(response, "text", "") or ""
    if not text:
        raise AppError(status_code=502, code="empty_ai_response", message="Gemini returned an empty response.")
    result = {
        "text": text,
        "model": model,
        "prompt_version": prompt_version,
        "cached": False,
    }
    _USER_CACHE[ck] = result
    return result


def generate_json(*, uid: str, prompt: str, prompt_version: str = "v1") -> dict[str, Any]:
    ck = _cache_key(uid, "json", {"prompt": prompt, "v": prompt_version})
    if ck in _USER_CACHE:
        return {**_USER_CACHE[ck], "cached": True}

    _check_and_increment_quota(uid)
    if is_mock_mode():
        result = {
            "data": {
                "category": "Tops",
                "colours": ["#6B705C", "#FFE8D6"],
                "fabric": "Linen",
                "fit": "Relaxed",
                "details": prompt[:120],
            },
            "model": "mock-gemini-json",
            "prompt_version": prompt_version,
            "cached": False,
        }
        _USER_CACHE[ck] = result
        return result

    model = get_settings().gemini_text_model or "gemini-3.5-flash-lite"
    client = _get_live_client()
    response = client.models.generate_content(
        model=model,
        contents=prompt,
        config={"response_mime_type": "application/json"},
    )
    raw = getattr(response, "text", "") or "{}"
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise AppError(status_code=502, code="invalid_ai_json", message="Gemini returned invalid JSON.") from exc
    result = {
        "data": parsed,
        "model": model,
        "prompt_version": prompt_version,
        "cached": False,
    }
    _USER_CACHE[ck] = result
    return result


def embed_texts(*, texts: list[str]) -> list[list[float]]:
    if is_mock_mode():
        vectors: list[list[float]] = []
        for t in texts:
            h = hashlib.sha256(t.lower().encode("utf-8")).digest()
            vec = [((b / 255.0) * 2.0 - 1.0) for b in h[:16]]
            vectors.append(vec)
        return vectors

    model = get_settings().gemini_embedding_model or "gemini-embedding-001"
    client = _get_live_client()
    vectors = []
    for t in texts:
        res = client.models.embed_content(model=model, contents=t)
        emb = res.embeddings[0].values
        vectors.append(list(emb))
    return vectors


def generate_image(
    *,
    uid: str,
    prompt: str,
    prompt_version: str = "v1",
) -> dict[str, Any]:
    _check_and_increment_quota(uid)
    if is_mock_mode():
        return {
            "image_base64": None,
            "mime_type": "image/png",
            "model": "mock-gemini-image",
            "prompt_version": prompt_version,
            "note": "Mock mode active; set GEMINI_MOCK=false and GEMINI_API_KEY for live images.",
        }

    model = get_settings().gemini_image_model or "gemini-3.1-flash-image"
    client = _get_live_client()
    response = client.models.generate_content(model=model, contents=prompt)
    for part in getattr(response, "parts", []) or []:
        inline = getattr(part, "inline_data", None)
        if inline and getattr(inline, "data", None):
            b64 = base64.b64encode(inline.data).decode("ascii")
            return {
                "image_base64": b64,
                "mime_type": getattr(inline, "mime_type", "image/png"),
                "model": model,
                "prompt_version": prompt_version,
            }
    raise AppError(
        status_code=502,
        code="empty_ai_image",
        message="Gemini did not return an image.",
    )
