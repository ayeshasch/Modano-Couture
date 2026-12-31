"""Avatar, try-on, colour analysis, stylist and design sketch."""

from __future__ import annotations

from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from google import genai
from google.genai import errors, types

from app import ai_image_service
from app.ai import gemini_client, spend_guard
from app.config import ROOT, get_settings
from app.firebase import get_db
from app.main import create_app
from app.merch_catalog import build_merch_products
from app.sample_catalog import build_sample_products
from tests.helpers import Member, error_code, needs_emulator, png

pytestmark = needs_emulator
AVATAR = {"height_cm": 165, "chest_cm": 90, "waist_cm": 74, "hips_cm": 98, "adult_confirmed": True}


@pytest.fixture(scope="module")
def client() -> TestClient:
    for product in build_sample_products()[:20] + build_merch_products():
        get_db().collection("products").document(product["id"]).set(product)
    return TestClient(create_app())


@pytest.fixture()
def live(monkeypatch: pytest.MonkeyPatch, tmp_path: Path):
    """Live mode with a stand-in for Google, so nothing leaves the computer."""
    settings = get_settings()
    for name, value in {
        "gemini_mock": False,
        "gemini_api_key": "not-a-real-key",
        "gemini_image_model": "gemini-nano-banana-3",
        "gemini_live_features": "avatar,tryon",
        "gemini_spend_cap_usd": 1.0,
        "gemini_spend_db": str(tmp_path / "spend.sqlite3"),
        "gemini_daily_quota": 5,
    }.items():
        monkeypatch.setattr(settings, name, value)
    calls: list[dict] = []

    def generate_content(**kwargs):
        calls.append(kwargs)
        part = SimpleNamespace(
            inline_data=SimpleNamespace(data=png((1, 2, 3)), mime_type="image/png"), thought=False
        )
        usage = SimpleNamespace(
            prompt_token_count=2300, candidates_token_count=1120, thoughts_token_count=400
        )
        return SimpleNamespace(parts=[part], usage_metadata=usage)

    fake = SimpleNamespace(models=SimpleNamespace(generate_content=generate_content))
    monkeypatch.setattr(gemini_client, "_live_client", lambda: fake)
    return calls


def _person(client: TestClient) -> tuple[Member, str]:
    member = Member(client)
    member.allow_photos()
    return member, member.upload("/photos")


def test_consent_and_adult_confirmation_are_required(client: TestClient) -> None:
    member, photo = _person(client)
    body = {**AVATAR, "photo_id": photo, "adult_confirmed": False}
    refused = member.call("POST", "/avatar", json=body)
    assert error_code(refused) == "adult_confirmation_required"
    member.call("PUT", "/profile", json={"consent_photo_processing": False})
    body["adult_confirmed"] = True
    assert member.call("POST", "/avatar", json=body).status_code in (403, 404)


def test_sample_results_are_labelled_private_and_deletable(client: TestClient) -> None:
    member, photo = _person(client)
    made = member.call(
        "POST",
        "/tryon",
        json={
            "photo_id": photo,
            "garment_source": "product",
            "garment_id": "merch-truck-art-tee",
            "adult_confirmed": True,
        },
    )
    assert made.status_code == 200, made.text
    record = made.json()
    assert record["is_sample"] is True
    assert "storage_path" not in record
    picture = client.get(record["url"])
    assert picture.status_code == 200 and picture.headers["content-type"] == "image/jpeg"
    assert client.get(record["url"][:-2] + "00").status_code == 403

    listed = member.call("GET", "/ai-images", params={"kind": "tryon"}).json()["items"]
    assert [item["id"] for item in listed] == [record["id"]]
    stranger = Member(client)
    assert stranger.call("DELETE", f"/ai-images/{record['id']}").status_code == 404
    assert member.call("DELETE", f"/ai-images/{record['id']}").status_code == 200
    assert client.get(record["url"]).status_code == 404


