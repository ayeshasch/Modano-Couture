"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import Button from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Field";
import { SectionTitle } from "@/components/ui/Page";
import { Chip } from "@/components/ui/Segmented";
import { ErrorNote } from "@/components/ui/States";
import { getApiErrorMessage } from "@/config/ApiConfig";
import {
  buildProfileUpdatePayload,
  saveProfile,
  type ProfileResponse,
} from "@/lib/profileApi";

const PREFERENCES = [
  { id: "casual", label: "Casual Wear" },
  { id: "high-couture", label: "High Couture" },
  { id: "streetwear", label: "Streetwear" },
  { id: "avant-garde", label: "Avant-Garde" },
  { id: "resort", label: "Resort Wear" },
  { id: "tailoring", label: "Sharp Tailoring" },
];

interface ProfileCouturePreferencesProps {
  profile: ProfileResponse | null;
  profileError?: string | null;
  onSaved: (profile: ProfileResponse) => void;
}

export default function ProfileCouturePreferences({
  profile,
  profileError = null,
  onSaved,
}: ProfileCouturePreferencesProps) {
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(profile?.style_preferences ?? []),
  );
  const [photoConsent, setPhotoConsent] = useState(
    profile?.consent_photo_processing ?? false,
  );
  const [analyticsConsent, setAnalyticsConsent] = useState(
    profile?.consent_analytics ?? false,
  );
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  async function handleSave() {
    if (!profile) {
      setError(profileError || "Profile is not loaded yet. Refresh and try again.");
      setStatus("error");
      return;
    }

    setError("");
    setStatus("saving");
    try {
      const saved = await saveProfile(
        buildProfileUpdatePayload(profile, {
          style_preferences: Array.from(selected),
          consent_photo_processing: photoConsent,
          consent_analytics: analyticsConsent,
        }),
      );
      onSaved(saved);
      setStatus("saved");
      setTimeout(
        () => setStatus((current) => (current === "saved" ? "idle" : current)),
        2000,
      );
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not save your preferences."));
      setStatus("error");
    }
  }

  return (
    <div className="space-y-10">
      {profileError && (
        <p className="rounded-xl bg-notice-wash px-4 py-3 text-[15px] leading-relaxed text-notice">
          {profileError} Saving is off until your profile loads.
        </p>
      )}
      <section aria-label="Couture preferences">
        <SectionTitle plain note={`${selected.size} selected`}>
          Styles you wear
        </SectionTitle>
        <div className="flex flex-wrap gap-2.5">
          {PREFERENCES.map(({ id, label }) => (
            <Chip key={id} active={selected.has(id)} className="!min-h-11 !px-4 !text-[15px]" onClick={() => toggle(id)}>
              {selected.has(id) && <Check className="h-4 w-4 text-moss" strokeWidth={1.8} aria-hidden />}
              {label}
            </Chip>
          ))}
        </div>
      </section>

      <section aria-label="Privacy and consent">
        <SectionTitle plain>Privacy and consent</SectionTitle>
        <div className="divide-y divide-line border-y border-line">
          <div className="py-5">
            <Checkbox checked={photoConsent} onChange={setPhotoConsent}>
              Photo processing consent
              <span className="mt-1 block max-w-[68ch] text-[14.5px] text-ink-2">
                Required before uploading a photo. Images are decoded, location/EXIF metadata is removed and files are stored
                privately. Turning this off deletes your stored photos.
              </span>
            </Checkbox>
          </div>
          <div className="py-5">
            <Checkbox checked={analyticsConsent} onChange={setAnalyticsConsent}>
              Anonymous analytics consent
              <span className="mt-1 block max-w-[68ch] text-[14.5px] text-ink-2">
                Optional. Allow aggregated usage insights to improve MODANO.
              </span>
            </Checkbox>
          </div>
        </div>
      </section>

      {error && <ErrorNote>{error}</ErrorNote>}
      <Button
        onClick={() => {
          void handleSave();
        }}
        busy={status === "saving"}
        disabled={status === "saving" || !profile}
      >
        {status === "saved" ? "Saved" : status === "saving" ? "Saving…" : "Save preferences"}
      </Button>
    </div>
  );
}
