"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { ErrorNote } from "@/components/ui/States";
import { getApiErrorMessage } from "@/config/ApiConfig";
import { getAuthErrorMessage } from "@/lib/authErrors";
import {
  buildProfileUpdatePayload,
  saveProfile,
  type ProfileResponse,
} from "@/lib/profileApi";
import { useAuthStore } from "@/store/auth.store";

interface ProfileIdentityFormProps {
  defaultName: string;
  defaultEmail: string;
  profile: ProfileResponse | null;
  profileError?: string | null;
  onSaved: (profile: ProfileResponse) => void;
}

export default function ProfileIdentityForm({
  defaultName,
  defaultEmail,
  profile,
  profileError = null,
  onSaved,
}: ProfileIdentityFormProps) {
  const [name, setName] = useState(profile?.full_name?.trim() || defaultName);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");
  const updateDisplayName = useAuthStore((state) => state.updateDisplayName);

  async function handleSave() {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Full name must be at least 2 characters.");
      setStatus("error");
      return;
    }
    if (!profile) {
      setError(profileError || "Profile is not loaded yet. Refresh and try again.");
      setStatus("error");
      return;
    }

    setError("");
    setStatus("saving");

    let saved: ProfileResponse;
    try {
      saved = await saveProfile(
        buildProfileUpdatePayload(profile, { full_name: trimmed }),
      );
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not save your profile."));
      setStatus("error");
      return;
    }

    const savedName = saved.full_name?.trim() || trimmed;
    setName(savedName);
    onSaved(saved);
    setStatus("saved");
    setTimeout(() => setStatus((current) => (current === "saved" ? "idle" : current)), 2000);

    try {
      await updateDisplayName(savedName);
    } catch (err) {
      setError(
        `Profile saved, but your active session could not be refreshed: ${getAuthErrorMessage(
          err,
          "Please sign in again.",
        )}`,
      );
    }
  }

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        void handleSave();
      }}
    >
      {profileError && (
        <p className="rounded-xl bg-notice-wash px-4 py-3 text-[15px] leading-relaxed text-notice">
          {profileError} You can still see your name, but saving is off until your profile loads.
        </p>
      )}
      <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
        <Field label="Full name" htmlFor="profile-name">
          <Input id="profile-name" type="text" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} />
        </Field>
        <Field label="Email address" htmlFor="profile-email" hint="Email is managed by your sign-in account.">
          <Input id="profile-email" type="email" value={defaultEmail} readOnly />
        </Field>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <Button type="submit" busy={status === "saving"} disabled={status === "saving" || !profile}>
        {status === "saved" ? "Saved" : status === "saving" ? "Saving…" : "Save changes"}
      </Button>
    </form>
  );
}
