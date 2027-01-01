"""Avatar, try-on, colour analysis, stylist and design sketch."""

from __future__ import annotations

from io import BytesIO
from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from google import genai
from google.genai import errors, types
from PIL import Image

from app import ai_image_service, design_studio
from app.ai import gemini_client, spend_guard
from app.ai.previews import sample_picture
from app.config import ROOT, get_settings
from app.firebase import get_db
from app.main import create_app
from app.merch_catalog import build_merch_products
from app.outfit import how_worn
from app.sample_catalog import build_sample_products
from tests.helpers import Member, error_code, needs_emulator, png

pytestmark = needs_emulator
AVATAR = {"height_cm": 165, "chest_cm": 90, "waist_cm": 74, "hips_cm": 98, "adult_confirmed": True}


@pytest.fixture(scope="module")
def client() -> TestClient:
    for product in build_sample_products()[:24] + build_merch_products():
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
        "gemini_live_features": "avatar,tryon,design",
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
    assert "Blue Floral Smocked Dress" in live[1]["contents"][2]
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


def test_the_first_avatar_is_saved_and_later_ones_wait(client: TestClient) -> None:
    member, photo = _person(client)
    body = {**AVATAR, "photo_id": photo, "regenerate": True}
    first, second = (member.call("POST", "/avatar", json=body).json() for _ in range(2))
    assert first["is_current"] is True and second["is_current"] is False

    def saved() -> list[str]:
        items = member.call("GET", "/ai-images").json()["items"]
        return [item["id"] for item in items if item["is_current"]]

    assert saved() == [first["id"]]
    assert member.call("PUT", f"/avatar/{second['id']}/current").json()["is_current"] is True
    assert saved() == [second["id"]]
    assert member.call("PUT", f"/avatar/{first['id']}/current").status_code == 200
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
    found = member.call("POST", "/stylist", json={"message": "shirt under 5,500"}).json()
    assert found["budget_minor"] == 550_000 and found["used_palette"] is True
    assert found["items"]
    for item in found["items"]:
        assert item["price_minor"] <= 550_000
        assert "shirt" in item["name"].lower()
    nothing = member.call("POST", "/stylist", json={"message": "scuba helmet"}).json()
    assert nothing["items"] == []


def test_several_pieces_are_worn_together_and_layered(client: TestClient, live: list) -> None:
    member = Member(client)
    member.allow_photos()
    photo, _ = _portrait(member)
    shop = {i["name"]: i for i in client.get("/api/v1/products").json()["items"]}
    shirt, jacket = shop["Olive Linen Shirt"], shop["Brown Biker Jacket"]
    assert (shirt["worn"], jacket["worn"]) == ("top", "layer") and shirt["place"] < jacket["place"]
    piece = {"garment_source": "product", "garment_id": jacket["id"]}
    body = {
        "photo_id": photo,
        "adult_confirmed": True,
        "garment_source": "product",
        "garment_id": shirt["id"],
        "also": [piece],
    }
    made = member.call("POST", "/tryon", json=body)
    assert made.status_code == 200, made.text
    assert made.json()["title"] == "Olive Linen Shirt, Brown Biker Jacket"
    sent = live[-1]["contents"]
    assert len(sent) == 4, "the person, two pieces, instruction"
    assert "'Brown Biker Jacket': worn over image 2" in sent[-1]
    assert "all 2 pieces" in sent[-1]
    # The same outfit again is not paid for twice, but another order is another look.
    assert member.call("POST", "/tryon", json=body).json()["reused"] is True
    turned = {**body, "garment_id": jacket["id"], "also": [{**piece, "garment_id": shirt["id"]}]}
    assert member.call("POST", "/tryon", json=turned).json()["reused"] is False
    twice = {**body, "also": [{**piece, "garment_id": shirt["id"]}]}
    assert member.call("POST", "/tryon", json=twice).status_code == 422


def test_samples_disappear_once_live_ai_is_on(
    client: TestClient, request: pytest.FixtureRequest
) -> None:
    member = Member(client)
    member.allow_photos()
    photo, _ = _portrait(member)
    body = {"photo_id": photo, "adult_confirmed": True}
    member.call("POST", "/avatar", json=body)
    look = {**body, "garment_source": "product", "garment_id": "sample-001"}
    assert member.call("POST", "/tryon", json=look).json()["is_sample"] is True
    assert len(member.call("GET", "/ai-images").json()["items"]) == 2
    request.getfixturevalue("live")
    assert member.call("GET", "/ai-images").json()["items"] == []


