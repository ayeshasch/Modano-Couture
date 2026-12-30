// components/auth/SignUpForm.tsx
"use client";

import { useState, FormEvent, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { Eye, EyeOff, ArrowRight, Check } from "lucide-react";
import { useToast } from "@/hooks/useToast";
import { ToastContainer } from "../common/Toast";
import { getFirebaseAuth } from "@/lib/firebase";
import { getAuthErrorMessage } from "@/lib/authErrors";
import { useArrivalStore } from "@/store/arrival.store";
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
    const sending = useRef(false);

    useEffect(() => {
        // While the form is being sent, the greeting leads the way instead.
        if (status === "authenticated" && !sending.current) {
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
        sending.current = true;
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
            <div className="flex flex-col justify-center w-full max-w-[380px] mx-auto px-2 py-10">

                <div className="mb-8">

                    <h1 className="font-serif text-[44px] italic leading-[1.02] tracking-[-0.03em]">
                        Start styling<br />for free
                    </h1>
                    <p className="mt-2 text-[15px] text-stone-600 leading-relaxed">
                        Join Modano Couture AI and build your style profile.
                    </p>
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
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-600 hover:text-stone-500 transition-colors">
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
                                        <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#ECEDE4] flex items-center justify-center">
                                            <Check size={10} className="text-[#5C6B52]" strokeWidth={3} />
                                        </div>
                                    )}
                                </div>
                            }
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-full min-h-12 text-[16px] font-medium text-white transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed mt-1 hover:brightness-125 bg-[#181917]"
                    >
                        {loading ? (
                            <span className="flex items-center gap-2"><Spinner /> Creating account…</span>
                        ) : (
                            <>Create account <ArrowRight size={14} /></>
                        )}
                    </button>

                    <p className="text-[11px] text-stone-600 text-center leading-relaxed">
                        By continuing you agree to our{" "}
                        <span className="text-stone-600 underline underline-offset-2 cursor-pointer hover:text-stone-600 transition-colors">Terms</span>
                        {" "}and{" "}
                        <span className="text-stone-600 underline underline-offset-2 cursor-pointer hover:text-stone-600 transition-colors">Privacy Policy</span>
                    </p>
                </form>

                <p className="text-center text-[14px] text-stone-600 mt-5">
                    Already have an account?{" "}
                    <Link href="/sign-in#enter" className="font-semibold text-stone-800 hover:text-stone-900 transition-colors">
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
            <label className="block text-[14px] font-medium text-stone-700  mb-1.5">{label}</label>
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
