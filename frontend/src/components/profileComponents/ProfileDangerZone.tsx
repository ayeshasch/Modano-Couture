"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getApiErrorMessage } from "@/config/ApiConfig";
import { deleteAccount } from "@/lib/accountApi";
import { useAuthStore } from "@/store/auth.store";

export default function ProfileDangerZone() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    setError("");
    setBusy(true);
    try {
      await deleteAccount();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not delete your account."));
      setBusy(false);
      return;
    }

    try {
      await useAuthStore.getState().signOut();
    } catch {
      // The backend account is already gone; clear local session regardless.
      useAuthStore.getState().clearAuth();
    }
    router.replace("/sign-in");
  }

  return (
    <section
      aria-labelledby="danger-zone-title"
      className="mt-5 rounded-xl border border-red-200 bg-red-50/50 p-4"
    >
      <p
        id="danger-zone-title"
        className="text-[10px] font-semibold uppercase tracking-[0.22em] text-red-500"
      >
        Danger zone
      </p>
      <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#6A6A66]">
        Permanently delete your account, style profile, uploaded photos, garment images, seller product listings, thrift listings and photo metadata.
        Legally required financial records, once ledger features ship, are retained only in
        anonymised form. This cannot be undone.
      </p>

      {!confirming ? (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          disabled={busy}
          className="mt-3 rounded-xl border border-red-200 bg-white px-4 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60"
        >
          Delete account
        </button>
      ) : (
        <div className="mt-3 rounded-xl border border-red-200 bg-white p-3.5">
          <p className="text-[11.5px] font-semibold text-[#1a1a18]">
            Delete your account and all stored photos permanently?
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={busy}
              className="rounded-xl border border-[#E7E3DC] bg-white px-4 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#6A6A66] transition-colors hover:bg-[#F7F5F1] disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => { void handleDelete(); }}
              disabled={busy}
              className="rounded-xl bg-red-600 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-red-700 disabled:opacity-60"
            >
              {busy ? "Deleting…" : "Delete my account permanently"}
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2.5 text-[11px] text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}
