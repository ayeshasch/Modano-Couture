"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Info, TriangleAlert, X } from "lucide-react";
import { settle } from "@/lib/motion";

export type ToastType = "success" | "error" | "info";

export interface ToastData {
  id: string;
  message: string;
  type: ToastType;
}

const LOOK = {
  success: { icon: Check, colour: "text-moss" },
  error: { icon: TriangleAlert, colour: "text-danger" },
  info: { icon: Info, colour: "text-ink-2" },
};

function ToastItem({ toast, onRemove }: { toast: ToastData; onRemove: (id: string) => void }) {
  const { icon: Icon, colour } = LOOK[toast.type];
  useEffect(() => {
    const timer = setTimeout(() => onRemove(toast.id), toast.type === "error" ? 7000 : 4000);
    return () => clearTimeout(timer);
    // onRemove is a new function on every render; the timer belongs to the message.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast.id]);

  return (
    <motion.div
      role={toast.type === "error" ? "alert" : "status"}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.18 } }}
      transition={settle(0.45)}
      className="flex w-full items-start gap-3 rounded-2xl border border-line bg-surface py-3 pl-4 pr-2 text-ink shadow-[0_12px_28px_-18px_rgba(15,17,10,0.5)]"
    >
      <Icon className={`mt-[3px] h-[18px] w-[18px] shrink-0 ${colour}`} strokeWidth={1.7} aria-hidden />
      <p className="flex-1 py-px text-[15px] leading-relaxed">{toast.message}</p>
      <button
        type="button"
        onClick={() => onRemove(toast.id)}
        aria-label="Dismiss"
        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-2 hover:bg-sunken hover:text-ink"
      >
        <X className="h-4 w-4" strokeWidth={1.6} />
      </button>
    </motion.div>
  );
}

export function ToastContainer({ toasts, onRemove }: { toasts: ToastData[]; onRemove: (id: string) => void }) {
  return (
    <div className="fixed inset-x-4 top-4 z-[999] flex flex-col gap-2.5 sm:left-auto sm:w-[360px]">
      <AnimatePresence>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onRemove={onRemove} />
        ))}
      </AnimatePresence>
    </div>
  );
}
