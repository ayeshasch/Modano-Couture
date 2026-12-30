// components/auth/SignInForm.tsx
"use client";

import { useState, FormEvent, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { Eye, EyeOff, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/useToast";
import { ToastContainer } from "../common/Toast";
import { getFirebaseAuth } from "@/lib/firebase";
import { getAuthErrorMessage } from "@/lib/authErrors";
import { useArrivalStore } from "@/store/arrival.store";
import { useAuthStore } from "@/store/auth.store";

function validate(email: string, password: string) {
    if (!email) return { field: "email", msg: "Email is required." };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { field: "email", msg: "Enter a valid email." };
    if (!password) return { field: "password", msg: "Password is required." };
    if (password.length < 6) return { field: "password", msg: "At least 6 characters." };
    return null;
}

export default function SignInForm() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPass, setShowPass] = useState(false);
    const [loading, setLoading] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const { toasts, toast, remove } = useToast();
    const router = useRouter();
    const status = useAuthStore((state) => state.status);
    const sending = useRef(false);
    const ended = useAuthStore((state) => state.error);

    useEffect(() => {
        // While the form is being sent, the greeting leads the way instead.
        if (status === "authenticated" && !sending.current) {
            router.replace("/dashboard");
        }
    }, [status, router]);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setFieldErrors({});
        const err = validate(email.trim(), password);
        if (err) { setFieldErrors({ [err.field]: err.msg }); return; }
        setLoading(true);
        sending.current = true;
        try {
            const credential = await signInWithEmailAndPassword(
                getFirebaseAuth(),
                email.trim(),
                password,
            );
            useAuthStore.getState().setUser(credential.user);
            useArrivalStore.getState().begin();
        } catch (error) {
            sending.current = false;
            toast(getAuthErrorMessage(error), "error");
        } finally {
            setLoading(false);
        }
    }

    return (
        <>
            <ToastContainer toasts={toasts} onRemove={remove} />
            <div className="flex flex-col justify-center w-full max-w-[380px] mx-auto px-2 py-12">

                <div className="mb-9">
                    <h2 className="font-serif text-[44px] italic leading-[1.02] tracking-[-0.03em]">
                        Welcome back
                    </h2>
                    <p className="mt-2 text-[15px] text-stone-600 leading-relaxed">
                        Your style profile is waiting for you.
                    </p>
                    {ended && (
                        <p role="status" className="mt-4 rounded-xl bg-[#EFECE4] px-4 py-3 text-[14px] text-[#181917]">
                            {ended}
                        </p>
                    )}
                </div>

                <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                    <Field
                        label="Email"
                        error={fieldErrors.email}
                        input={
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="murtaza@modano.com"
                                autoComplete="email"
                                aria-label="Email"
                                className={inputCls(!!fieldErrors.email)}
                            />
                        }
                    />

                    <Field
                        label="Password"
                        error={fieldErrors.password}
                        labelRight={
                            <Link href="/forgot-password" className="text-[13px] font-medium text-[#5C6B52] hover:text-[#5C6B52] transition-colors">
                                Forgot?
                            </Link>
                        }
                        input={
                            <div className="relative">
                                <input
                                    type={showPass ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    autoComplete="current-password"
                                aria-label="Password"
                                    className={inputCls(!!fieldErrors.password) + " pr-10"}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPass((p) => !p)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-600 hover:text-stone-500 transition-colors"
                                    tabIndex={-1}
                                >
                                    {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                                </button>
                            </div>
                        }
                    />

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-full min-h-12 text-[16px] font-medium text-white transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed mt-1 cursor-pointer hover:brightness-125 bg-[#181917]"
                    >
                        {loading ? (
                            <span className="flex items-center gap-2">
                                <Spinner /> Signing in…
                            </span>
                        ) : (
                            <>Sign in <ArrowRight size={14} /></>
                        )}
                    </button>
                </form>

                <p className="text-center text-[14px] text-stone-600 mt-6">
                    No account?{" "}
                    <Link href="/sign-up" className="font-semibold text-stone-800 hover:text-stone-900 transition-colors">
                        Create one free
                    </Link>
                </p>
            </div>
        </>
    );
}

function Field({
    label, error, labelRight, input,
}: {
    label: string; error?: string; labelRight?: React.ReactNode; input: React.ReactNode;
}) {
    return (
        <div>
            <div className="flex items-center justify-between mb-1.5">
                <label className="text-[14px] font-medium text-stone-700 ">{label}</label>
                {labelRight}
            </div>
            {input}
            {error && (
                <p className="mt-1.5 flex items-center gap-1 text-[13px] text-red-700">
                    <span className="w-1 h-1 rounded-full bg-red-400 inline-block" />
                    {error}
                </p>
            )}
        </div>
    );
}

const inputCls = (hasError: boolean) =>
    `w-full px-3.5 py-2.5 text-[16px] bg-white border rounded-xl outline-none transition-all duration-150 placeholder:text-stone-500 text-stone-800
  ${hasError
        ? "border-red-300 ring-2 ring-red-100"
        : "border-stone-200 hover:border-stone-300 focus:border-[#8E9E7F] focus:ring-2 focus:ring-[#8E9E7F]/10"
    }`;

function Spinner() {
    return (
        <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="white" strokeWidth="3" />
            <path className="opacity-75" fill="white" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 000 16v-4l-3 3 3 3v-4a8 8 0 01-8-8z" />
        </svg>
    );
}
