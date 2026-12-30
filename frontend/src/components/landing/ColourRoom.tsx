"use client";

import { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useStill } from "@/lib/useStill";

const COLOURS = [
  { name: "Sage", hex: "#9CAF88", pieces: [["001", "Wrap dress"], ["022", "Wool overcoat"], ["041", "Ribbed cardigan"]] },
  { name: "Plum", hex: "#6B3F5E", pieces: [["006", "Velvet evening dress"], ["028", "Velvet blazer"], ["037", "Satin skirt"]] },
  { name: "Saffron", hex: "#E3A21A", pieces: [["005", "Chiffon maxi dress"], ["015", "Chikankari kurta"], ["040", "Printed palazzo"]] },
  { name: "Navy", hex: "#24364B", pieces: [["008", "Crepe shift dress"], ["025", "Wool peacoat"], ["046", "Merino vest"]] },
  { name: "Rust", hex: "#A64B2A", pieces: [["010", "Satin wrap dress"], ["026", "Suede jacket"], ["031", "Pleated trousers"]] },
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
      <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-end">
        <h2 id="colour-room" className="font-serif text-[clamp(2.75rem,7vw,6.5rem)] italic leading-[0.95] tracking-[-0.03em]">
          Dressed in {colour.name.toLowerCase()}
        </h2>
        <div>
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
      <div className="mt-14 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
        <AnimatePresence mode="popLayout" initial={false}>
          {colour.pieces.map(([id, name], i) => (
            <motion.figure
              key={id}
              initial={still ? false : { opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, delay: i * 0.08, ease: [0.19, 1, 0.22, 1] }}
              className={i === 2 ? "hidden sm:block" : i === 1 ? "sm:mt-16" : ""}
            >
              <Image
                src={`/sample-products/sample-${id}.jpg`}
                alt=""
                width={600}
                height={600}
                className="h-auto w-full mix-blend-multiply"
              />
              <figcaption className="mt-2 text-center font-serif text-[20px] italic">
                {colour.name} {name.toLowerCase()}
              </figcaption>
            </motion.figure>
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}
