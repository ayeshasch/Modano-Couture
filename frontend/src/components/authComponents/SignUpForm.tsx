// components/auth/SignUpForm.tsx
"use client";

import { useState, FormEvent, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { Eye, EyeOff, ArrowRight, Check } from "lucide-react";
import { useToast } from "@/hooks/useToast";
import { ToastContainer } from "../common/Toast";
import { getFirebaseAuth } from "@/lib/firebase";
import { getAuthErrorMessage } from "@/lib/authErrors";
import { useAuthStore } from "@/store/auth.store";

function validate(name: string, email: string, password: string, confirm: string) {
    if (!name.trim()) return { field: "name", msg: "Full name is required." };
    if (!email) return { field: "email", msg: "Email is required." };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { field: "email", msg: "Enter a valid email." };
    if (!password) return { field: "password", msg: "Password is required." };
    if (password.length < 6) return { field: "password", msg: "At least 6 characters." };
    if (password !== confirm) return { field: "confirm", msg: "Passwords don't match." };
    return null;
}

function passwordStrength(pw: string): { score: number; label: string; color: string } {
    if (!pw) return { score: 0, label: "", color: "" };
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    const map = [
        { score: 1, label: "Weak", color: "#EF4444" },
        { score: 2, label: "Fair", color: "#F59E0B" },
        { score: 3, label: "Good", color: "#9CAF88" },
        { score: 4, label: "Strong", color: "#3B6D11" },
    ];
    return map[score - 1] ?? { score: 0, label: "", color: "" };
}

export default function SignUpForm() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [showPass, setShowPass] = useState(false);
    const [loading, setLoading] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const { toasts, toast, remove } = useToast();
    const router = useRouter();
    const status = useAuthStore((state) => state.status);

    useEffect(() => {
        if (status === "authenticated") {
            router.replace("/dashboard");
        }
    }, [status, router]);

    const strength = passwordStrength(password);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setFieldErrors({});
        const err = validate(name, email.trim(), password, confirm);
        if (err) { setFieldErrors({ [err.field]: err.msg }); return; }
        setLoading(true);
        try {
            const auth = getFirebaseAuth();
            const credential = await createUserWithEmailAndPassword(
                auth,
                email.trim(),
                password,
            );
            const fullName = name.trim();
            await updateProfile(credential.user, { displayName: fullName });
            useAuthStore.getState().setUser(credential.user);
            toast("Account created! Redirecting…", "success");
            router.replace("/dashboard");
        } catch (error) {
            toast(getAuthErrorMessage(error), "error");
        } finally {
            setLoading(false);
        }
    }

    return (
        <>
            <ToastContainer toasts={toasts} onRemove={remove} />
            <div className="flex flex-col justify-center w-full max-w-[380px] mx-auto px-2 py-10">

                <div className="mb-8">

                    <h1 className="text-[28px] font-semibold text-stone-900 tracking-[-0.5px] leading-tight">
                        Start styling<br />for free
                    </h1>
                    <p className="mt-2 text-[13px] text-stone-400 leading-relaxed">
                        Join Modano Couture AI and build your style profile.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => toast("Google sign-up isn't configured. Use email and password.", "info")}
                    className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 border border-stone-200 rounded-xl text-[13px] font-medium text-stone-600 hover:bg-stone-50 hover:border-stone-300 transition-all duration-150 mb-5"
                >
                    <GoogleIcon />
                    Continue with Google
                </button>

                <div className="relative flex items-center gap-3 mb-5">
                    <div className="flex-1 h-px bg-stone-100" />
                    <span className="text-[11px] text-stone-300 font-medium tracking-wide uppercase">or</span>
                    <div className="flex-1 h-px bg-stone-100" />
                </div>

                <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                    <Field label="Full Name" error={fieldErrors.name}
                        input={
                            <input type="text" value={name} onChange={(e) => setName(e.target.value)}
                                placeholder="Murtaza" autoComplete="name"
                                className={inputCls(!!fieldErrors.name)} />
                        }
                    />

                    <Field label="Email" error={fieldErrors.email}
                        input={
                            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                                placeholder="murtaza@modano.com" autoComplete="email"
                                className={inputCls(!!fieldErrors.email)} />
                        }
                    />

                    <div className="grid grid-cols-2 gap-3">
                        <Field label="Password" error={fieldErrors.password}
                            input={
                                <div className="space-y-2">
                                    <div className="relative">
                                        <input
                                            type={showPass ? "text" : "password"}
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="••••••••"
                                            autoComplete="new-password"
                                            className={inputCls(!!fieldErrors.password) + " pr-10"}
                                        />
                                        <button type="button" onClick={() => setShowPass((p) => !p)} tabIndex={-1}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-300 hover:text-stone-500 transition-colors">
                                            {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                                        </button>
                                    </div>
                                    {password && (
                                        <div className="space-y-1">
                                            <div className="flex gap-1">
                                                {[1, 2, 3, 4].map((i) => (
                                                    <div key={i} className="flex-1 h-0.5 rounded-full transition-all duration-300"
                                                        style={{ background: i <= strength.score ? strength.color : "#E7E5E4" }} />
                                                ))}
                                            </div>
                                            <p className="text-[11px]" style={{ color: strength.color }}>{strength.label}</p>
                                        </div>
                                    )}
                                </div>
                            }
                        />

                        <Field label="Confirm" error={fieldErrors.confirm}
                            input={
                                <div className="relative">
                                    <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
                                        placeholder="••••••••" autoComplete="new-password"
                                        className={inputCls(!!fieldErrors.confirm) + " pr-10"} />
                                    {confirm && confirm === password && (
                                        <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#EAF3DE] flex items-center justify-center">
                                            <Check size={10} className="text-[#3B6D11]" strokeWidth={3} />
                                        </div>
                                    )}
                                </div>
                            }
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13.5px] font-semibold text-white transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed mt-1 shadow-sm shadow-[#9CAF88]/20 hover:brightness-105 bg-[#9CAF88]"
                    >
                        {loading ? (
                            <span className="flex items-center gap-2"><Spinner /> Creating account…</span>
                        ) : (
                            <>Create account <ArrowRight size={14} /></>
                        )}
                    </button>

                    <p className="text-[11px] text-stone-300 text-center leading-relaxed">
                        By continuing you agree to our{" "}
                        <span className="text-stone-400 underline underline-offset-2 cursor-pointer hover:text-stone-600 transition-colors">Terms</span>
                        {" "}and{" "}
                        <span className="text-stone-400 underline underline-offset-2 cursor-pointer hover:text-stone-600 transition-colors">Privacy Policy</span>
                    </p>
                </form>

                <p className="text-center text-[12.5px] text-stone-400 mt-5">
                    Already have an account?{" "}
                    <Link href="/sign-in" className="font-semibold text-stone-800 hover:text-stone-900 transition-colors">
                        Sign in
                    </Link>
                </p>
            </div>
        </>
    );
}

