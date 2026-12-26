"use client";
import { useState } from "react";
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
    <section className="space-y-5">
      {profileError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11.5px] text-amber-800">
          {profileError} Saving is disabled until your profile loads.
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9B9690]">Couture Preferences</p>
          <span className="text-[10px] font-semibold text-[#3D5233]">{selected.size} selected</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {PREFERENCES.map(({ id, label }) => {
            const active = selected.has(id);
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => toggle(id)}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-left transition-all duration-150
                  ${active
                    ? "bg-[#f5f8f2] border-[#9CAF88]/50 text-[#1a1a18]"
                    : "bg-[#F7F5F1] border-[#e8e2d9] text-[#9B9690] hover:border-[#c8d8c0]"
                  }`}
              >
                <span className={`w-3.5 h-3.5 rounded flex-shrink-0 flex items-center justify-center border transition-colors
                  ${active ? "bg-[#3D5233] border-[#3D5233]" : "border-[#c8c0b8] bg-white"}`}>
                  {active && (
                    <svg width="7" height="5" viewBox="0 0 7 5" fill="none">
                      <path d="M1 2.5L2.8 4.2L6 1" stroke="white" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
                <span className="text-[12px] font-medium leading-tight">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2.5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9B9690]">Privacy &amp; Consent</p>

        <label className="flex items-start gap-3 rounded-xl border border-[#e8e2d9] bg-[#F7F5F1] px-3.5 py-3 cursor-pointer">
          <input
            type="checkbox"
            checked={photoConsent}
            onChange={(e) => setPhotoConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#3D5233]"
          />
          <span>
            <span className="block text-[12px] font-bold text-[#1a1a18]">Photo processing consent</span>
            <span className="block text-[10.5px] text-[#9B9690] leading-relaxed mt-0.5">
              Required before uploading a photo. Images are decoded, location/EXIF metadata is removed and files are stored privately. Turning this off deletes your stored photos.
            </span>
          </span>
        </label>

        <label className="flex items-start gap-3 rounded-xl border border-[#e8e2d9] bg-[#F7F5F1] px-3.5 py-3 cursor-pointer">
          <input
            type="checkbox"
            checked={analyticsConsent}
            onChange={(e) => setAnalyticsConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#3D5233]"
          />
          <span>
            <span className="block text-[12px] font-bold text-[#1a1a18]">Anonymous analytics consent</span>
            <span className="block text-[10.5px] text-[#9B9690] leading-relaxed mt-0.5">
              Optional. Allow aggregated usage insights to improve MODANO.
            </span>
          </span>
        </label>
      </div>

      {error && <p role="alert" className="text-[11px] text-red-500">{error}</p>}
      <button
        type="button"
        onClick={() => { void handleSave(); }}
        disabled={status === "saving" || !profile}
        className={`px-5 py-2.5 rounded-xl text-[11px] font-bold uppercase tracking-[0.14em] transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed
          ${status === "saved" ? "bg-[#3D5233] text-white" : "bg-[#1a2417] text-white hover:bg-[#3D5233]"}`}
      >
        {status === "saved" ? "Saved" : status === "saving" ? "Saving…" : "Save preferences"}
      </button>
    </section>
  );
}
