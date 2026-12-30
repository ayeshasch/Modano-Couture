"use client";

import { motion } from "framer-motion";
import { useStill } from "@/lib/useStill";

/** A word whose letters come up one after another, like type being set. */
export default function Rise({ text, delay = 0, className = "" }: { text: string; delay?: number; className?: string }) {
  const still = useStill();
  return (
    // The padding keeps italic tails from being cut by the mask.
    <span aria-hidden className={`-mx-[0.12em] -my-[0.18em] inline-block overflow-hidden px-[0.12em] py-[0.18em] ${className}`}>
      {[...text].map((letter, i) => (
        <motion.span
          key={`${text}-${i}`}
          className="inline-block whitespace-pre"
          initial={still ? false : { y: "125%", rotate: 8 }}
          animate={{ y: 0, rotate: 0 }}
          transition={{ duration: 1.1, delay: delay + i * 0.06, ease: [0.19, 1, 0.22, 1] }}
        >
          {letter}
        </motion.span>
      ))}
    </span>
  );
}