function Field({ label, error, input }: { label: string; error?: string; input: React.ReactNode }) {
    return (
        <div>
            <label className="block text-[12px] font-semibold text-stone-500 uppercase tracking-wide mb-1.5">{label}</label>
            {input}
            {error && (
                <p className="mt-1.5 flex items-center gap-1 text-[11.5px] text-red-500">
                    <span className="w-1 h-1 rounded-full bg-red-400 inline-block" />
                    {error}
                </p>
            )}
        </div>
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

function GoogleIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 20 20">
            <g fill="none">
                <path d="M18.7511 10.1944C18.7511 9.47495 18.6915 8.94995 18.5626 8.40552H10.1797V11.6527H15.1003C15.0011 12.4597 14.4654 13.675 13.2749 14.4916L13.2582 14.6003L15.9087 16.6126L16.0924 16.6305C17.7788 15.1041 18.7511 12.8583 18.7511 10.1944Z" fill="#4285F4" />
                <path d="M10.1788 18.75C12.5895 18.75 14.6133 17.9722 16.0915 16.6305L13.274 14.4916C12.5201 15.0068 11.5081 15.3666 10.1788 15.3666C7.81773 15.3666 5.81379 13.8402 5.09944 11.7305L4.99473 11.7392L2.23868 13.8295L2.20264 13.9277C3.67087 16.786 6.68674 18.75 10.1788 18.75Z" fill="#34A853" />
                <path d="M5.10014 11.7305C4.91165 11.186 4.80257 10.6027 4.80257 9.99992C4.80257 9.3971 4.91165 8.81379 5.09022 8.26935L5.08523 8.1534L2.29464 6.02954L2.20333 6.0721C1.5982 7.25823 1.25098 8.5902 1.25098 9.99992C1.25098 11.4096 1.5982 12.7415 2.20333 13.9277L5.10014 11.7305Z" fill="#FBBC05" />
                <path d="M10.1789 4.63331C11.8554 4.63331 12.9864 5.34303 13.6312 5.93612L16.1511 3.525C14.6035 2.11528 12.5895 1.25 10.1789 1.25C6.68676 1.25 3.67088 3.21387 2.20264 6.07218L5.08953 8.26943C5.81381 6.15972 7.81776 4.63331 10.1789 4.63331Z" fill="#EB4335" />
            </g>
        </svg>
    );
}