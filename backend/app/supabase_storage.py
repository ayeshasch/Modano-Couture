"""Private picture storage in Supabase, for a hosted server on Firebase's free plan.

Offers the few bucket calls the app makes, under the same names as Google's
library, so the services do not know which one they are talking to. Only the
server holds the key, and the bucket is private: people still get pictures
through the app's own short-lived links.
"""

from __future__ import annotations

from collections.abc import Iterator
from functools import lru_cache
from typing import Any
from urllib.parse import quote

import httpx
from google.api_core.exceptions import NotFound

from app.config import get_settings
from app.errors import AppError

PAGE = 100


@lru_cache
def _client() -> httpx.Client:
    settings = get_settings()
    key = settings.supabase_secret_key
    return httpx.Client(
        base_url=f"{settings.supabase_url.rstrip('/')}/storage/v1",
        headers={"apikey": key, "Authorization": f"Bearer {key}"},
        timeout=30,
    )


def _missing(response: httpx.Response) -> bool:
    if response.status_code == 404:
        return True
    # Supabase answers 400 and puts the real status in the body.
    try:
        body = response.json()
    except ValueError:
        return False
    return isinstance(body, dict) and str(body.get("statusCode")) == "404"


def call(method: str, path: str, **kwargs: Any) -> httpx.Response:
    try:
        response = _client().request(method, path, **kwargs)
    except httpx.HTTPError as exc:
        raise AppError(
            503, "storage_unavailable", "Pictures cannot be reached right now. Please try again."
        ) from exc
    if response.is_success:
        return response
    if _missing(response):
        raise NotFound("No such picture.")
    raise AppError(
        503, "storage_unavailable", "Pictures cannot be reached right now. Please try again."
    )


class Blob:
    def __init__(self, bucket: str, name: str) -> None:
        self.bucket = bucket
        self.name = name

    @property
    def _path(self) -> str:
        return f"/object/{self.bucket}/{quote(self.name)}"

    def upload_from_string(self, data: bytes, content_type: str = "text/plain") -> None:
        headers = {"Content-Type": content_type, "x-upsert": "true"}
        call("POST", self._path, content=data, headers=headers)

    def download_as_bytes(self) -> bytes:
        return call("GET", self._path).content

    def exists(self) -> bool:
        try:
            self.download_as_bytes()
        except NotFound:
            return False
        return True

    def delete(self) -> None:
        removed = call("DELETE", f"/object/{self.bucket}", json={"prefixes": [self.name]})
        if not removed.json():
            raise NotFound("No such picture.")


class Bucket:
    def __init__(self, name: str) -> None:
        self.name = name

    def blob(self, name: str) -> Blob:
        return Blob(self.name, name)

    def list_blobs(self, prefix: str) -> Iterator[Blob]:
        """Every picture under a folder; Supabase lists one folder level at a time."""
        folder = prefix.rstrip("/")
        offset = 0
        while True:
            body = {
                "prefix": folder, "limit": PAGE, "offset": offset,
                "sortBy": {"column": "name", "order": "asc"},
            }
            items = call("POST", f"/object/list/{self.name}", json=body).json()
            for item in items:
                path = f"{folder}/{item['name']}"
                if item.get("id"):
                    yield self.blob(path)
                else:
                    yield from self.list_blobs(path)
            if len(items) < PAGE:
                return
            offset += PAGE


def ensure_private_bucket(name: str) -> None:
    """Create the bucket, or refuse one that anybody could open."""
    try:
        found = call("GET", f"/bucket/{name}").json()
    except NotFound:
        call("POST", "/bucket", json={"id": name, "name": name, "public": False})
        found = call("GET", f"/bucket/{name}").json()
    if found.get("public") is not False:
        raise RuntimeError(f"The Supabase bucket '{name}' is public. Make it private first.")
