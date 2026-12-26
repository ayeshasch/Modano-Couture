"use client";

import { useState } from "react";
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

  const fieldCls =
    "w-full px-3.5 py-2.5 rounded-xl border border-[#e8e2d9] bg-[#F7F5F1] text-[13px] text-[#1a1a18] outline-none transition-colors focus:border-[#3D5233] disabled:opacity-70";

  return (
    <div className="space-y-3">
      {profileError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11.5px] text-amber-800">
          {profileError} You can still view your account name, but saving is disabled until the profile loads.
        </div>
      )}
      <div>
        <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9B9690] mb-1.5">Full Name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={fieldCls}
          autoComplete="name"
          maxLength={80}
        />
      </div>
      <div>
        <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9B9690] mb-1.5">Email Address</label>
        <input type="email" value={defaultEmail} readOnly className={fieldCls} />
        <p className="mt-1 text-[10.5px] text-[#9B9690]">Email is managed by your sign-in account.</p>
      </div>
      {error && <p className="text-[11px] text-red-500">{error}</p>}
      <button
        type="button"
        onClick={() => { void handleSave(); }}
        disabled={status === "saving" || !profile}
        className={`px-5 py-2.5 rounded-xl text-[11px] font-bold uppercase tracking-[0.14em] transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed
          ${status === "saved" ? "bg-[#3D5233] text-white" : "bg-[#1a2417] text-white hover:bg-[#3D5233]"}`}
      >
        {status === "saved" ? "Saved" : status === "saving" ? "Saving…" : "Save changes"}
      </button>
    </div>
  );
}
