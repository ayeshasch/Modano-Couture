import type { Transition } from "framer-motion";

/** The two movements used everywhere: small things settle, large surfaces sweep. */
export const SETTLE = [0.19, 1, 0.22, 1] as const;
export const SWEEP = [0.7, 0, 0.2, 1] as const;

export const settle = (duration = 0.8, delay = 0): Transition => ({ duration, delay, ease: SETTLE });
export const sweep = (duration = 1.1, delay = 0): Transition => ({ duration, delay, ease: SWEEP });