@pytest.mark.parametrize(
    ("title", "category", "worn"),
    [
        ("Blue jeans", "", "bottom"),
        ("My white shirt", "", "top"),
        ("Denim jacket", "", "layer"),
        ("Shirt dress", "", "full"),
        ("Satin slip skirt", "Bottoms", "bottom"),
        ("Red saree", "", "full"),
        ("", "", "unknown"),
    ],
)
def test_pieces_are_recognised(title: str, category: str, worn: str) -> None:
    assert how_worn(title, category)[0] == worn


def test_design_sketch_reads_the_description(client: TestClient) -> None:
    member = Member(client)
    sketch = member.call(
        "POST", "/design/generate", json={"prompt": "Flowy emerald silk maxi dress with gold"}
    ).json()
    assert sketch["category"] == "Dresses"
    assert [c["name"] for c in sketch["colours"]] == ["Emerald", "Gold"]
    assert (sketch["fabric"], sketch["fit"]) == ("Silk", "Flowy")
    assert sketch["image_data_url"].startswith("data:image/jpeg;base64,")


def test_a_first_avatar_takes_the_body_from_the_photo(
    client: TestClient, live: list, monkeypatch: pytest.MonkeyPatch
) -> None:
    member = Member(client)
    member.allow_photos()
    photo, _ = _portrait(member)
    body = {"photo_id": photo, "adult_confirmed": True, "frame": "men"}
    made = member.call("POST", "/avatar", json=body)
    assert made.status_code == 200, made.text
    sent = live[0]
    assert len(sent["contents"]) == 3, "whole photo, close-up of the face, instruction"
    assert "proportions from the photo" in sent["contents"][-1]
    assert sent["config"].response_modalities == ["TEXT", "IMAGE"]
    assert made.json()["details"]["height_cm"] is None and made.json()["estimate"] is None
    # Once the sliders are used, the numbers decide and nothing is guessed.
    member.call("POST", "/avatar", json={**body, **AVATAR})
    assert "165 cm tall" in live[1]["contents"][-1]
    assert "BODY height" not in live[1]["contents"][-1]


def test_body_estimate_is_only_kept_when_it_makes_sense() -> None:
    read = ai_image_service.read_estimate
    assert read("Sure. BODY height=178 chest=98 waist=82 hips=97") == {
        "height_cm": 178, "chest_cm": 98, "waist_cm": 82, "hips_cm": 97,
    }
    assert read("BODY height=999 chest=98 waist=82 hips=97") is None
    assert read("") is None


