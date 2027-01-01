"""Pictures in Supabase: same behaviour as before, never public, errors stay readable."""

from __future__ import annotations

import httpx
import pytest
from fastapi.testclient import TestClient
from google.api_core.exceptions import NotFound

from app import supabase_storage
from app.config import Settings
from app.errors import AppError
from tests import fake_supabase


@pytest.fixture(autouse=True)
def storage(monkeypatch: pytest.MonkeyPatch) -> supabase_storage.Bucket:
    fake_supabase.files.clear()
    fake_supabase.buckets.clear()
    client = TestClient(
        fake_supabase.app,
        base_url="http://testserver/storage/v1",
        headers={"apikey": fake_supabase.KEY},
    )
    monkeypatch.setattr(supabase_storage, "_client", lambda: client)
    return supabase_storage.Bucket("private")


def test_a_picture_is_stored_read_and_deleted(storage: supabase_storage.Bucket) -> None:
    blob = storage.blob("users/a/photos/1.jpg")
    blob.upload_from_string(b"picture", content_type="image/jpeg")
    assert blob.download_as_bytes() == b"picture"
    blob.delete()
    assert not blob.exists()
    with pytest.raises(NotFound):
        blob.download_as_bytes()
    with pytest.raises(NotFound):
        blob.delete()


def test_all_of_one_persons_pictures_are_listed_and_nobody_elses(
    storage: supabase_storage.Bucket,
) -> None:
    for number in range(130):
        storage.blob(f"users/a/photos/{number}.jpg").upload_from_string(b"x", "image/jpeg")
    storage.blob("users/a/ai/1.png").upload_from_string(b"x", "image/png")
    storage.blob("users/ab/photos/1.jpg").upload_from_string(b"x", "image/jpeg")
    names = [blob.name for blob in storage.list_blobs(prefix="users/a/")]
    assert len(names) == len(set(names)) == 131
    assert all(name.startswith("users/a/") for name in names)


def test_the_bucket_is_made_private_and_a_public_one_is_refused() -> None:
    supabase_storage.ensure_private_bucket("private")
    assert fake_supabase.buckets["private"]["public"] is False
    fake_supabase.buckets["open"] = {"id": "open", "public": True}
    with pytest.raises(RuntimeError):
        supabase_storage.ensure_private_bucket("open")


def test_a_wrong_key_or_no_connection_is_a_clear_error(
    storage: supabase_storage.Bucket, monkeypatch: pytest.MonkeyPatch
) -> None:
    def refuse(_: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("no connection")

    wrong = TestClient(fake_supabase.app, base_url="http://testserver/storage/v1")
    offline = httpx.Client(base_url="http://x", transport=httpx.MockTransport(refuse))
    for client in (wrong, offline):
        monkeypatch.setattr(supabase_storage, "_client", lambda client=client: client)
        with pytest.raises(AppError) as error:
            storage.blob("users/a/photos/1.jpg").download_as_bytes()
        assert error.value.code == "storage_unavailable"


def test_settings_refuse_half_a_setup_or_the_public_key() -> None:
    with pytest.raises(ValueError, match="together"):
        Settings(supabase_url="https://x.supabase.co", supabase_secret_key="")
    with pytest.raises(ValueError, match="publishable"):
        Settings(supabase_url="https://x.supabase.co", supabase_secret_key="sb_publishable_x")
