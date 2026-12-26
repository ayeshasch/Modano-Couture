"""Profile schemas with metric storage and explicit unit normalisation."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

HeightUnit = Literal["cm", "in"]
WeightUnit = Literal["kg", "lb"]
GenderPresentation = Literal["feminine", "masculine", "androgynous", "unspecified"]


class ProfileUpdate(BaseModel):
    """Full profile upsert. Inputs may be imperial but are stored normalised to metric."""

    model_config = ConfigDict(extra="forbid")

    full_name: str | None = Field(default=None, max_length=80)
    height_value: float | None = Field(default=None, gt=0)
    height_unit: HeightUnit = "cm"
    weight_value: float | None = Field(default=None, gt=0)
    weight_unit: WeightUnit = "kg"
    chest_cm: float | None = Field(default=None, ge=50, le=200)
    waist_cm: float | None = Field(default=None, ge=40, le=200)
    hips_cm: float | None = Field(default=None, ge=50, le=220)
    shoulder_cm: float | None = Field(default=None, ge=25, le=90)
    inseam_cm: float | None = Field(default=None, ge=40, le=130)
    usual_top_size: str | None = Field(default=None, max_length=12)
    usual_bottom_size: str | None = Field(default=None, max_length=12)
    usual_shoe_size_eu: float | None = Field(default=None, ge=30, le=55)
    gender_presentation: GenderPresentation | None = None
    style_preferences: list[str] = Field(default_factory=list, max_length=20)
    default_budget_minor: int | None = Field(default=None, ge=0, le=1_000_000_000)
    consent_photo_processing: bool = False
    consent_analytics: bool = False

    @field_validator("full_name")
    @classmethod
    def strip_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if cleaned and len(cleaned) < 2:
            raise ValueError("full_name must be at least 2 characters")
        return cleaned or None

    @field_validator("usual_top_size", "usual_bottom_size")
    @classmethod
    def strip_size(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip().upper()
        return cleaned or None

    @field_validator("style_preferences")
    @classmethod
    def clean_preferences(cls, value: list[str]) -> list[str]:
        seen: list[str] = []
        for item in value:
            cleaned = item.strip().lower()
            if cleaned and len(cleaned) <= 40 and cleaned not in seen:
                seen.append(cleaned)
        return seen

    @model_validator(mode="after")
    def validate_measurements(self) -> ProfileUpdate:
        height_cm = self.height_cm
        if height_cm is not None and not 100 <= height_cm <= 250:
            raise ValueError("height must be between 100 cm and 250 cm (39-98 in)")
        weight_kg = self.weight_kg
        if weight_kg is not None and not 25 <= weight_kg <= 350:
            raise ValueError("weight must be between 25 kg and 350 kg (55-771 lb)")
        return self

    @property
    def height_cm(self) -> float | None:
        if self.height_value is None:
            return None
        if self.height_unit == "in":
            return round(self.height_value * 2.54, 2)
        return round(self.height_value, 2)

    @property
    def weight_kg(self) -> float | None:
        if self.weight_value is None:
            return None
        if self.weight_unit == "lb":
            return round(self.weight_value * 0.45359237, 2)
        return round(self.weight_value, 2)

    def normalised(self) -> dict:
        return {
            "full_name": self.full_name,
            "height_cm": self.height_cm,
            "weight_kg": self.weight_kg,
            "chest_cm": self.chest_cm,
            "waist_cm": self.waist_cm,
            "hips_cm": self.hips_cm,
            "shoulder_cm": self.shoulder_cm,
            "inseam_cm": self.inseam_cm,
            "usual_top_size": self.usual_top_size,
            "usual_bottom_size": self.usual_bottom_size,
            "usual_shoe_size_eu": self.usual_shoe_size_eu,
            "gender_presentation": self.gender_presentation,
            "style_preferences": self.style_preferences,
            "default_budget_minor": self.default_budget_minor,
            "consent_photo_processing": self.consent_photo_processing,
            "consent_analytics": self.consent_analytics,
        }


class ProfileResponse(BaseModel):
    uid: str
    email: str | None = None
    full_name: str | None = None
    height_cm: float | None = None
    weight_kg: float | None = None
    chest_cm: float | None = None
    waist_cm: float | None = None
    hips_cm: float | None = None
    shoulder_cm: float | None = None
    inseam_cm: float | None = None
    usual_top_size: str | None = None
    usual_bottom_size: str | None = None
    usual_shoe_size_eu: float | None = None
    gender_presentation: GenderPresentation | None = None
    style_preferences: list[str] = Field(default_factory=list)
    default_budget_minor: int | None = None
    consent_photo_processing: bool = False
    consent_analytics: bool = False
    created_at: datetime | None = None
    updated_at: datetime | None = None
