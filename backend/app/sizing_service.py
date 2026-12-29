"""Size-chart data model and deterministic matching engine (T4.1 & T4.2)."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel

FitType = Literal["slim", "regular", "relaxed"]

# Size charts in cm: (chest_min, chest_max, waist_min, waist_max, hips_min, hips_max)
_SIZE_CHARTS: dict[str, dict[str, tuple[float, float, float, float, float, float]]] = {
    "generic": {
        "XS": (78, 84, 60, 66, 84, 90),
        "S": (84, 90, 66, 72, 90, 96),
        "M": (90, 98, 72, 80, 96, 104),
        "L": (98, 106, 80, 88, 104, 112),
        "XL": (106, 116, 88, 98, 112, 122),
        "XXL": (116, 126, 98, 108, 122, 132),
    },
    "khaadi": {
        "XS": (80, 85, 62, 67, 86, 91),
        "S": (85, 91, 67, 73, 91, 97),
        "M": (91, 99, 73, 81, 97, 105),
        "L": (99, 107, 81, 89, 105, 113),
        "XL": (107, 117, 89, 99, 113, 123),
    },
    "sapphire": {
        "XS": (79, 84, 61, 66, 85, 90),
        "S": (84, 90, 66, 72, 90, 96),
        "M": (90, 97, 72, 79, 96, 103),
        "L": (97, 105, 79, 87, 103, 111),
        "XL": (105, 115, 87, 97, 111, 121),
    },
    "outfitters": {
        "XS": (82, 87, 64, 69, 86, 92),
        "S": (87, 93, 69, 75, 92, 98),
        "M": (93, 101, 75, 83, 98, 106),
        "L": (101, 109, 83, 91, 106, 114),
        "XL": (109, 119, 91, 101, 114, 124),
    },
}


class RankedSize(BaseModel):
    size: str
    score: float


class SizeRecommendationResponse(BaseModel):
    brand: str
    category: str
    fit_type: FitType
    recommended_size: str
    ranked_sizes: list[RankedSize]
    fit_note: str
    confidence: float
    missing_measurements: list[str]


def recommend_size(
    *,
    chest_cm: float | None = None,
    waist_cm: float | None = None,
    hips_cm: float | None = None,
    brand: str = "generic",
    category: str = "Tops",
    fit_type: FitType = "regular",
) -> SizeRecommendationResponse:
    chart_key = brand.strip().lower()
    chart = _SIZE_CHARTS.get(chart_key, _SIZE_CHARTS["generic"])

    missing: list[str] = []
    if chest_cm is None:
        missing.append("chest_cm")
    if waist_cm is None:
        missing.append("waist_cm")
    if hips_cm is None:
        missing.append("hips_cm")

    if len(missing) == 3:
        return SizeRecommendationResponse(
            brand=brand,
            category=category,
            fit_type=fit_type,
            recommended_size="M",
            ranked_sizes=[RankedSize(size=s, score=0.5) for s in chart],
            fit_note="Add chest, waist, or hip measurements in your profile for an accurate size match.",
            confidence=0.2,
            missing_measurements=missing,
        )

    fit_offset = -1.5 if fit_type == "slim" else (1.5 if fit_type == "relaxed" else 0.0)
    scored: list[RankedSize] = []

    for size_name, (c_min, c_max, w_min, w_max, h_min, h_max) in chart.items():
        penalties: list[float] = []
        if chest_cm is not None:
            c_mid = (c_min + c_max) / 2.0 + fit_offset
            penalties.append(abs(chest_cm - c_mid) / ((c_max - c_min) / 2.0))
        if waist_cm is not None:
            w_mid = (w_min + w_max) / 2.0 + fit_offset
            penalties.append(abs(waist_cm - w_mid) / ((w_max - w_min) / 2.0))
        if hips_cm is not None:
            h_mid = (h_min + h_max) / 2.0 + fit_offset
            penalties.append(abs(hips_cm - h_mid) / ((h_max - h_min) / 2.0))

        avg_penalty = sum(penalties) / len(penalties)
        score = round(max(0.0, 1.0 - min(avg_penalty, 2.0) * 0.45), 3)
        scored.append(RankedSize(size=size_name, score=score))

    scored.sort(key=lambda r: -r.score)
    best = scored[0]
    second = scored[1] if len(scored) > 1 else None
    confidence = round(max(0.4, 1.0 - len(missing) * 0.15) * best.score, 2)

    if second and abs(best.score - second.score) < 0.08:
        fit_note = f"Between {best.size} and {second.size}; size up for a {fit_type} fit."
    else:
        fit_note = f"Size {best.size} is the closest match for a {fit_type} fit."

    return SizeRecommendationResponse(
        brand=brand,
        category=category,
        fit_type=fit_type,
        recommended_size=best.size,
        ranked_sizes=scored,
        fit_note=fit_note,
        confidence=confidence,
        missing_measurements=missing,
    )
