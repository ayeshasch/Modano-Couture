from __future__ import annotations

import json
from pathlib import Path

from app.main import create_app

ROOT = Path(__file__).resolve().parents[2]


def test_openapi_matches_committed_contract() -> None:
    expected = json.loads((ROOT / "docs" / "openapi.json").read_text(encoding="utf-8"))
    actual = json.loads(json.dumps(create_app().openapi()))
    assert actual == expected, (
        "OpenAPI contract drift: run `python backend/scripts/export_openapi.py` "
        "from the repository root and commit the updated docs."
    )


def test_contract_document_exists() -> None:
    contract = (ROOT / "docs" / "api-contract.md").read_text(encoding="utf-8")
    assert "`/health`" in contract
    assert "`/api/v1/me`" in contract
