"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { settle } from "@/lib/motion";

/** Render inside AnimatePresence. Keeps the keyboard inside, and gives focus back on closing. */
export default function Dialog({
  label,
  onClose,
  locked = false,
  children,
}: {
  label: string;
  onClose: () => void;
  /** True while something is being paid or deleted, so it cannot be dismissed half way. */
  locked?: boolean;
  children: ReactNode;
}) {
  const still = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const latest = useRef({ onClose, locked });
  useEffect(() => {
    latest.current = { onClose, locked };
  });

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !latest.current.locked) latest.current.onClose();
      if (event.key !== "Tab" || !box.current) return;
      const stops = box.current.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), input, select, textarea");
      if (stops.length === 0) return;
      const first = stops[0];
      const last = stops[stops.length - 1];
      const at = document.activeElement;
      if (event.shiftKey ? at === first || at === box.current : at === last) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      before?.focus();
    };
  }, []);

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#12140C]/50 p-4 sm:items-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      transition={{ duration: 0.25 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !locked) onClose();
      }}
    >
      <motion.div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        initial={still ? false : { y: 18 }}
        animate={{ y: 0 }}
        transition={settle(0.5)}
        className="max-h-[90svh] w-full max-w-md overflow-y-auto rounded-[22px] bg-surface p-6 text-ink outline-none sm:p-7"
      >
        {children}
      </motion.div>
    </motion.div>,
    document.body,
  );
}
