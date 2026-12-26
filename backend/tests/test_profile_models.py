from __future__ import annotations

import pytest
from pydantic import ValidationError

from app.profile_models import ProfileUpdate


def test_metric_profile_normalisation() -> None:
    payload = ProfileUpdate(
        full_name="  Murtaza  ",
        height_value=175,
        height_unit="cm",
        weight_value=70,
        weight_unit="kg",
        chest_cm=96,
        waist_cm=80,
        hips_cm=98,
        style_preferences=[" Casual ", "casual", "Tailoring"],
        consent_photo_processing=True,
    )
    data = payload.normalised()
    assert data["full_name"] == "Murtaza"
    assert data["height_cm"] == 175
    assert data["weight_kg"] == 70
    assert data["style_preferences"] == ["casual", "tailoring"]
    assert data["consent_photo_processing"] is True


def test_imperial_profile_is_stored_in_metric() -> None:
    payload = ProfileUpdate(height_value=70, height_unit="in", weight_value=154, weight_unit="lb")
    data = payload.normalised()
    assert data["height_cm"] == pytest.approx(177.8)
    assert data["weight_kg"] == pytest.approx(69.85, abs=0.01)


def test_contradictory_measurements_rejected() -> None:
    with pytest.raises(ValidationError):
        ProfileUpdate(height_value=20, height_unit="in")
    with pytest.raises(ValidationError):
        ProfileUpdate(waist_cm=250)
    with pytest.raises(ValidationError):
        ProfileUpdate(weight_value=500, weight_unit="kg")


def test_negative_budget_rejected() -> None:
    with pytest.raises(ValidationError):
        ProfileUpdate(default_budget_minor=-1)
