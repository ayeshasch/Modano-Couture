"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Film, { LOOKS, type Shot } from "@/components/landing/Film";
import FilmButton from "@/components/landing/FilmButton";
import Rise from "@/components/landing/Rise";

const SCENES: { word: string; href: string; action: string; text: string; shots: Shot[] }[] = [
  { word: "Try it on", href: "/try-on", action: "Try clothes on", text: "See a piece on your own photo before you choose it.", shots: LOOKS },
  { word: "Wear your colour", href: "/color-palette", action: "Find my colours", text: "Read your skin tone from a photo and shop the shades that suit it.", shots: [{ src: "/img/scene-swatches.jpg", hold: 9000, at: "45% 50%", move: "left" }] },
  { word: "Give it a second life", href: "/thrift", action: "Open the thrift archive", text: "Buy and sell pre-loved pieces with your Modano wallet.", shots: [{ src: "/img/scene-rail.jpg", hold: 9000, at: "62% 50%", move: "in" }] },
  { word: "Have it made", href: "/tailor", action: "Go to the tailor", text: "Sketch a design and send it with your measurements.", shots: [{ src: "/img/scene-tailor.jpg", hold: 9000, at: "78% 50%", move: "out" }] },
];
const SECONDS = 7;

/** The first thing a member sees: a greeting and four moving scenes, each leading somewhere. */
export default function StudioHero({ name }: { name: string }) {
  const still = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const stopped = paused || Boolean(still);
  const scene = SCENES[index];
  const greeting = new Date().getHours() < 18 ? "Bonjour" : "Bonsoir";

  useEffect(() => {
    if (stopped) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % SCENES.length), SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [index, stopped]);

  return (
    <header
      className="relative grid overflow-hidden bg-[#0F110F] text-[#F7F5F0] lg:min-h-[min(78svh,720px)] lg:grid-cols-[1.25fr_1fr]"
    >
      <div className="relative z-10 flex flex-col justify-between gap-10 px-5 py-9 sm:px-9 lg:py-12">
        <h1 aria-label={`${greeting}, ${name}`} className="font-serif italic">
          <Rise text={`${greeting},`} className="text-[clamp(3.5rem,8.5vw,8.5rem)] leading-[0.9] tracking-[-0.05em]" />
          <br />
          <Rise text={name} delay={0.35} className="text-[#E4D5B8] text-[clamp(3.5rem,8.5vw,8.5rem)] leading-[0.95] tracking-[-0.05em]" />
        </h1>

        <div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={scene.word}
              initial={still ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={still ? undefined : { opacity: 0, y: -16 }}
              transition={{ duration: 0.5, ease: [0.19, 1, 0.22, 1] }}
            >
              <p className="font-serif text-[clamp(1.9rem,3vw,2.9rem)] italic leading-tight tracking-[-0.02em]">{scene.word}</p>
              <p className="mt-1.5 max-w-[42ch] text-[15.5px] leading-relaxed">{scene.text}</p>
              <Link
                href={scene.href}
                className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#F7F5F0] px-6 text-[15px] text-[#0F110F] transition-colors hover:bg-[#E4D5B8]"
              >
                {scene.action}
              </Link>
            </motion.div>
          </AnimatePresence>

          {/* A running stitch that is sewn along while the scene lasts. */}
          <div className="mt-7 flex items-center gap-3">
            {SCENES.map((item, i) => (
              <button
                key={item.word}
                type="button"
                aria-label={`Show: ${item.word}`}
                aria-current={i === index}
                onClick={() => setIndex(i)}
                className="relative h-11 flex-1 cursor-pointer"
              >
                <span className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-[#F7F5F0]/30" />
                {i === index && (
                  <motion.span
                    key={`${index}-${stopped}`}
                    className="absolute left-0 top-1/2 block overflow-hidden border-t-2 border-dashed border-[#E4D5B8]"
                    initial={{ width: stopped ? "100%" : "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ duration: stopped ? 0 : SECONDS, ease: "linear" }}
                  />
                )}
              </button>
            ))}
            {!still && <FilmButton playing={!paused} onToggle={() => setPaused((p) => !p)} />}
          </div>
        </div>
      </div>

      <div className="relative order-first h-[46svh] lg:order-none lg:h-auto">
        <AnimatePresence initial={false}>
          <motion.div
            key={scene.word}
            className="absolute inset-0 overflow-hidden"
            initial={still ? false : { clipPath: "inset(100% 0% 0% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)", zIndex: 1 }}
            exit={{ zIndex: 0, transition: { duration: 1.2 } }}
            transition={{ duration: 1.2, ease: [0.77, 0, 0.18, 1] }}
          >
            <Film shots={scene.shots} playing={!stopped} sizes="(min-width:1024px) 45vw, 100vw" />
          </motion.div>
        </AnimatePresence>
      </div>
    </header>
  );
}
