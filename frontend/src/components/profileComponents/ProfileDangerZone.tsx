"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import { ErrorNote } from "@/components/ui/States";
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
    <section aria-labelledby="danger-zone-title" className="mt-14 border-t border-danger-line pt-7">
      <h2 id="danger-zone-title" className="text-[17px] font-medium text-danger">
        Delete your account
      </h2>
      <p className="mt-2 max-w-[72ch] text-[15px] leading-relaxed text-ink-2">
        Permanently delete your account, style profile, uploaded photos, garment images, seller product listings, thrift
        listings and photo metadata. Legally required financial records are retained only in anonymised form. This cannot be
        undone.
      </p>
      {!confirming ? (
        <Button look="danger" className="mt-5" onClick={() => setConfirming(true)} disabled={busy}>
          Delete account
        </Button>
      ) : (
        <div className="reveal mt-5 rounded-2xl bg-danger-wash p-5">
          <p className="text-[15.5px] text-ink">Delete your account and all stored photos permanently?</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button look="outline" onClick={() => setConfirming(false)} disabled={busy}>
              Cancel
            </Button>
            <Button
              look="destroy"
              onClick={() => {
                void handleDelete();
              }}
              busy={busy}
              disabled={busy}
            >
              {busy ? "Deleting…" : "Delete my account permanently"}
            </Button>
          </div>
        </div>
      )}
      {error && <ErrorNote className="mt-4">{error}</ErrorNote>}
    </section>
  );
}