def test_other_peoples_pictures_cannot_be_used(client: TestClient) -> None:
    owner, photo = _person(client)
    garment = owner.upload("/garment-images")
    stranger, own_photo = _person(client)
    body = {"garment_source": "wardrobe", "garment_id": garment, "adult_confirmed": True}
    assert stranger.call("POST", "/tryon", json={**body, "photo_id": own_photo}).status_code == 404
    body = {"garment_source": "product", "garment_id": "sample-001", "adult_confirmed": True}
    assert stranger.call("POST", "/tryon", json={**body, "photo_id": photo}).status_code == 404


def test_live_avatar_then_tryon_reuses_paid_pictures(client: TestClient, live: list) -> None:
    member, photo = _person(client)
    avatar = member.call("POST", "/avatar", json={**AVATAR, "photo_id": photo}).json()
    assert avatar["is_sample"] is False
    again = member.call("POST", "/avatar", json={**AVATAR, "photo_id": photo}).json()
    assert again["id"] == avatar["id"] and again["reused"] is True
    assert len(live) == 1

    body = {
        "avatar_id": avatar["id"],
        "garment_source": "product",
        "garment_id": "sample-001",
        "adult_confirmed": True,
    }
    assert member.call("POST", "/tryon", json=body).status_code == 200
    # Person, garment, then the instruction.
    assert len(live[1]["contents"]) == 3
    assert "Sage Linen Wrap Dress" in live[1]["contents"][2]
    assert spend_guard.spent_usd() == pytest.approx(2 * 0.04005, abs=1e-4)


def _portrait(member: Member) -> tuple[str, dict]:
    """A project picture with a clear face, and its colour reading."""
    data = (ROOT / "frontend/public/img/fashion-woman-1.png").read_bytes()
    photo = member.call("POST", "/photos", files={"file": ("me.png", data, "image/png")}).json()
    reading = member.call("POST", "/color-analysis", json={"photo_id": photo["id"]}).json()
    return photo["id"], reading


@pytest.mark.parametrize(
    ("change", "expected"),
    [
        ({"height_cm": 182}, "182 cm tall (tall height)"),
        ({"chest_cm": 112}, "chest or bust 112 cm"),
        ({"waist_cm": 62}, "waist 62 cm"),
        ({"hips_cm": 118}, "hips 118 cm"),
        ({"frame": "men"}, "crew-neck t-shirt"),
        ({"skin_hex": "#96694F"}, "true skin colour is #96694F"),
    ],
)
def test_each_control_changes_what_is_sent(
    client: TestClient, live: list, change: dict, expected: str
) -> None:
    member, photo = _person(client)
    first = member.call("POST", "/avatar", json={**AVATAR, "photo_id": photo}).json()
    second = member.call("POST", "/avatar", json={**AVATAR, "photo_id": photo, **change}).json()
    assert second["id"] != first["id"] and second["reused"] is False
    before, after = (call["contents"][-1] for call in live)
    assert expected not in before and expected in after
    for key, value in change.items():
        assert second["details"][key] == value


def test_skin_correction_stays_near_the_photo(client: TestClient, live: list) -> None:
    member = Member(client)
    member.allow_photos()
    photo, reading = _portrait(member)
    near = {"undertone": reading["undertone"], "photo_skin_hex": reading["skin_hex"]}
    fixed = member.call(
        "POST", "/palette/preview", json={**near, "lightness": reading["lightness"] - 15}
    ).json()["skin_hex"]
    body = {**AVATAR, "photo_id": photo}
    assert member.call("POST", "/avatar", json={**body, "skin_hex": fixed}).status_code == 200
    refused = member.call("POST", "/avatar", json={**body, "skin_hex": "#FFF1E6"})
    assert error_code(refused) == "skin_tone_too_far"
    assert len(live) == 1


def test_tryon_uses_saved_measurements_and_skin_tone(client: TestClient, live: list) -> None:
    member = Member(client)
    member.allow_photos(height_value=158, chest_cm=94, waist_cm=76, hips_cm=101)
    photo, reading = _portrait(member)
    body = {
        "photo_id": photo,
        "garment_source": "product",
        "garment_id": "sample-001",
        "adult_confirmed": True,
    }
    assert member.call("POST", "/tryon", json=body).status_code == 200
    saved = member.call(
        "PUT",
        "/palette",
        json={
            "undertone": reading["undertone"],
            "lightness": reading["lightness"] - 12,
            "photo_skin_hex": reading["skin_hex"],
        },
    ).json()
    assert member.call("POST", "/tryon", json=body).json()["reused"] is False
    first, second = (call["contents"][-1] for call in live)
    assert "158 cm tall" in first and "waist 76 cm" in first and "do not reshape" in first
    assert "Keep the skin tone exactly" in first
    assert f"true skin colour is {saved['skin_hex']}" in second


