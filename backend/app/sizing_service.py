"""Size matching against one general body-measurement chart (T4.1 & T4.2).

The chart is a general guide written for this project. It is not any brand's
official chart, and responses say so.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel

FitType = Literal["slim", "regular", "relaxed"]
Range = tuple[float, float]

CHART_NOTE = "Based on a general size guide, not a brand's official chart."

# Body measurements in cm.
_LETTER_CHART: dict[str, dict[str, Range]] = {
    "XS": {"chest": (78, 84), "waist": (60, 66), "hips": (84, 90)},
    "S": {"chest": (84, 90), "waist": (66, 72), "hips": (90, 96)},
    "M": {"chest": (90, 98), "waist": (72, 80), "hips": (96, 104)},
    "L": {"chest": (98, 106), "waist": (80, 88), "hips": (104, 112)},
    "XL": {"chest": (106, 116), "waist": (88, 98), "hips": (112, 122)},
    "XXL": {"chest": (116, 126), "waist": (98, 108), "hips": (122, 132)},
}
# Trouser sizes are the waist in inches.
_WAIST_CHART: dict[str, dict[str, Range]] = {
    str(inch): {"waist": ((inch - 1) * 2.54, (inch + 1) * 2.54)} for inch in range(24, 46, 2)
}
# Which measurements decide the size, and how much each one counts.
_WEIGHTS: dict[str, dict[str, float]] = {
    "upper": {"chest": 0.7, "waist": 0.3},
    "lower": {"waist": 0.6, "hips": 0.4},
    "full": {"chest": 0.4, "waist": 0.3, "hips": 0.3},
}
_AREA = {
    "Bottoms": "lower",
    **dict.fromkeys(("Dresses", "Co-ords", "Kurta & Shalwar", "Formal"), "full"),
}
# A relaxed fit needs room, so it is matched as if the body were a little larger.
_EASE_CM = {"slim": -2.0, "regular": 0.0, "relaxed": 4.0}


class RankedSize(BaseModel):
    size: str
    score: float


class SizeRecommendationResponse(BaseModel):
    category: str
    fit_type: FitType
    recommended_size: str | None
    ranked_sizes: list[RankedSize]
    fit_note: str
    chart_note: str = CHART_NOTE
    confidence: float
    missing_measurements: list[str]


def recommend_size(
    *,
    chest_cm: float | None = None,
    waist_cm: float | None = None,
    hips_cm: float | None = None,
    category: str = "Tops",
    fit_type: FitType = "regular",
    available_sizes: list[str] | None = None,
) -> SizeRecommendationResponse:
    def answer(size: str | None, ranked: list[RankedSize], note: str, confidence: float):
        return SizeRecommendationResponse(
            category=category,
            fit_type=fit_type,
            recommended_size=size,
            ranked_sizes=ranked,
            fit_note=note,
            confidence=confidence,
            missing_measurements=missing,
        )

    missing: list[str] = []
    if available_sizes == ["One Size"]:
        return answer("One Size", [], "This item comes in one size.", 1.0)

    numeric = bool(available_sizes) and all(s.isdigit() for s in available_sizes or [])
    chart = _WAIST_CHART if numeric else _LETTER_CHART
    weights = {"waist": 1.0} if numeric else _WEIGHTS[_AREA.get(category, "upper")]
    body = {"chest": chest_cm, "waist": waist_cm, "hips": hips_cm}
    missing = [f"{part}_cm" for part in weights if body[part] is None]
    known = {part: float(body[part] or 0) for part in weights if body[part] is not None}
    if not known:
        parts = " and ".join(part.removesuffix("_cm") for part in missing)
        return answer(None, [], f"Add your {parts} measurements in your profile first.", 0.0)

    ease = _EASE_CM[fit_type]
    total = sum(weights[part] for part in known)
    distances: dict[str, float] = {}
    for size, ranges in chart.items():
        distance = 0.0
        for part, value in known.items():
            low, high = ranges[part]
            distance += weights[part] / total * abs(value + ease - (low + high) / 2) / (high - low)
        distances[size] = distance

    best_overall = min(distances, key=lambda size: distances[size])
    offered = [s for s in chart if available_sizes is None or s in available_sizes]
    if not offered:
        return answer(None, [], "There is no size guide for this item.", 0.0)
    offered.sort(key=lambda size: distances[size])
    ranked = [RankedSize(size=s, score=round(1 / (1 + distances[s]), 3)) for s in offered]
    best = offered[0]

    order = list(chart)
    if best != best_overall:
        note = f"Your closest size is {best_overall}, which this item does not come in."
        return answer(best, ranked, f"{note} {best} is the nearest offered.", 0.3)
    if distances[best] > 1:
        return answer(
            best, ranked, "Your measurements are outside this guide. Consider made to measure.", 0.2
        )
    note = f"{best} is the closest match for a {fit_type} fit."
    if len(offered) > 1 and distances[offered[1]] - distances[best] < 0.15:
        smaller, larger = sorted(offered[:2], key=order.index)
        note = f"You are between {smaller} and {larger}. {larger} will feel roomier."
    confidence = round(ranked[0].score * total / sum(weights.values()), 2)
    return answer(best, ranked, note, confidence)