@pytest.mark.parametrize("size", [(3000, 1500), (900, 2400), (640, 640)])
def test_sample_pictures_never_crop_the_photo(size: tuple[int, int]) -> None:
    photo = Image.new("RGB", size, "#808080")
    edge = max(10, size[1] // 20)
    photo.paste("#FF0000", (0, 0, size[0], edge))
    photo.paste("#0000FF", (0, size[1] - edge, size[0], size[1]))
    data = BytesIO()
    photo.save(data, format="PNG")
    made = Image.open(BytesIO(sample_picture(data.getvalue()))).convert("RGB")
    assert abs(made.width / made.height - size[0] / size[1]) < 0.02
    right = made.width - 4
    top, bottom = made.getpixel((right, 3)), made.getpixel((right, made.height - 4))
    assert top[0] > 200 and top[2] < 60 and bottom[2] > 200 and bottom[0] < 60


@pytest.mark.parametrize(
    ("words", "template", "colour"),
    [
        ("make me a red saree", "saree", "Red"),
        ("Design a maroon sari with a gold border", "saree", "Maroon"),
        ("navy sherwani", "sherwani", "Navy"),
        ("emerald lehenga", "lehenga", "Emerald"),
        ("teal shalwar kameez", "kameez", "Teal"),
        ("red sweater", "knit", "Red"),
    ],
)
def test_the_drawn_garment_is_the_one_asked_for(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, words: str, template: str, colour: str
) -> None:
    drawn: list[str] = []
    real = design_studio.render_garment

    def watch(name: str, *args, **kwargs) -> bytes:
        drawn.append(name)
        return real(name, *args, **kwargs)

    monkeypatch.setattr(design_studio, "render_garment", watch)
    sketch = Member(client).call("POST", "/design/generate", json={"prompt": words}).json()
    assert drawn == [template]
    assert sketch["colours"][0]["name"] == colour and sketch["is_sample"] is True


def test_an_unknown_garment_is_refused_not_swapped(client: TestClient) -> None:
    refused = Member(client).call("POST", "/design/generate", json={"prompt": "red gharara"})
    assert error_code(refused) == "garment_not_known"


def test_live_design_sends_the_whole_description_and_is_paid_once(
    client: TestClient, live: list
) -> None:
    member = Member(client)
    body = {"message": "make me a red silk saree with a gold border"}
    first = member.call("POST", "/stylist", json=body).json()
    assert first["design"]["is_sample"] is False
    member.call("POST", "/stylist", json=body)
    assert len(live) == 1
    assert "red silk saree with a gold border" in live[0]["contents"][-1]


def test_stylist_draws_or_says_so_instead_of_offering_another_garment(client: TestClient) -> None:
    member = Member(client)
    made = member.call("POST", "/stylist", json={"message": "make me a red saree"}).json()
    assert made["items"] == [] and made["design"]["title"] == "Red saree"
    ask = {"message": "show me a red lehenga", "source": "shop"}
    shop = member.call("POST", "/stylist", json=ask).json()
    assert shop["items"] == [] and "no lehenga" in shop["advice"]
    assert shop["design"]["title"] == "Red lehenga"
    dress = member.call("POST", "/stylist", json={"message": "red dress", "source": "shop"}).json()
    assert dress["items"] and all("Dresses" == i["category"] for i in dress["items"])
    assert "exactly red" in dress["advice"]


def test_colours_come_from_the_face_in_the_photo(client: TestClient) -> None:
    member = Member(client)
    member.allow_photos(chest_cm=88, waist_cm=70, hips_cm=100)
    ask = {"message": "Which colours suit my face?", "source": "shop"}
    before = member.call("POST", "/stylist", json=ask).json()
    assert before["items"] == [] and "photo" in before["advice"]
    _, reading = _portrait(member)
    palette = member.call("GET", "/palette").json()
    assert palette["source"] == "photo" and palette["photo_skin_hex"] == reading["skin_hex"]
    after = member.call("POST", "/stylist", json=ask).json()
    assert palette["season"] in after["advice"] and "A-line" in after["advice"]
    assert after["colours"] == palette["best_colours"]
    assert after["items"] and all("suits you" in i["reason"] for i in after["items"])


def _dressed(client: TestClient, **body) -> Member:
    """A member with an avatar, whose colours were read from their photo."""
    member = Member(client)
    member.allow_photos()
    photo, _ = _portrait(member)
    made = member.call(
        "POST", "/avatar", json={"photo_id": photo, "adult_confirmed": True, **body}
    )
    assert made.status_code == 200, made.text
    return member


@pytest.mark.parametrize(
    ("words", "idea"),
    [
        ("Put a red saree with a gold border on me", "red saree with a gold border"),
        ("show me in a navy suit", "navy suit"),
        ("Can you make me a maroon velvet sherwani?", "maroon velvet sherwani"),
        ("something in teal", "teal shalwar kameez"),
    ],
)
def test_any_idea_can_be_shown_on_the_avatar(client: TestClient, words: str, idea: str) -> None:
    member = _dressed(client)
    reply = member.call("POST", "/stylist", json={"message": words}).json()
    assert reply["idea"] == idea and reply["show_on_me"] is True
    assert reply["items"] == [], "ideas are not limited to the shop"
    avatar = member.call("GET", "/ai-images", params={"kind": "avatar"}).json()["items"][0]
    body = {
        "avatar_id": avatar["id"], "garment_source": "idea", "idea": idea, "adult_confirmed": True
    }
    look = member.call("POST", "/tryon", json=body)
    assert look.status_code == 200, look.text
    assert look.json()["is_sample"] is True and look.json()["title"].lower() == idea


def test_the_stylist_chooses_a_piece_and_colour_that_suit(client: TestClient) -> None:
    women, men = _dressed(client, frame="women"), _dressed(client, frame="men")
    best = women.call("GET", "/palette").json()["best_colours"][0]["name"].lower()
    ask = {"message": "Suggest something for a wedding"}
    assert women.call("POST", "/stylist", json=ask).json()["idea"] == f"{best} lehenga"
    assert men.call("POST", "/stylist", json=ask).json()["idea"] == f"{best} sherwani"
    colours = women.call("POST", "/stylist", json={"message": "What colour suits me?"}).json()
    assert colours["colours"] and colours["idea"] == f"{best} shalwar kameez"
    suit = men.call("POST", "/stylist", json={"message": "Suggest a suit for me"}).json()
    assert suit["idea"] == f"{best} suit"


def test_a_live_idea_is_one_paid_picture_of_the_person(client: TestClient, live: list) -> None:
    member = _dressed(client)
    reply = member.call("POST", "/stylist", json={"message": "a red gharara for me"}).json()
    assert reply["idea"] == "red gharara" and reply["show_on_me"] is True
    assert len(live) == 1, "only the avatar was paid for"
    avatar = member.call("GET", "/ai-images").json()["items"][0]
    for idea, pictures in (("red gharara", 1), ("red saree", 2)):
        body = {
            "avatar_id": avatar["id"], "garment_source": "idea", "idea": idea,
            "adult_confirmed": True,
        }
        for _ in range(2):
            assert member.call("POST", "/tryon", json=body).status_code == 200
        assert len(live[-1]["contents"]) == pictures + 1
        assert idea in live[-1]["contents"][-1]
    assert len(live) == 3, "asking twice is not paid for twice"


def test_a_piece_without_a_drawing_is_never_swapped(client: TestClient) -> None:
    member = _dressed(client)
    for words in ("a red gharara for me", "show me in a blue peplum", "gharara for a wedding"):
        reply = member.call("POST", "/stylist", json={"message": words}).json()
        assert reply["idea"] is None and reply["design"] is None and reply["show_on_me"] is False
        assert "draw" in reply["advice"]


def test_an_idea_needs_words_and_only_words(client: TestClient) -> None:
    member = Member(client)
    for extra in ({"idea": " "}, {"idea": "red saree", "garment_id": "x"}):
        body = {"avatar_id": "a", "garment_source": "idea", "adult_confirmed": True, **extra}
        assert member.call("POST", "/tryon", json=body).status_code == 422
    body = {"avatar_id": "a", "garment_source": "product", "adult_confirmed": True}
    assert member.call("POST", "/tryon", json=body).status_code == 422


def test_the_wardrobe_choice_uses_only_owned_clothes(client: TestClient) -> None:
    member, other = Member(client), Member(client)
    ask = {"message": "What should I wear to the office?", "source": "wardrobe"}
    assert "empty" in member.call("POST", "/stylist", json=ask).json()["advice"]
    owned = {i["id"]: i for i in member.call("POST", "/garment-images/samples").json()["items"]}
    outfit = member.call("POST", "/stylist", json=ask).json()
    assert len(outfit["wardrobe"]) == 2 and outfit["items"] == []
    assert all(piece["id"] in owned for piece in outfit["wardrobe"])
    wedding = {"message": "What should I wear to a wedding?", "source": "wardrobe"}
    best = member.call("POST", "/stylist", json=wedding).json()["wardrobe"][0]["title"]
    assert best == "Burgundy embroidered saree"
    # Saying it in words is enough, and a missing piece is never swapped.
    words = {"message": "beige trousers from my wardrobe"}
    found = member.call("POST", "/stylist", json=words).json()
    assert found["wardrobe"][0]["title"] == "Beige pleated trousers"
    none = member.call("POST", "/stylist", json={"message": "a lehenga from my wardrobe"}).json()
    assert none["wardrobe"] == [] and "no lehenga" in none["advice"]
    assert other.call("POST", "/stylist", json=ask).json()["wardrobe"] == []

    piece = next(iter(owned))
    renamed = member.call("PUT", f"/garment-images/{piece}", json={"title": " Red  silk lehenga "})
    assert renamed.json()["title"] == "Red silk lehenga"
    again = member.call("POST", "/stylist", json={"message": "a lehenga from my wardrobe"}).json()
    assert [p["id"] for p in again["wardrobe"]] == [piece]
    assert other.call("PUT", f"/garment-images/{piece}", json={"title": "x"}).status_code == 404


def test_a_new_photo_never_replaces_colours_already_set(client: TestClient) -> None:
    member = Member(client)
    member.allow_photos()
    member.call("PUT", "/palette", json={"undertone": "cool", "lightness": 40})
    _portrait(member)
    palette = member.call("GET", "/palette").json()
    assert (palette["source"], palette["undertone"], palette["lightness"]) == ("manual", "cool", 40)


def test_size_advice_uses_the_profile_and_offered_sizes(client: TestClient) -> None:
    member = Member(client)
    empty = member.call("GET", "/size-recommendation", params={"product_id": "sample-001"})
    assert empty.json()["recommended_size"] is None
    member.allow_photos(chest_cm=94, waist_cm=76, hips_cm=100)
    sized = member.call("GET", "/size-recommendation", params={"product_id": "sample-001"})
    assert sized.json()["recommended_size"] == "M"
