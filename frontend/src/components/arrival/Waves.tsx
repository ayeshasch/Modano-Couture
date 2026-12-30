"use client";

import { motion, useReducedMotion } from "framer-motion";
import { SETTLE } from "@/lib/motion";

const RISE = "M0 233 C 80 215 145 178 205 138 C 300 72 395 22 515 0";
const DIVE = "M0 338 C 85 290 145 215 205 138 C 250 80 290 38 345 0";

/** Two folds of light that cross in a corner. */
function Fold({ id, className, delay }: { id: string; className: string; delay: number }) {
  const still = useReducedMotion();
  const line = (length: number) => ({
    initial: still ? false : { pathLength: 0, opacity: 0 },
    animate: { pathLength: length, opacity: 1 },
    transition: { duration: 1.9, delay, ease: SETTLE },
  });
  return (
    <motion.svg
      viewBox="0 0 520 340"
      preserveAspectRatio="xMinYMin meet"
      className={`absolute h-[clamp(200px,42vmin,460px)] w-auto overflow-visible ${className}`}
      aria-hidden
    >
      <defs>
        {/* The light gathers along the edge of each fold and fades towards the corner. */}
        <linearGradient id={`${id}-rise`} gradientUnits="userSpaceOnUse" x1="95" y1="-40" x2="176" y2="152">
          <stop offset="0" stopColor="var(--dawn-veil)" stopOpacity="0.14" />
          <stop offset="0.6" stopColor="var(--dawn-veil)" stopOpacity="0.24" />
          <stop offset="1" stopColor="var(--dawn-veil)" stopOpacity="0.52" />
        </linearGradient>
        <linearGradient id={`${id}-dive`} gradientUnits="userSpaceOnUse" x1="70" y1="40" x2="190" y2="160">
          <stop offset="0" stopColor="var(--dawn-veil)" stopOpacity="0.04" />
          <stop offset="1" stopColor="var(--dawn-veil)" stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id={`${id}-line`} gradientUnits="userSpaceOnUse" x1="0" y1="300" x2="515" y2="0">
          <stop offset="0" stopColor="var(--dawn-veil)" stopOpacity="0.25" />
          <stop offset="0.42" stopColor="#FBF9EC" stopOpacity="0.75" />
          <stop offset="1" stopColor="var(--dawn-veil)" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      <motion.g
        initial={still ? false : { opacity: 0, x: -36, y: -24 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ duration: 1.8, delay, ease: SETTLE }}
      >
        <path d={`${RISE} L0 0 Z`} fill={`url(#${id}-rise)`} />
        <path d={`${DIVE} L0 0 Z`} fill={`url(#${id}-dive)`} />
      </motion.g>
      <motion.path d={RISE} fill="none" stroke={`url(#${id}-line)`} strokeWidth="1" {...line(1)} />
      <motion.path d={DIVE} fill="none" stroke={`url(#${id}-line)`} strokeWidth="0.8" {...line(1)} />
    </motion.svg>
  );
}

export default function Waves() {
  return (
    <>
      <Fold id="fold-a" className="left-0 top-0" delay={0.1} />
      <Fold id="fold-b" className="bottom-0 right-0 rotate-180" delay={0.25} />
    </>
  );
}
