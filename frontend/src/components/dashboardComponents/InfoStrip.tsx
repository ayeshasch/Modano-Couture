"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { NavIcon } from "@/components/layout/nav";
import { settle } from "@/lib/motion";
import { useArrivalStore } from "@/store/arrival.store";

export type Fact = { label: string; value: string; icon: NavIcon };

/** Four facts on the open page, parted only by fine lines. */
export default function InfoStrip({ facts }: { facts: Fact[] }) {
  const still = useReducedMotion();
  const phase = useArrivalStore((state) => state.phase);
  const covered = phase === "greeting";
  return (
    <dl className="grid grid-cols-2 gap-y-8 border-b border-line pb-9 lg:grid-cols-4">
      {facts.map(({ label, value, icon: Icon }, i) => (
        <motion.div
          key={label}
          className={`flex items-start gap-4 lg:gap-6 lg:px-9 lg:first:pl-10 ${i % 2 ? "border-l border-line pl-5 sm:pl-9" : "pr-3"} ${i === 2 ? "lg:border-l lg:border-line lg:pl-9" : ""}`}
          initial={false}
          animate={covered ? { opacity: 0, y: still ? 0 : 18 } : { opacity: 1, y: 0 }}
          transition={settle(0.95, phase === "settling" ? 0.45 + (facts.length - i) * 0.09 : 0)}
        >
          <Icon className="mt-1.5 hidden h-7 w-7 shrink-0 text-ink sm:block" strokeWidth={1.4} />
          <div className="min-w-0">
            <dt className="text-[15px] text-ink-2">{label}</dt>
            <dd className="mt-1.5 font-serif text-[clamp(1.35rem,1.9vw,1.75rem)] font-bold leading-tight tracking-[-0.01em] text-ink">{value}</dd>
          </div>
        </motion.div>
      ))}
    </dl>
  );
}
