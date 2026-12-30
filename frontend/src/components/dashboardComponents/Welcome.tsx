"use client";

import { useReducedMotion } from "framer-motion";
import { useArrivalStore } from "@/store/arrival.store";

/** Where the greeting lands. It stays unseen until the flying words sit exactly on it. */
export default function Welcome({ name }: { name: string }) {
  const still = useReducedMotion();
  const phase = useArrivalStore((state) => state.phase);
  const waiting = phase === "greeting" || (phase === "settling" && !still);
  return (
    <h1
      aria-label={`Welcome, ${name}.`}
      className="font-serif text-[clamp(2.4rem,4vw,3.75rem)] leading-none tracking-[-0.03em] text-ink"
      style={{ opacity: waiting ? 0 : 1, fontStyle: "normal", letterSpacing: "-0.03em" }}
    >
      <span data-welcome-word className="inline-block whitespace-pre">Welcome, </span>
      <span data-welcome-name className="inline-block italic">{name}.</span>
    </h1>
  );
}
