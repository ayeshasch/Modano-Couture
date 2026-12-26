"""Shared pytest fixtures. Emulator-backed tests are opt-in via RUN_EMULATOR_TESTS=1."""

from __future__ import annotations

import os

import pytest
from fastapi.testclient import TestClient

from app.main import create_app


@pytest.fixture()
def client() -> TestClient:
    return TestClient(create_app())


def emulator_tests_enabled() -> bool:
    return os.getenv("RUN_EMULATOR_TESTS") == "1"
