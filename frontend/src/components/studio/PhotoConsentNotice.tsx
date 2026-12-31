"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import Button from "@/components/ui/Button";
import { ErrorNote } from "@/components/ui/States";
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
    <section aria-label="Photo permission" className="border-y border-line py-5 text-[15px] leading-relaxed text-ink-2">
      <p className="font-medium text-ink">Photo processing consent is off.</p>
      <p className="mt-1.5 max-w-[68ch]">
        Your photos stay private to your account. Your skin tone is read from the photo to suggest
        colours. When you make an AI avatar or try-on, the photo
        is sent to Google Gemini to create the picture. Turning consent off later deletes your
        photos and AI pictures.
      </p>
      <Button
        size="sm"
        className="mt-4"
        busy={saving}
        disabled={saving}
        icon={<ShieldCheck className="h-4 w-4" strokeWidth={1.6} aria-hidden />}
        onClick={() => {
          void allow();
        }}
      >
        Allow photo processing
      </Button>
      {error && <ErrorNote className="mt-3">{error}</ErrorNote>}
    </section>
  );
}
