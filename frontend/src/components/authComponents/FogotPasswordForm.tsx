// components/auth/ForgotPasswordForm.tsx
"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/useToast";
import { ToastContainer } from "../common/Toast";

import { sendPasswordResetEmail } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";
import { getAuthErrorMessage } from "@/lib/authErrors";

export default function ForgotPasswordForm() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState("");
    const { toasts, toast, remove } = useToast();

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setError("");
        if (!email) { setError("Email is required."); return; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError("Enter a valid email."); return; }
        setLoading(true);
        try {
            await sendPasswordResetEmail(getFirebaseAuth(), email.trim());
            setSent(true);
        } catch (error) {
            const message = getAuthErrorMessage(error, "Could not send the reset email.");
            if (/not found|no account/i.test(message)) {
                setError("No account found for that email.");
            } else {
                toast(message, "error");
            }
        } finally {
            setLoading(false);
        }
    }

    async function handleResend() {
        setLoading(true);
        try {
            await sendPasswordResetEmail(getFirebaseAuth(), email.trim());
            toast("Reset email sent again.", "success");
        } catch (error) {
            toast(getAuthErrorMessage(error, "Could not resend the reset email."), "error");
        } finally {
            setLoading(false);
        }
    }

    return (
        <>
            <ToastContainer toasts={toasts} onRemove={remove} />
            <div className="mx-auto flex w-full max-w-[380px] flex-col justify-center px-2 py-12">
                <Link
                    href="/sign-in#enter"
                    className="group mb-9 inline-flex min-h-11 w-fit items-center gap-2 text-[15px] text-stone-600 transition-colors hover:text-stone-900"
                >
                    <ArrowLeft size={16} strokeWidth={1.6} className="transition-transform duration-500 ease-settle group-hover:-translate-x-1" />
                    Back to sign in
                </Link>

                {!sent ? (
                    <>
                        <h1 className="font-serif text-[44px] italic leading-[1.02] tracking-[-0.03em]">Reset your password</h1>
                        <p className="mt-3 text-[15px] leading-relaxed text-stone-600">
                            Enter your email and we will send you a link to choose a new one.
                        </p>
                        <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
                            <div>
                                <label htmlFor="reset-email" className="mb-1.5 block text-[14px] font-medium text-stone-700">
                                    Email
                                </label>
                                <input
                                    id="reset-email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="murtaza@modano.com"
                                    autoComplete="email"
                                    aria-invalid={Boolean(error)}
                                    aria-describedby={error ? "reset-error" : undefined}
                                    className={`min-h-12 w-full rounded-xl border bg-white px-3.5 text-[16px] text-stone-800 outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-stone-500 focus:border-[#687253] focus:shadow-[0_0_0_3px_rgba(163,173,148,0.28)] ${error ? "border-red-300" : "border-stone-200 hover:border-stone-300"}`}
                                />
                                {error && (
                                    <p id="reset-error" role="alert" className="mt-2 text-[14px] text-red-700">
                                        {error}
                                    </p>
                                )}
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full bg-[#181917] text-[16px] font-medium text-white transition-colors duration-300 hover:bg-[#33362B] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {loading ? "Sending…" : "Send reset link"}
                            </button>
                        </form>
                    </>
                ) : (
                    <div role="status">
                        <h1 className="font-serif text-[44px] italic leading-[1.02] tracking-[-0.03em]">Check your inbox</h1>
                        <p className="mt-3 text-[15px] leading-relaxed text-stone-600">
                            If there is an account for <span className="break-words font-medium text-stone-800">{email}</span>, a
                            reset link is on its way. Open it, choose a new password, then sign in. Look in your spam folder if it
                            does not arrive within a minute.
                        </p>
                        <button
                            type="button"
                            disabled={loading}
                            onClick={() => { void handleResend(); }}
                            className="mt-7 min-h-11 cursor-pointer text-[15px] font-medium text-stone-900 underline decoration-[#A3AD94] underline-offset-4 hover:decoration-stone-900 disabled:opacity-50"
                        >
                            {loading ? "Sending…" : "Send it again"}
                        </button>
                    </div>
                )}
            </div>
        </>
    );
}
