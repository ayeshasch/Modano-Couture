"use client";

import { useId, type ReactNode } from "react";
import { motion } from "framer-motion";
import { settle } from "@/lib/motion";

/** Tabs and either-or choices. The dark ground slides to the chosen one. */
export default function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  small = false,
}: {
  label: string;
  options: { id: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  small?: boolean;
}) {
  const id = useId();
  return (
    <div role="group" aria-label={label} className="flex max-w-full gap-0.5 overflow-x-auto">
      {options.map((option) => {
        const active = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.id)}
            className={`relative shrink-0 cursor-pointer whitespace-nowrap rounded-full transition-colors duration-300 ${
              small ? "min-h-9 px-3.5 text-[14px]" : "min-h-11 px-5 text-[15px]"
            } ${active ? "text-white" : "text-ink-2 hover:text-ink"}`}
          >
            {active && (
              <motion.span layoutId={id} className="absolute inset-0 rounded-full bg-fill" transition={settle(0.55)} aria-hidden />
            )}
            <span className="relative inline-flex items-center gap-2">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** A choice that can be on or off, on its own or among several. */
export function Chip({
  active,
  children,
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={`inline-flex min-h-10 min-w-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 text-[14px] transition-colors duration-200 disabled:opacity-50 ${
        active ? "border-moss bg-wash font-medium text-ink" : "border-line text-ink-2 hover:border-sage hover:text-ink"
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
