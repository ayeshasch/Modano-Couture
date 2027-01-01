"use client";

import { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useStill } from "@/lib/useStill";

const COLOURS = [
  { name: "Burgundy", hex: "#6B1F2E", pieces: [["burgundy-saree", "Embroidered saree"], ["burgundy-embroidery", "Gold-thread border"], ["burgundy-cardigan", "Ribbed cardigan"]] },
  { name: "Ivory", hex: "#E6DCC6", pieces: [["ivory-shalwar-kameez", "Shalwar kameez"], ["cream-tweed-jacket", "Tweed jacket"], ["cream-cable-sweater", "Cable-knit sweater"]] },
  { name: "Beige", hex: "#C3A57E", pieces: [["beige-trench-coat", "Trench coat"], ["beige-overshirt", "Overshirt"], ["beige-trousers", "Pleated trousers"]] },
  { name: "Brown", hex: "#5A3D2E", pieces: [["brown-leather-jacket", "Leather jacket"], ["brown-suede-jacket", "Suede jacket"], ["brown-knit-polo", "Knit polo"]] },
  { name: "Navy", hex: "#24304A", pieces: [["navy-satin-blouse", "Satin blouse"], ["denim-jacket", "Denim jacket"], ["dark-denim-jeans", "Denim jeans"]] },
];

/** Pick a colour and the whole room, and the clothes in it, change to it. */
export default function ColourRoom() {
  const [colour, setColour] = useState(COLOURS[0]);
  const still = useStill();
  return (
    <section
      aria-labelledby="colour-room"
      className="px-5 py-24 transition-colors duration-700 sm:px-10 lg:px-16 lg:py-32"
      style={{ backgroundColor: `color-mix(in oklab, ${colour.hex} 26%, #F7F5F0)` }}
    >
      {/* The pictures are small originals, so they stay near their real size to look sharp. */}
      <div className="mx-auto grid max-w-[1320px] gap-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-16">
       <div>
        <h2 id="colour-room" className="font-serif text-[clamp(2.75rem,5.6vw,5.25rem)] italic leading-[0.95] tracking-[-0.03em]">
          Dressed in {colour.name.toLowerCase()}
        </h2>
        <div className="mt-8">
          <p className="max-w-[46ch] text-[17px] leading-relaxed">
            Modano reads your skin tone from a photo and finds the colours that suit it. Add the ones you simply love, and
            the shop puts both first.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5" role="group" aria-label="Colour">
            {COLOURS.map((option) => (
              <button
                key={option.name}
                type="button"
                aria-pressed={option.name === colour.name}
                onClick={() => setColour(option)}
                className={`inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full border pl-2 pr-4 text-[15px] transition-colors ${
                  option.name === colour.name ? "border-[#181917] bg-white/70" : "border-[#181917]/20 hover:border-[#181917]/60"
                }`}
              >
                <span className="h-7 w-7 rounded-full" style={{ backgroundColor: option.hex }} />
                {option.name}
              </button>
            ))}
          </div>
        </div>
       </div>
      <div className="grid grid-cols-[repeat(2,minmax(0,210px))] gap-x-5 gap-y-8 sm:grid-cols-[repeat(3,minmax(0,210px))] lg:grid-cols-[repeat(3,clamp(165px,15.5vw,210px))]">
        <AnimatePresence mode="popLayout" initial={false}>
          {colour.pieces.map(([id, name], i) => (
            <motion.figure
              key={id}
              initial={still ? false : { opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, delay: i * 0.08, ease: [0.19, 1, 0.22, 1] }}
              className={i === 2 ? "hidden sm:block" : i === 1 ? "sm:mt-12" : ""}
            >
              <Image
                src={`/img/clothes/${id}.jpg`}
                alt=""
                width={498}
                height={498}
                unoptimized
                className="aspect-square w-full rounded-2xl object-cover object-top"
              />
              <figcaption className="mt-3 text-center font-serif text-[18px] leading-snug italic">
                {colour.name} {name.toLowerCase()}
              </figcaption>
            </motion.figure>
          ))}
        </AnimatePresence>
      </div>
      </div>
    </section>
  );
}
