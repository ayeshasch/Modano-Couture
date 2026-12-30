"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useStill } from "@/lib/useStill";

const MEASURES = [
  { name: "Height", value: "180 cm", path: "M205 96 V1092 M180 96 H230 M180 1092 H230", x: 60, y: 560 },
  { name: "Bust or chest", value: "98 cm", path: "M352 356 Q438 396 522 356", x: 600, y: 370 },
  { name: "Waist", value: "80 cm", path: "M364 494 Q438 524 510 494", x: 600, y: 508 },
  { name: "Hips", value: "96 cm", path: "M346 588 Q438 624 528 588", x: 600, y: 604 },
];

function Measure({ progress, index }: { progress: MotionValue<number>; index: number }) {
  const start = 0.1 + index * 0.17;
  const drawn = useTransform(progress, [0, start, start + 0.14, 1], [0, 0, 1, 1]);
  const shown = useTransform(progress, [0, start + 0.08, start + 0.14, 1], [0, 0, 1, 1]);
  const { value, path, x, y } = MEASURES[index];
  return (
    <>
      <motion.path d={path} style={{ pathLength: drawn }} fill="none" stroke="#181917" strokeWidth={5} />
      <motion.text x={x} y={y} style={{ opacity: shown }} fill="#181917" fontSize={46} fontStyle="italic" className="font-serif">
        {value}
      </motion.text>
    </>
  );
}

function Name({ progress, index }: { progress: MotionValue<number>; index: number }) {
  const start = 0.1 + index * 0.17;
  const opacity = useTransform(progress, [0, start, start + 0.1, 1], [0.25, 0.25, 1, 1]);
  return (
    <motion.li style={{ opacity }} className="font-serif text-[clamp(2.25rem,5vw,4.75rem)] italic leading-[1.08] tracking-[-0.03em]">
      {MEASURES[index].name}
    </motion.li>
  );
}

/** As the visitor scrolls, a tape measure goes round the figure. */
export default function FittingRoom() {
  const ref = useRef<HTMLElement>(null);
  const still = useStill();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const finished = useTransform(scrollYProgress, () => 1);
  const progress = still ? finished : scrollYProgress;

  return (
    <section ref={ref} aria-labelledby="fitting-room" className={`bg-[#F7F5F0] ${still ? "" : "h-[280vh]"}`}>
      <div className="sticky top-0 grid min-h-svh items-center gap-6 px-5 py-20 sm:px-10 lg:grid-cols-[1.1fr_1fr] lg:px-16">
        <div className="order-2 lg:order-1">
          <h2 id="fitting-room" className="max-w-[24ch] text-[clamp(1.25rem,2vw,1.6rem)] font-medium leading-snug">
            Change one measurement and your avatar is made again to match.
          </h2>
          <ul className="mt-6 lg:mt-10">
            {MEASURES.map((measure, i) => (
              <Name key={measure.name} progress={progress} index={i} />
            ))}
          </ul>
          <p className="mt-6 max-w-[44ch] text-[16px] leading-relaxed text-[#52544F] lg:mt-10">
            Start with one photo and four numbers. Then try clothes from the shop, the thrift rail or your own wardrobe on
            yourself.
          </p>
        </div>
        <div className="relative order-1 mx-auto aspect-[3/4] h-[42svh] lg:order-2 lg:h-[84svh]">
          <Image src="/img/look-knit.jpg" alt="" fill sizes="(min-width:1024px) 60vh, 40vh" className="object-contain mix-blend-multiply" />
          <svg aria-hidden viewBox="0 0 864 1152" className="absolute inset-0 h-full w-full overflow-visible">
            {MEASURES.map((measure, i) => (
              <Measure key={measure.name} progress={progress} index={i} />
            ))}
          </svg>
        </div>
      </div>
    </section>
  );
}
