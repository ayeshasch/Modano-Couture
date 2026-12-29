// components/common/Toast.tsx
"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, XCircle, AlertCircle, X } from "lucide-react";

export type ToastType = "success" | "error" | "info";

export interface ToastData {
    id: string;
    message: string;
    type: ToastType;
}

interface ToastItemProps {
    toast: ToastData;
    onRemove: (id: string) => void;
}

const CONFIG = {
    success: {
        icon: CheckCircle2,
        iconColor: "text-[#5C6B52]",
        iconBg: "bg-[#ECEDE4]",
        bar: "bg-[#8E9E7F]",
    },
    error: {
        icon: XCircle,
        iconColor: "text-[#C0524F]",
        iconBg: "bg-[#FBEAE9]",
        bar: "bg-[#E5847F]",
    },
    info: {
        icon: AlertCircle,
        iconColor: "text-[#5F605B]",
        iconBg: "bg-[#F1EFE8]",
        bar: "bg-[#B4B2A9]",
    },
};

function ToastItem({ toast, onRemove }: ToastItemProps) {
    const [stage, setStage] = useState<"enter" | "shown" | "exit">("enter");
    const cfg = CONFIG[toast.type];
    const Icon = cfg.icon;

    useEffect(() => {
        const showTimer = setTimeout(() => setStage("shown"), 20);
        const lifeTimer = setTimeout(() => {
            setStage("exit");
            setTimeout(() => onRemove(toast.id), 250);
        }, 3500);
        return () => { clearTimeout(showTimer); clearTimeout(lifeTimer); };
    }, []);

    const close = () => {
        setStage("exit");
        setTimeout(() => onRemove(toast.id), 250);
    };

    return (
        <div
            className={
                "relative flex items-start gap-3 bg-white border border-[#E2DED4] rounded-2xl pl-3.5 pr-4 py-3.5 shadow-[0_8px_24px_rgba(0,0,0,0.08)] min-w-[300px] max-w-[360px] overflow-hidden transition-all duration-300 ease-out " +
                (stage === "enter"
                    ? "opacity-0 translate-x-4 scale-95"
                    : stage === "exit"
                        ? "opacity-0 translate-x-3 scale-95"
                        : "opacity-100 translate-x-0 scale-100")
            }
        >
            <span className={"absolute left-0 top-0 h-full w-1 " + cfg.bar} />

            <div className={"flex h-7 w-7 items-center justify-center rounded-full shrink-0 " + cfg.iconBg}>
                <Icon size={14} className={cfg.iconColor} strokeWidth={2.25} />
            </div>

            <p className="text-[13px] text-[#181917] flex-1 leading-snug pt-0.5">{toast.message}</p>

            <button
                onClick={close}
                aria-label="Dismiss"
                className="text-[#B4B2A9] hover:text-[#5F605B] transition-colors mt-1 shrink-0"
            >
                <X size={13} />
            </button>

            <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F1EFE8] overflow-hidden">
                <div
                    className={"h-full " + cfg.bar}
                    style={{
                        animation: stage === "shown" ? "toast-progress 3.5s linear forwards" : "none",
                        width: stage === "shown" ? undefined : "100%",
                    }}
                />
            </div>

            <style jsx>{`
                @keyframes toast-progress {
                    from { width: 100%; }
                    to { width: 0%; }
                }
            `}</style>
        </div>
    );
}

interface ToastContainerProps {
    toasts: ToastData[];
    onRemove: (id: string) => void;
}

export function ToastContainer({ toasts, onRemove }: ToastContainerProps) {
    return (
        <div className="fixed top-5 right-5 z-[999] flex flex-col gap-2.5">
            {toasts.map((t) => (
                <ToastItem key={t.id} toast={t} onRemove={onRemove} />
            ))}
        </div>
    );
}