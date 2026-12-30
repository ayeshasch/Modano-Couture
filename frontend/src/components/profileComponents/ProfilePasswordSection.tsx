"use client";
import { useState } from "react";
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from "firebase/auth";
import Button from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { ErrorNote } from "@/components/ui/States";
import { getFirebaseAuth } from "@/lib/firebase";
import { getAuthErrorMessage } from "@/lib/authErrors";

export default function ProfilePasswordSection() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");

  async function handleUpdate() {
    setError("");
    if (!current || !next) {
      setError("Enter your current and new password.");
      setStatus("error");
      return;
    }
    if (next.length < 6) {
      setError("New password must be at least 6 characters.");
      setStatus("error");
      return;
    }
    if (next !== confirm) {
      setError("The two new passwords do not match.");
      setStatus("error");
      return;
    }
    const auth = getFirebaseAuth();
    const user = auth.currentUser;
    if (!user || !user.email) {
      setError("Your session expired. Sign in again.");
      setStatus("error");
      return;
    }
    setStatus("saving");
    try {
      const credential = EmailAuthProvider.credential(user.email, current);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, next);
      setCurrent("");
      setNext("");
      setConfirm("");
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2500);
    } catch (err) {
      setError(getAuthErrorMessage(err, "Could not update your password."));
      setStatus("error");
    }
  }

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        void handleUpdate();
      }}
    >
      <Field label="Current password" htmlFor="password-current" className="sm:max-w-[calc(50%-10px)]">
        <Input id="password-current" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />
      </Field>
      <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
        <Field label="New password" htmlFor="password-new" hint="At least 6 characters.">
          <Input id="password-new" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
        </Field>
        <Field label="New password again" htmlFor="password-again">
          <Input id="password-again" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
        </Field>
      </div>
      {status === "error" && error && <ErrorNote>{error}</ErrorNote>}
      <Button type="submit" busy={status === "saving"} disabled={status === "saving"}>
        {status === "saved" ? "Updated" : status === "saving" ? "Updating…" : "Update password"}
      </Button>
    </form>
  );
}
