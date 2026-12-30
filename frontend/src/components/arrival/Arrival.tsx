"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { SETTLE, SWEEP } from "@/lib/motion";
import { useArrivalStore } from "@/store/arrival.store";
import { getUserFirstName, useAuthStore } from "@/store/auth.store";
import Waves from "./Waves";

/** How long the words are given to be read. The dashboard loads underneath meanwhile. */
const READ_MS = 2100;
const READ_STILL_MS = 1400;
/** The page changes only once the greeting hides it completely. */
const COVER_SECONDS = 0.55;
/** If the dashboard never appears, the greeting must not lock the person out. */
const GIVE_UP_MS = 9000;
const SETTLE_SECONDS = 1.35;

type Box = { x: number; y: number; scale: number };
type Flight = { word: Box; name: Box };

/** Where one piece of text has to go, and how much smaller it becomes, to sit on another. */
function measure(from: HTMLElement, to: HTMLElement): Box {
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  return { x: b.left - a.left, y: b.top - a.top, scale: parseFloat(getComputedStyle(to).fontSize) / parseFloat(getComputedStyle(from).fontSize) };
}

export default function Arrival() {
  const phase = useArrivalStore((state) => state.phase);
  return phase === "idle" ? null : <Greeting />;
}

function Greeting() {
  const router = useRouter();
  const still = useReducedMotion();
  const { phase, settle, finish } = useArrivalStore();
  const name = `${getUserFirstName(useAuthStore((state) => state.user))}.`;
  const wordRef = useRef<HTMLSpanElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);
  const [flight, setFlight] = useState<Flight | null>(null);
  const leaving = phase === "settling";

  // The whole ground draws back to the left along a wave, and ends as the side menu.
  const drawn = useMotionValue(0);
  const clipPath = useTransform(drawn, (t) => {
    if (t === 0) return "none";
    const w = window.innerWidth;
    const h = window.innerHeight;
    const rail = document.querySelector<HTMLElement>("[data-rail]")?.getBoundingClientRect().right ?? 0;
    const edge = (lead: number) => {
      const p = Math.min(1, Math.max(0, t * 1.28 - lead));
      return rail + (w * 1.12 - rail) * (1 - p);
    };
    const top = edge(0.28);
    const bottom = edge(0);
    const swell = w * 0.13 * Math.sin(Math.PI * Math.min(1, t * 1.05));
    return `path("M0 0 L${top} 0 C${top + swell} ${h * 0.36} ${bottom - swell} ${h * 0.62} ${bottom} ${h} L0 ${h} Z")`;
  });

  useEffect(() => {
    router.prefetch("/dashboard");
    const timer = setTimeout(() => router.replace("/dashboard"), COVER_SECONDS * 1000 + 40);
    return () => clearTimeout(timer);
  }, [router]);

  useEffect(() => {
    if (phase !== "greeting") return;
    const started = performance.now();
    let skip = false;
    let frame = 0;
    const hurry = (event: Event) => {
      if (event instanceof KeyboardEvent && !["Escape", "Enter", " "].includes(event.key)) return;
      skip = performance.now() - started > 500;
    };
    const look = () => {
      const spent = performance.now() - started;
      const word = document.querySelector<HTMLElement>("[data-welcome-word]");
      const target = document.querySelector<HTMLElement>("[data-welcome-name]");
      if (spent > GIVE_UP_MS) return finish();
      if (word && target && wordRef.current && nameRef.current && (skip || spent > (still ? READ_STILL_MS : READ_MS))) {
        window.scrollTo(0, 0);
        if (!still) {
          setFlight({ word: measure(wordRef.current, word), name: measure(nameRef.current, target) });
        }
        return settle();
      }
      frame = requestAnimationFrame(look);
    };
    frame = requestAnimationFrame(look);
    window.addEventListener("pointerdown", hurry);
    window.addEventListener("keydown", hurry);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointerdown", hurry);
      window.removeEventListener("keydown", hurry);
    };
  }, [phase, still, settle, finish]);

  useEffect(() => {
    if (!leaving) return;
    if (still) {
      const timer = setTimeout(finish, 350);
      return () => clearTimeout(timer);
    }
    const sweep = animate(drawn, 1, { duration: SETTLE_SECONDS, ease: SWEEP });
    const timer = setTimeout(finish, SETTLE_SECONDS * 1000 + 330);
    return () => {
      sweep.stop();
      clearTimeout(timer);
    };
  }, [leaving, still, drawn, finish]);

  // Long names stay on one line on any screen.
  const fontSize = `min(7.75rem, 14svh, ${(84 / (("Bonjour, ".length + name.length) * 0.43)).toFixed(2)}vw)`;
  const fly = { duration: SETTLE_SECONDS, ease: SWEEP };

  return (
    <motion.div
      role="status"
      data-testid="greeting"
      className={`fixed inset-0 z-[100] overflow-hidden ${leaving ? "pointer-events-none" : ""}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: leaving && still ? 0 : 1 }}
      transition={{ duration: still ? 0.3 : COVER_SECONDS, ease: "easeOut" }}
    >
      <span className="sr-only">{`Bonjour, ${name}`}</span>
      <motion.div
        aria-hidden
        className="absolute inset-0"
        style={{ clipPath, background: "linear-gradient(118deg, var(--dawn-deep) 0%, var(--dawn) 38%, var(--dawn) 64%, var(--dawn-deep) 100%)" }}
        animate={{ opacity: leaving && !still ? 0 : 1 }}
        transition={{ duration: 0.32, delay: leaving ? SETTLE_SECONDS - 0.08 : 0 }}
      >
        <Waves />
      </motion.div>

      <div aria-hidden className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.div
          className="flex items-center gap-[clamp(1rem,2vw,1.75rem)] text-[#FBF8EC]"
          initial={{ opacity: 0 }}
          animate={{ opacity: leaving ? 0 : 1 }}
          transition={{ duration: leaving ? 0.3 : 0.9, delay: leaving ? 0 : 0.35, ease: "easeOut" }}
        >
          <Thread from="right" />
          <span className="font-serif text-[clamp(1.6rem,2.3vw,2.4rem)] italic leading-none tracking-[-0.02em]">Modano</span>
          <Thread from="left" />
        </motion.div>

        <p
          className="my-[clamp(3.25rem,11.5svh,7.5rem)] flex whitespace-pre font-serif italic leading-none tracking-[-0.03em]"
          style={{ fontSize, color: "var(--dawn-ink)" }}
        >
          <motion.span
            ref={wordRef}
            className="relative inline-block origin-top-left"
            animate={flight ? { ...flight.word, color: "var(--ink)" } : undefined}
            transition={fly}
          >
            <motion.span className="inline-block" animate={flight ? { opacity: 0, y: "-0.22em" } : { opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: flight ? 0.36 : 0, ease: "easeIn" }}>
              <Letters text="Bonjour, " delay={0.45} />
            </motion.span>
            {/* The same word becomes the dashboard's own greeting on the way. */}
            <motion.span
              className="absolute left-0 top-0 not-italic"
              initial={{ opacity: 0, y: "0.22em" }}
              animate={flight ? { opacity: 1, y: 0 } : { opacity: 0, y: "0.22em" }}
              transition={{ duration: 0.5, delay: 0.6, ease: "easeOut" }}
            >
              Welcome,
            </motion.span>
          </motion.span>
          <motion.span
            ref={nameRef}
            className="inline-block origin-top-left"
            animate={flight ? { ...flight.name, color: "var(--ink)" } : undefined}
            transition={fly}
          >
            <Letters text={name} delay={0.85} />
          </motion.span>
        </p>

        <motion.div
          className="h-1 w-[min(20rem,46vw)] overflow-hidden rounded-full"
          style={{ background: "color-mix(in srgb, var(--dawn-ink) 20%, transparent)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: leaving ? 0 : 1 }}
          transition={{ duration: leaving ? 0.25 : 0.8, delay: leaving ? 0 : 0.6 }}
        >
          <motion.div
            className="h-full origin-left rounded-full bg-[#FBF8EC]"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: still ? 1 : 1.45, delay: still ? 0.2 : 0.6, ease: [0.45, 0, 0.3, 1] }}
          />
        </motion.div>
      </div>
    </motion.div>
  );
}

/** The fine lines on either side of the wordmark, drawn outwards from it. */
function Thread({ from }: { from: "left" | "right" }) {
  return (
    <motion.span
      className={`h-px w-[clamp(2.5rem,6vw,5rem)] ${from === "right" ? "origin-right bg-gradient-to-l" : "origin-left bg-gradient-to-r"} from-current to-transparent`}
      initial={{ scaleX: 0 }}
      animate={{ scaleX: 1 }}
      transition={{ duration: 1.2, delay: 0.5, ease: SETTLE }}
    />
  );
}

function Letters({ text, delay }: { text: string; delay: number }) {
  const still = useReducedMotion();
  return (
    <span className="inline-block">
      {[...text].map((letter, i) => (
        <motion.span
          key={i}
          className="inline-block whitespace-pre"
          initial={still ? false : { opacity: 0, y: "0.28em" }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.95, delay: delay + i * 0.04, ease: SETTLE }}
        >
          {letter}
        </motion.span>
      ))}
    </span>
  );
}
