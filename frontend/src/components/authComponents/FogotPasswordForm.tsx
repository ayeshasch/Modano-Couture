// components/auth/ForgotPasswordForm.tsx
"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Mail } from "lucide-react";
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
            <div className="flex flex-col justify-center w-full max-w-[380px] mx-auto px-2 py-12">

                <Link
                    href="/sign-in"
                    className="inline-flex items-center gap-1.5 text-[12px] font-medium text-stone-400 hover:text-stone-600 transition-colors mb-10 w-fit group"
                >
                    <ArrowLeft size={13} className="group-hover:-translate-x-0.5 transition-transform" />
                    Back to sign in
                </Link>

                {!sent ? (
                    <>
                        <div className="mb-8">
                            <div className="w-11 h-11 rounded-2xl flex items-center justify-center mb-5 bg-[#EAF3DE] border border-[#9CAF88]/30">
                                <Mail size={18} className="text-[#5C7A4E]" strokeWidth={1.75} />
                            </div>

                            <h1 className="text-[28px] font-semibold text-stone-900 tracking-[-0.5px] leading-tight">
                                Reset your<br />password
                            </h1>
                            <p className="mt-2 text-[13px] text-stone-400 leading-relaxed">
                                Enter your email and we&apos;ll send you a secure reset link right away.
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                            <div>
                                <label className="block text-[12px] font-semibold text-stone-500 uppercase tracking-wide mb-1.5">
                                    Email
                                </label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="murtaza@modano.com"
                                    autoComplete="email"
                                    className={inputCls(!!error)}
                                />
                                {error && (
                                    <p className="mt-1.5 flex items-center gap-1 text-[11.5px] text-red-500">
                                        <span className="w-1 h-1 rounded-full bg-red-400 inline-block" />
                                        {error}
                                    </p>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13.5px] font-semibold text-white transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed shadow-sm shadow-[#9CAF88]/20 hover:brightness-105 bg-[#9CAF88]"
                            >
                                {loading ? (
                                    <span className="flex items-center gap-2"><Spinner /> Sending…</span>
                                ) : (
                                    <>Send reset link <ArrowRight size={14} /></>
                                )}
                            </button>
                        </form>

                        <p className="text-center text-[12px] text-stone-300 mt-6 leading-relaxed">
                            Check your spam folder if you don&apos;t see it within a minute.
                        </p>
                    </>
                ) : (
                    <div className="flex flex-col items-center text-center">
                        <div className="relative w-16 h-16 mb-6">
                            <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-[#EAF3DE] border border-[#9CAF88]/30">
                                <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                                    <path d="M5 14l7 7L23 7" stroke="#5C7A4E" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </div>
                            <div className="absolute inset-0 rounded-2xl animate-ping opacity-20 bg-[#9CAF88]" />
                        </div>

                        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#EAF3DE] border border-[#9CAF88]/30 mb-4">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#9CAF88]" />
                            <span className="text-[11px] font-medium text-[#3B6D11] tracking-wide">Email sent</span>
                        </div>

                        <h2 className="text-[22px] font-semibold text-stone-900 tracking-tight mb-2">
                            Check your inbox
                        </h2>
                        <p className="text-[13px] text-stone-400 leading-relaxed mb-1">
                            We sent a reset link to
                        </p>
                        <p className="text-[13px] font-semibold text-stone-700 mb-6">
                            {email}
                        </p>

                        <button
                            disabled={loading}
                            onClick={() => { void handleResend(); }}
                            className="text-[12.5px] font-medium text-[#5C7A4E] hover:text-[#3B6D11] transition-colors mb-4 disabled:opacity-50"
                        >
                            Didn&apos;t get it? Resend
                        </button>

                        <div className="w-full border border-stone-100 rounded-xl p-4 bg-stone-50/50 text-left space-y-3">
                            {[
                                { step: "1", text: "Open the email from Modano Couture AI" },
                                { step: "2", text: "Click Reset Password" },
                                { step: "3", text: "Set your new password" },
                            ].map(({ step, text }) => (
                                <div key={step} className="flex items-center gap-3">
                                    <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold text-[#5C7A4E] bg-[#EAF3DE] border border-[#9CAF88]/30">
                                        {step}
                                    </div>
                                    <span className="text-[12.5px] text-stone-500">{text}</span>
                                </div>
                            ))}
                        </div>

                        <Link href="/sign-in" className="mt-6 text-[12.5px] font-semibold text-stone-800 hover:text-stone-900 transition-colors">
                            Back to sign in →
                        </Link>
                    </div>
                )}
            </div>
        </>
    );
}

const inputCls = (hasError: boolean) =>
    `w-full px-3.5 py-2.5 text-[13px] bg-white border rounded-xl outline-none transition-all duration-150 placeholder:text-stone-300 text-stone-800
  ${hasError
        ? "border-red-300 ring-2 ring-red-100"
        : "border-stone-200 hover:border-stone-300 focus:border-[#9CAF88] focus:ring-2 focus:ring-[#9CAF88]/10"
    }`;

function Spinner() {
    return (
        <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="white" strokeWidth="3" />
            <path className="opacity-75" fill="white" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 000 16v-4l-3 3 3 3v-4a8 8 0 01-8-8z" />
        </svg>
    );
}