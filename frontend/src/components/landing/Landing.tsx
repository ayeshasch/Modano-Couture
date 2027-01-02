"use client";

import { useRef, useState, type MouseEvent, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useStill } from "@/lib/useStill";
import ColourRoom from "./ColourRoom";
import Film, { REEL } from "./Film";
import FilmButton from "./FilmButton";
import FittingRoom from "./FittingRoom";
import { PREVIEW } from "@/lib/tour";
import DemoDoor, { useOpenDemo } from "./DemoDoor";
import Rise from "./Rise";
import Rooms from "./Rooms";

const PROMISE = "Know how it looks on you before it ever leaves the hanger.".split(" ");

function Word({ progress, index, children }: { progress: MotionValue<number>; index: number; children: string }) {
  const start = index / (PROMISE.length + 2);
  const opacity = useTransform(progress, [0, start, start + 0.18, 1.01], [0.16, 0.16, 1, 1]);
  return <motion.span style={{ opacity }}>{children} </motion.span>;
}

function toForm(event: MouseEvent) {
  event.preventDefault();
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById("enter")?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
  document.querySelector<HTMLInputElement>("#enter input")?.focus({ preventScroll: true });
}

/** The public front page. It tells the Modano story and ends at the sign-in form. */
export default function Landing({ form }: { form: ReactNode }) {
  const still = useStill();
  const openDemo = useOpenDemo();
  const [paused, setPaused] = useState(false);
  const playing = !paused && !still;
  const hero = useRef<HTMLElement>(null);
  const promise = useRef<HTMLElement>(null);
  const { scrollYProgress: heroScroll } = useScroll({ target: hero, offset: ["start start", "end start"] });
  const { scrollYProgress: promiseScroll } = useScroll({ target: promise, offset: ["start 0.8", "end 0.7"] });
  const zoom = useTransform(heroScroll, [0, 1], still ? [1, 1] : [1, 1.14]);
  const drift = useTransform(heroScroll, [0, 1], still ? ["0%", "0%"] : ["0%", "-45%"]);

  return (
    <div className="bg-[#F7F5F0] text-[#181917]">
      <header className="absolute inset-x-0 top-0 z-20 text-[#F7F5F0] flex items-center justify-between px-5 py-5 sm:px-10 lg:px-16">
        <span className="font-serif text-[26px] italic tracking-[-0.02em]">Modano</span>
        <nav aria-label="Account" className="flex items-center gap-2 text-[15px]">
          {PREVIEW ? (
            <button type="button" onClick={openDemo} className="inline-flex min-h-11 items-center rounded-full bg-[#F7F5F0] px-5 text-[#0F110F] transition-colors hover:bg-[#E4D5B8]">
              Enter
            </button>
          ) : (
            <a href="#enter" onClick={toForm} className="inline-flex min-h-11 items-center rounded-full bg-[#0F110F]/55 px-5 backdrop-blur-sm transition-colors hover:bg-[#0F110F]/80">
              Sign in
            </a>
          )}
          {!PREVIEW && (
            <Link href="/sign-up" className="inline-flex min-h-11 items-center rounded-full bg-[#F7F5F0] px-5 text-[#0F110F] transition-colors hover:bg-[#E4D5B8]">
              Join
            </Link>
          )}
        </nav>
      </header>

      <section ref={hero} className="relative flex h-svh min-h-[620px] items-end overflow-hidden bg-[#0F110F] text-[#F7F5F0] lg:items-center">
        <motion.div style={{ scale: zoom }} className="hero-film absolute inset-0 origin-[60%_30%] lg:left-[44%]">
          <Film shots={REEL} playing={playing} sizes="(min-width:1024px) 58vw, 100vw" />
        </motion.div>
        <div aria-hidden className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#0F110F]/75 to-transparent" />
        <motion.div style={{ y: drift }} className="relative w-full px-5 pb-9 sm:px-10 lg:px-16 lg:pb-0 lg:pt-10">
          <h1 aria-label="Modano, à votre mesure" className="font-serif italic">
            <Rise text="Modano" className="text-[clamp(5.6rem,19vw,21rem)] leading-[0.84] tracking-[-0.06em]" />
            <br />
            <Rise
              text="à votre mesure"
              delay={0.55}
              className="mt-2 text-[clamp(1.9rem,4vw,4.25rem)] leading-none tracking-[-0.025em] text-[#E4D5B8]"
            />
          </h1>
          <p className="mt-5 max-w-[38ch] text-[17px] leading-relaxed text-[#F7F5F0] lg:mt-8">
            Made to your measure. Try clothes on your own photo, find your colours and shop the pieces that suit you.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3 text-[16px]">
            {PREVIEW ? (
              <button type="button" onClick={openDemo} className="inline-flex min-h-12 items-center rounded-full bg-[#F7F5F0] px-7 text-[#0F110F] transition-colors hover:bg-[#E4D5B8]">
                Explore the demo account
              </button>
            ) : (
              <Link href="/sign-up" className="inline-flex min-h-12 items-center rounded-full bg-[#F7F5F0] px-7 text-[#0F110F] transition-colors hover:bg-[#E4D5B8]">
                Create your account
              </Link>
            )}
            {!PREVIEW && (
              <a href="#enter" onClick={toForm} className="inline-flex min-h-12 items-center rounded-full border border-[#F7F5F0]/50 px-7 transition-colors hover:border-[#E4D5B8] hover:text-[#E4D5B8]">
                Sign in
              </a>
            )}
          </div>
        </motion.div>
        {!still && (
          <div className="absolute right-5 top-20 z-10 lg:bottom-8 lg:right-8 lg:top-auto">
            <FilmButton playing={playing} onToggle={() => setPaused((p) => !p)} />
          </div>
        )}
      </section>

      <section ref={promise} className="px-5 py-[22vh] sm:px-10 lg:px-16">
        <p className="mx-auto max-w-[17ch] font-serif text-[clamp(2.75rem,8vw,8rem)] italic leading-[1.02] tracking-[-0.035em]">
          {still
            ? PROMISE.join(" ")
            : PROMISE.map((word, i) => (
                <Word key={i} progress={promiseScroll} index={i}>
                  {word}
                </Word>
              ))}
        </p>
      </section>

      <FittingRoom />
      <ColourRoom />

      <Rooms />

      <section id="enter" aria-label={PREVIEW ? "Demo account" : "Sign in"} className="grid min-h-svh lg:grid-cols-[1.1fr_1fr]">
        <div className="relative hidden lg:block">
          <Image src="/img/editorial-gown.jpg" alt="" fill sizes="55vw" className="object-cover object-[47%_30%]" />
        </div>
        <div className="flex flex-col justify-center bg-[#F7F5F0] px-5 py-10">
          {PREVIEW ? <DemoDoor /> : form}
          <p className="mx-auto max-w-[380px] px-2 text-[13px] leading-relaxed text-[#6C6D68]">
            Modano is a final year university project. Shop pieces and prices are samples.
          </p>
        </div>
      </section>
    </div>
  );
}