def test_free_plan_refusal_says_billing_is_needed(
    client: TestClient, live: list, monkeypatch: pytest.MonkeyPatch
) -> None:
    def refuse(**kwargs):
        raise errors.APIError(
            429, {"error": {"message": "free_tier_requests, limit: 0", "status": "EXHAUSTED"}}
        )

    fake = SimpleNamespace(models=SimpleNamespace(generate_content=refuse))
    monkeypatch.setattr(gemini_client, "_live_client", lambda: fake)
    member = Member(client)
    member.allow_photos()
    response = member.call(
        "POST", "/avatar", json={"photo_id": member.upload("/photos"), **AVATAR}
    )
    assert response.status_code == 503
    assert error_code(response) == "ai_billing_required"
    assert spend_guard.spent_usd() == 0


def test_the_saved_avatar_is_the_newest_until_another_is_chosen(client: TestClient) -> None:
    member, photo = _person(client)
    body = {**AVATAR, "photo_id": photo, "regenerate": True}
    first, second = (member.call("POST", "/avatar", json=body).json() for _ in range(2))
    assert second["is_current"] is True

    def saved() -> list[str]:
        items = member.call("GET", "/ai-images").json()["items"]
        return [item["id"] for item in items if item["is_current"]]

    assert saved() == [second["id"]]
    assert member.call("PUT", f"/avatar/{first['id']}/current").json()["is_current"] is True
    assert saved() == [first["id"]]
    stranger = Member(client)
    assert stranger.call("PUT", f"/avatar/{first['id']}/current").status_code == 404

    # The saved avatar also dresses the member's own wardrobe pieces.
    tryon = {
        "avatar_id": first["id"],
        "garment_source": "wardrobe",
        "garment_id": member.upload("/garment-images"),
        "adult_confirmed": True,
    }
    look = member.call("POST", "/tryon", json=tryon)
    assert look.status_code == 200, look.text
    assert member.call("PUT", f"/avatar/{look.json()['id']}/current").status_code == 404
    member.call("DELETE", f"/ai-images/{first['id']}")
    assert saved() == [second["id"]]


def test_a_sample_avatar_is_never_sent_to_google(
    client: TestClient, live: list, monkeypatch: pytest.MonkeyPatch
) -> None:
    member, photo = _person(client)
    monkeypatch.setattr(get_settings(), "gemini_mock", True)
    sample = member.call("POST", "/avatar", json={**AVATAR, "photo_id": photo}).json()
    monkeypatch.setattr(get_settings(), "gemini_mock", False)
    body = {
        "avatar_id": sample["id"],
        "garment_source": "product",
        "garment_id": "sample-001",
        "adult_confirmed": True,
    }
    assert error_code(member.call("POST", "/tryon", json=body)) == "sample_avatar"
    assert live == []


