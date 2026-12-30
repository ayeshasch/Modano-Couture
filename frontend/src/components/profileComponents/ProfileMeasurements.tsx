"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { ErrorNote } from "@/components/ui/States";
import { getApiErrorMessage } from "@/config/ApiConfig";
import {
  buildProfileUpdatePayload,
  saveProfile,
  type GenderPresentation,
  type ProfileResponse,
} from "@/lib/profileApi";

const FIELDS = [
  { key: "height_value", from: "height_cm", label: "Height (cm)", min: 100, max: 230 },
  { key: "weight_value", from: "weight_kg", label: "Weight (kg)", min: 25, max: 250 },
  { key: "chest_cm", from: "chest_cm", label: "Chest or bust (cm)", min: 50, max: 180 },
  { key: "waist_cm", from: "waist_cm", label: "Waist (cm)", min: 40, max: 180 },
  { key: "hips_cm", from: "hips_cm", label: "Hips (cm)", min: 50, max: 200 },
  { key: "shoulder_cm", from: "shoulder_cm", label: "Shoulders (cm)", min: 25, max: 70 },
  { key: "inseam_cm", from: "inseam_cm", label: "Inseam (cm)", min: 40, max: 110 },
] as const;

export default function ProfileMeasurements({
  profile,
  profileError = null,
  onSaved,
}: {
  profile: ProfileResponse | null;
  profileError?: string | null;
  onSaved: (profile: ProfileResponse) => void;
}) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(FIELDS.map((f) => [f.key, profile?.[f.from]?.toString() ?? ""])),
  );
  const [cut, setCut] = useState<GenderPresentation>(profile?.gender_presentation ?? "unspecified");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!profile) {
      setError(profileError || "Your profile is not loaded yet.");
      return;
    }
    const numbers: Record<string, number | null> = {};
    for (const field of FIELDS) {
      const raw = values[field.key].trim();
      const number = raw ? Number(raw) : null;
      if (number !== null && !(number >= field.min && number <= field.max)) {
        setError(`${field.label} should be between ${field.min} and ${field.max}.`);
        return;
      }
      numbers[field.key] = number;
    }
    setSaving(true);
    setError("");
    try {
      onSaved(await saveProfile(buildProfileUpdatePayload(profile, { ...numbers, gender_presentation: cut })));
      setSaved(true);
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not save your measurements."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        void save(event);
      }}
      noValidate
      className="space-y-6"
    >
      <p className="text-[15px] leading-relaxed text-ink-2">
        Used for size advice, your avatar and tailor requests. Leave blank what you do not know.
      </p>
      <div className="grid grid-cols-2 gap-x-5 gap-y-5 xl:grid-cols-3">
        {FIELDS.map((field) => (
          <Field key={field.key} label={field.label}>
            <Input
              type="number"
              inputMode="decimal"
              step="0.1"
              value={values[field.key]}
              onChange={(event) => {
                setValues((current) => ({ ...current, [field.key]: event.target.value }));
                setSaved(false);
              }}
            />
          </Field>
        ))}
        <Field label="Usual cut">
          <Select
            value={cut}
            onChange={(event) => {
              setCut(event.target.value as GenderPresentation);
              setSaved(false);
            }}
          >
            <option value="unspecified">No preference</option>
            <option value="feminine">Women&apos;s</option>
            <option value="masculine">Men&apos;s</option>
            <option value="androgynous">Neutral</option>
          </Select>
        </Field>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <Button type="submit" busy={saving} disabled={saving || !profile}>
        {saving ? "Saving…" : saved ? "Saved" : "Save measurements"}
      </Button>
    </form>
  );
}
