"use client";
import { useState } from "react";
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from "firebase/auth";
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
      setError("Passwords don't match — check and retry.");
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

  const fieldCls = (err?: boolean) =>
    `w-full px-3.5 py-2.5 rounded-xl border bg-[#F7F5F0] text-[13px] text-[#181917] outline-none transition-colors focus:border-[#181917] ${err ? "border-red-300" : "border-[#E2DED4]"}`;

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-[10px] font-semibold text-[#6C6D68] mb-1.5">Current Password</label>
        <input type="password" value={current} placeholder="••••••••" onChange={(e) => setCurrent(e.target.value)} className={fieldCls()} autoComplete="current-password" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-[10px] font-semibold text-[#6C6D68] mb-1.5">New Password</label>
          <input type="password" value={next} placeholder="••••••••" onChange={(e) => setNext(e.target.value)} className={fieldCls()} autoComplete="new-password" />
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-[#6C6D68] mb-1.5">Confirm Password</label>
          <input type="password" value={confirm} placeholder="••••••••" onChange={(e) => setConfirm(e.target.value)} className={fieldCls(status === "error")} autoComplete="new-password" />
        </div>
      </div>
      {status === "error" && <p className="text-[11px] text-red-500">{error || "Passwords don't match — check and retry."}</p>}
      <button
        type="button"
        onClick={() => { void handleUpdate(); }}
        disabled={status === "saving"}
        className={`px-5 py-2.5 rounded-xl text-[11px] font-bold transition-all duration-200 disabled:opacity-60
          ${status === "saved" ? "bg-[#181917] text-white"
            : status === "error" ? "bg-red-50 border border-red-200 text-red-500"
            : "bg-[#181917] text-white hover:bg-[#181917]"}`}
      >
        {status === "saved" ? "Updated" : status === "saving" ? "Updating…" : status === "error" ? "Check passwords" : "Update password"}
      </button>
    </div>
  );
}
