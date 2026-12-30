"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Pause, Play } from "lucide-react";
import Film, { LOOKS, type Shot } from "@/components/landing/Film";
import { settle, sweep } from "@/lib/motion";
import { useArrivalStore } from "@/store/arrival.store";

type Scene = { kicker: string; word: string; href: string; action: string; text: string; shots: Shot[]; frame: string };

// Portraits get a narrower frame, so the outfit is seen and not only a sleeve.
const PORTRAIT = "md:w-[46%]";
const WIDE = "md:w-[59%]";

const SCENES: Scene[] = [
  { kicker: "See it on you", word: "Try it on.", href: "/try-on", action: "Try clothes on", text: "See a piece on your own photo before you choose it.", frame: PORTRAIT, shots: LOOKS.map((shot) => ({ ...shot, hold: 2000, at: "50% 5%" })) },
  { kicker: "Discover your palette", word: "Wear your colour.", href: "/color-palette", action: "Find my colours", text: "Find the shades that complement you.", frame: WIDE, shots: [{ src: "/img/scene-swatches.jpg", hold: 9000, at: "50% 56%", move: "in" }] },
  { kicker: "Pre-loved pieces", word: "Give it a second life.", href: "/thrift", action: "Open the thrift archive", text: "Buy and sell pre-loved pieces with your Modano wallet.", frame: WIDE, shots: [{ src: "/img/scene-rail.jpg", hold: 9000, at: "50% 48%", move: "in" }] },
  { kicker: "Bespoke tailoring", word: "Have it made.", href: "/tailor", action: "Go to the tailor", text: "Sketch a design and send it with your measurements.", frame: WIDE, shots: [{ src: "/img/scene-tailor.jpg", hold: 9000, at: "50% 40%", move: "out" }] },
];
const SECONDS = 8;

/** Four scenes, each leading somewhere. The picture and the words share one ground. */
export default function StudioHero() {
  const still = useReducedMotion();
  const phase = useArrivalStore((state) => state.phase);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const covered = phase === "greeting";
  const stopped = paused || Boolean(still) || phase !== "idle";
  const scene = SCENES[index];
  // On a phone the greeting flies across the picture, so the picture waits for it to land.
  const narrow = phase !== "idle" && window.innerWidth < 768;

  useEffect(() => {
    if (stopped) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % SCENES.length), SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [index, stopped]);

  // One line after another, as the ground is uncovered from right to left.
  const line = (order: number) => ({
    initial: still ? false : { opacity: 0, y: 22 },
    animate: covered ? { opacity: 0, y: 22 } : { opacity: 1, y: 0 },
    transition: settle(0.95, (phase === "settling" ? 0.7 : 0.25) + order * 0.07),
  });

  return (
    <section aria-roledescription="carousel" aria-label="What you can do with Modano">
      <div className="relative isolate flex min-h-[31rem] overflow-hidden rounded-[20px] bg-hero md:h-[clamp(20rem,50svh,30rem)] md:min-h-0">
        <motion.div
          className="absolute inset-0"
          initial={false}
          animate={still ? {} : { scale: covered ? 1.07 : 1, opacity: covered && narrow ? 0 : 1 }}
          transition={{ scale: sweep(1.7), opacity: { duration: 0.7, delay: narrow ? 0.95 : 0 } }}
        >
          <AnimatePresence initial={false}>
            <motion.div
              key={scene.word}
              className={`hero-melt absolute inset-x-0 top-0 h-[53%] overflow-hidden md:left-auto md:right-0 md:h-full ${scene.frame}`}
              initial={still ? false : { opacity: 0, x: 48 }}
              animate={{ opacity: 1, x: 0 }}
              exit={still ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, x: -28 }}
              transition={sweep(1.15)}
            >
              <div className="absolute inset-0 dark:brightness-[0.7]">
                <Film shots={scene.shots} playing={!stopped} sizes="(min-width:768px) 60vw, 100vw" />
              </div>
            </motion.div>
          </AnimatePresence>
        </motion.div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={scene.word}
            aria-live={paused ? "polite" : "off"}
            className="relative z-10 flex w-full flex-col items-start justify-end px-6 pb-7 md:justify-center md:px-10 md:pb-0 lg:px-12"
            exit={still ? undefined : { opacity: 0, transition: { duration: 0.35 } }}
          >
            <motion.p {...line(0)} className="text-[12.5px] uppercase tracking-[0.26em] text-ink">
              {scene.kicker}
            </motion.p>
            <motion.h2
              {...line(1)}
              className="mt-[clamp(0.75rem,3.4svh,2.25rem)] font-serif text-[clamp(2.2rem,5.3vw,5.6rem)] italic leading-[0.98] tracking-[-0.03em] text-ink"
            >
              {scene.word}
            </motion.h2>
            <motion.p {...line(2)} className="mt-[clamp(0.6rem,1.9svh,1.25rem)] max-w-[36ch] text-[16px] leading-relaxed text-ink md:text-[17.5px]">
              {scene.text}
            </motion.p>
            <motion.div {...line(3)} className="mt-[clamp(1rem,2.8svh,1.75rem)]">
              <Link
                href={scene.href}
                className="group inline-flex min-h-12 items-center gap-6 rounded-xl bg-fill px-6 text-[16px] text-white transition-colors duration-300 hover:bg-fill-hover"
              >
                {scene.action}
                <ArrowRight className="h-[18px] w-[18px] transition-transform duration-500 ease-settle group-hover:translate-x-1" strokeWidth={1.5} aria-hidden />
              </Link>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      <motion.div className="mt-1 flex h-11 items-center justify-end gap-2" initial={false} animate={{ opacity: covered ? 0 : 1 }} transition={{ duration: 0.6, delay: covered ? 0 : 0.7 }}>
        {SCENES.map((item, i) => (
          <button
            key={item.word}
            type="button"
            aria-label={`Show: ${item.word}`}
            aria-current={i === index}
            onClick={() => setIndex(i)}
            className="group relative h-11 w-10 cursor-pointer sm:w-12"
          >
            <span className="absolute inset-x-0 top-1/2 h-[2px] rounded-full bg-line transition-colors group-hover:bg-ink-3" />
            {i === index && (
              <motion.span
                key={`${index}-${stopped}`}
                className="absolute inset-x-0 top-1/2 h-[2px] origin-left rounded-full bg-ink"
                initial={{ scaleX: stopped ? 1 : 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: stopped ? 0 : SECONDS, ease: "linear" }}
              />
            )}
          </button>
        ))}
        {!still && (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play the moving pictures" : "Pause the moving pictures"}
            className="-mr-3 flex h-11 w-11 cursor-pointer items-center justify-center text-ink-2 transition-colors hover:text-ink"
          >
            {paused ? <Play className="h-4 w-4" strokeWidth={1.5} /> : <Pause className="h-4 w-4" strokeWidth={1.5} />}
          </button>
        )}
      </motion.div>
    </section>
  );
}
