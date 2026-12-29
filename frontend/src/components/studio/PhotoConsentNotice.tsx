"use client";

import { useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { getApiErrorMessage } from "@/config/ApiConfig";
import {
  buildProfileUpdatePayload,
  saveProfile,
  type ProfileResponse,
} from "@/lib/profileApi";

/** Lets someone allow photo use on the spot instead of leaving for the profile page. */
export default function PhotoConsentNotice({
  profile,
  onAllowed,
}: {
  profile: ProfileResponse;
  onAllowed: (profile: ProfileResponse) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function allow() {
    setSaving(true);
    setError("");
    try {
      onAllowed(
        await saveProfile(
          buildProfileUpdatePayload(profile, { consent_photo_processing: true }),
        ),
      );
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not save your choice."));
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-[11.5px] leading-relaxed text-amber-900">
      <p className="font-bold">Photo processing consent is off.</p>
      <p className="mt-1">
        Your photos stay private to your account. When you make an AI avatar or try-on, the photo
        is sent to Google Gemini to create the picture. Turning consent off later deletes your
        photos and AI pictures.
      </p>
      <button
        type="button"
        onClick={() => {
          void allow();
        }}
        disabled={saving}
        className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#181917] px-3 py-2 text-[11.5px] font-semibold text-white hover:bg-[#2F312C] disabled:opacity-60"
      >
        {saving ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <ShieldCheck className="h-3.5 w-3.5" />
        )}
        Allow photo processing
      </button>
      {error && (
        <p role="alert" className="mt-2 text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
