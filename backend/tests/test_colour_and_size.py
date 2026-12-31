"""Fairness of the skin reading, palette rules and size matching (no emulator)."""

from __future__ import annotations

import warnings
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import pytest
from PIL import Image
from skimage.color import lab2rgb

from app.color_analysis_service import (
    analyze_skin_tone,
    find_face,
    photo_confidence,
    read_skin,
)
from app.config import ROOT
from app.palette_service import colour_distance, compute_palette
from app.sizing_service import recommend_size

# L* and chroma of six skin tones, from ITA above 55 to ITA below -30.
TONES = [(80, 17), (72, 20), (64, 23), (55, 24), (42, 20), (30, 14)]
HUES = {"cool": 44, "neutral": 56, "warm": 68}


def _skin(l_star: float, chroma: float, hue: float) -> np.ndarray:
    angle = np.radians(hue)
    lab = np.tile([l_star, chroma * np.cos(angle), chroma * np.sin(angle)], (900, 1)).astype(float)
    lab[:, 0] += np.random.default_rng(7).normal(0, 1.5, 900)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        rgb = lab2rgb(lab.reshape(30, 30, 3))
    return (np.clip(rgb, 0, 1) * 255).round().astype(np.uint8).reshape(-1, 3)


@pytest.mark.parametrize("undertone", list(HUES))
@pytest.mark.parametrize("tone", TONES)
def test_undertone_is_read_equally_well_for_every_tone(tone, undertone) -> None:
    assert read_skin(_skin(*tone, HUES[undertone])).undertone == undertone


def test_tones_cover_the_whole_ita_range_in_order() -> None:
    readings = [read_skin(_skin(*tone, 56)) for tone in TONES]
    angles = [reading.ita_angle for reading in readings]
    assert angles == sorted(angles, reverse=True)
    assert angles[0] > 55 and angles[-1] < -30
    assert len({reading.tone_bucket for reading in readings}) == 6


def test_confidence_does_not_depend_on_skin_tone() -> None:
    scores = set()
    for tone in TONES:
        skin = _skin(*tone, 56)
        photo = np.full((200, 200, 3), 215, np.uint8)
        photo[60:140, 60:140] = np.median(skin, axis=0)
        scores.add(photo_confidence(photo, skin, skin)[0])
    assert scores == {0.9}


@pytest.mark.parametrize("name", ["fashion-woman-1.png", "avatar-men.jpg"])
@pytest.mark.parametrize("brightness", [1.0, 0.6, 0.35])
def test_faces_are_found_when_darker(name: str, brightness: float) -> None:
    image = Image.open(ROOT / "frontend/public/img" / name).convert("RGB")
    image.thumbnail((1000, 1000))
    assert find_face((np.asarray(image) * brightness).astype(np.uint8)) is not None


def test_sliders_change_the_palette_colours() -> None:
    base = compute_palette(undertone="warm", lightness=50, contrast="medium")
    lighter = compute_palette(undertone="warm", lightness=90, contrast="medium")
    softer = compute_palette(undertone="warm", lightness=50, contrast="low")
    assert base.season == "Warm Autumn"
    for other in (lighter, softer):
        assert other.season != base.season
        assert colour_distance(other.best_colours[0].hex, base.best_colours[0].hex) > 5


def test_relaxed_fit_never_gives_a_smaller_size_than_slim() -> None:
    order = ["XS", "S", "M", "L", "XL", "XXL"]
    for chest in range(80, 122, 2):
        picks = [
            order.index(
                recommend_size(chest_cm=chest, waist_cm=chest - 18, fit_type=fit).recommended_size
            )
            for fit in ("slim", "regular", "relaxed")
        ]
        assert picks == sorted(picks)


def test_size_edge_cases() -> None:
    assert recommend_size().recommended_size is None
    trousers = recommend_size(
        waist_cm=81, category="Bottoms", available_sizes=["28", "30", "32", "34"]
    )
    assert trousers.recommended_size == "32"
    assert recommend_size(chest_cm=170, waist_cm=150).confidence == 0.2
    unavailable = recommend_size(chest_cm=120, waist_cm=103, available_sizes=["S", "M"])
    assert unavailable.recommended_size == "M" and "XXL" in unavailable.fit_note
    assert recommend_size(available_sizes=["One Size"]).recommended_size == "One Size"


def test_readings_at_the_same_moment_do_not_disturb_each_other() -> None:
    folder = Path(__file__).resolve().parents[2] / "frontend" / "public" / "img"
    photos = [(folder / name).read_bytes() for name in ("avatar-men.jpg", "fashion-woman-1.png")]
    alone = [analyze_skin_tone(photo).skin_hex for photo in photos]
    with ThreadPoolExecutor(8) as pool:
        together = list(pool.map(lambda n: analyze_skin_tone(photos[n % 2]).skin_hex, range(24)))
    assert together == [alone[n % 2] for n in range(24)]


@pytest.mark.parametrize("tone", TONES)
def test_coloured_light_gives_a_tip_whatever_the_skin(tone) -> None:
    skin = _skin(*tone, 56)
    for wall, word in (((250, 214, 150), "yellowish"), ((190, 210, 250), "bluish")):
        photo = np.full((200, 200, 3), wall, np.uint8)
        photo[60:140, 60:140] = np.median(skin, axis=0)
        confidence, tip = photo_confidence(photo, skin, skin)
        assert confidence == 0.9 and word in tip
    plain = np.full((200, 200, 3), 235, np.uint8)
    assert photo_confidence(plain, skin, skin)[1] == ""