def test_no_internet_costs_nothing(
    client: TestClient, live: list, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Uses Google's real library against a closed port on this computer."""
    offline = genai.Client(
        api_key="not-a-real-key",
        http_options=types.HttpOptions(
            base_url="http://127.0.0.1:9", retry_options=types.HttpRetryOptions(attempts=1)
        ),
    )
    monkeypatch.setattr(gemini_client, "_live_client", lambda: offline)
    member, photo = _person(client)
    response = member.call("POST", "/avatar", json={**AVATAR, "photo_id": photo})
    assert response.status_code == 503 and error_code(response) == "ai_unavailable"
    assert spend_guard.spent_usd() == 0


def test_a_model_without_a_known_price_is_never_called(
    client: TestClient, live: list, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(get_settings(), "gemini_image_model", "gemini-something-else")
    member, photo = _person(client)
    response = member.call("POST", "/avatar", json={**AVATAR, "photo_id": photo})
    assert error_code(response) == "ai_not_configured"
    assert live == [] and spend_guard.spent_usd() == 0


def test_sample_mode_wins_over_the_live_feature_list(
    client: TestClient, live: list, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(get_settings(), "gemini_mock", True)
    member, photo = _person(client)
    made = member.call("POST", "/avatar", json={**AVATAR, "photo_id": photo}).json()
    assert made["is_sample"] is True
    assert live == [] and spend_guard.spent_usd() == 0


def test_spending_stops_at_the_limit(
    client: TestClient, live: list, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(get_settings(), "gemini_spend_cap_usd", 0.18)
    member, photo = _person(client)
    body = {**AVATAR, "photo_id": photo, "regenerate": True}
    assert member.call("POST", "/avatar", json=body).status_code == 200
    assert error_code(member.call("POST", "/avatar", json=body)) == "ai_budget_reached"
    assert len(live) == 1


def test_daily_limit_per_person(
    client: TestClient, live: list, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(get_settings(), "gemini_daily_quota", 1)
    member, photo = _person(client)
    body = {**AVATAR, "photo_id": photo, "regenerate": True}
    assert member.call("POST", "/avatar", json=body).status_code == 200
    assert error_code(member.call("POST", "/avatar", json=body)) == "ai_quota_exceeded"


def test_withdrawing_photos_removes_ai_pictures(client: TestClient) -> None:
    member, photo = _person(client)
    record = member.call("POST", "/avatar", json={**AVATAR, "photo_id": photo}).json()
    member.call("PUT", "/profile", json={"consent_photo_processing": False})
    assert member.call("GET", "/ai-images").json()["items"] == []
    assert client.get(record["url"]).status_code == 404


def test_public_picture_path_stays_inside_the_website_folder() -> None:
    for path in ("/../package.json", "/../../backend/.env", "/sample-products/none.jpg"):
        with pytest.raises(Exception) as caught:
            ai_image_service._public_picture(path)
        assert getattr(caught.value, "code", "") == "garment_picture_missing"


def test_colour_analysis_needs_a_face(client: TestClient) -> None:
    member, photo = _person(client)
    blank = member.call("POST", "/color-analysis", json={"photo_id": photo})
    assert error_code(blank) == "face_not_found"
    portrait = (ROOT / "frontend/public/img/fashion-woman-1.png").read_bytes()
    uploaded = member.call(
        "POST", "/photos", files={"file": ("me.png", portrait, "image/png")}
    ).json()
    result = member.call("POST", "/color-analysis", json={"photo_id": uploaded["id"]})
    assert result.status_code == 200, result.text
    assert result.json()["palette"]["source"] == "photo"


def test_stylist_uses_words_budget_and_palette(client: TestClient) -> None:
    member = Member(client)
    member.call("PUT", "/palette", json={"undertone": "warm", "lightness": 50})
    found = member.call("POST", "/stylist", json={"message": "kurta under 7,500"}).json()
    assert found["budget_minor"] == 750_000 and found["used_palette"] is True
    assert found["items"]
    for item in found["items"]:
        assert item["price_minor"] <= 750_000
        assert "kurta" in item["name"].lower()
    nothing = member.call("POST", "/stylist", json={"message": "scuba helmet"}).json()
    assert nothing["items"] == []


def test_design_sketch_reads_the_description(client: TestClient) -> None:
    member = Member(client)
    sketch = member.call(
        "POST", "/design/generate", json={"prompt": "Flowy emerald silk maxi dress with gold"}
    ).json()
    assert sketch["category"] == "Dresses"
    assert [c["name"] for c in sketch["colours"]] == ["Emerald", "Gold"]
    assert (sketch["fabric"], sketch["fit"]) == ("Silk", "Flowy")
    assert sketch["image_data_url"].startswith("data:image/jpeg;base64,")


def test_size_advice_uses_the_profile_and_offered_sizes(client: TestClient) -> None:
    member = Member(client)
    empty = member.call("GET", "/size-recommendation", params={"product_id": "sample-001"})
    assert empty.json()["recommended_size"] is None
    member.allow_photos(chest_cm=94, waist_cm=76, hips_cm=100)
    sized = member.call("GET", "/size-recommendation", params={"product_id": "sample-001"})
    assert sized.json()["recommended_size"] == "M"
