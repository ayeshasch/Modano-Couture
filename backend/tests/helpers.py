"""Shared helpers for tests that run against the Firebase emulators."""

from __future__ import annotations

import io
import os
import uuid

import httpx
import pytest
from fastapi.testclient import TestClient
from firebase_admin import auth as firebase_auth
from PIL import Image

from app.firebase import get_app

needs_emulator = pytest.mark.skipif(
    os.getenv("RUN_EMULATOR_TESTS") != "1",
    reason="Set RUN_EMULATOR_TESTS=1 with Firebase emulators running to execute.",
)


class Member:
    """One signed-in user."""

    def __init__(self, client: TestClient, name: str = "Test Member") -> None:
        get_app()
        email = f"t-{uuid.uuid4().hex[:12]}@modano.test"
        password = f"Pw-{uuid.uuid4().hex}"
        self.client = client
        self.uid = firebase_auth.create_user(
            email=email, password=password, display_name=name
        ).uid
        host = os.environ["FIREBASE_AUTH_EMULATOR_HOST"]
        response = httpx.post(
            f"http://{host}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo",
            json={"email": email, "password": password, "returnSecureToken": True},
            timeout=15,
        )
        response.raise_for_status()
        self.headers = {"Authorization": f"Bearer {response.json()['idToken']}"}

    def call(self, method: str, path: str, **kwargs):
        return self.client.request(method, f"/api/v1{path}", headers=self.headers, **kwargs)

    def allow_photos(self, **profile) -> None:
        response = self.call("PUT", "/profile", json={"consent_photo_processing": True, **profile})
        assert response.status_code == 200, response.text

    def upload(self, path: str, colour: tuple[int, int, int] = (150, 110, 90)) -> str:
        response = self.call(
            "POST", path, files={"file": ("picture.png", png(colour), "image/png")}
        )
        assert response.status_code == 201, response.text
        return response.json()["id"]


def png(colour: tuple[int, int, int], size: tuple[int, int] = (120, 160)) -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", size, colour).save(buffer, format="PNG")
    return buffer.getvalue()


def error_code(response) -> str:
    return response.json()["error"]["code"]
