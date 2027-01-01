"use client";

import { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";

const ROOMS = [
  { name: "Thrift", image: "/img/scene-rail.jpg", at: "62% 50%", text: "Give a good piece a second life, or find one, and pay from your Modano wallet." },
  { name: "Atelier", image: "/img/scene-tailor.jpg", at: "75% 50%", text: "Sketch your own design and send it to a tailor with your measurements." },
  { name: "Prints", image: "/sample-products/merch-ajrak-dupatta.jpg", at: "50% 50%", text: "Exclusive Modano pieces drawn from truck art, ajrak and the Lahore skyline." },
  { name: "Styliste", image: "/img/clothes/burgundy-saree.jpg", at: "50% 30%", text: "Name an occasion, a colour or a budget and get pieces from the shop." },
];

/** The other parts of Modano. The picture follows the line being read. */
export default function Rooms() {
  const [active, setActive] = useState(0);
  return (
    <section aria-label="Also inside Modano" className="bg-[#0F110F] text-[#F7F5F0]">
      <div className="grid lg:grid-cols-[1.35fr_1fr]">
        <ul className="px-5 py-20 sm:px-10 lg:px-16 lg:py-[22vh]">
          {ROOMS.map((room, i) => (
            <motion.li
              key={room.name}
              onViewportEnter={() => setActive(i)}
              viewport={{ margin: "-45% 0px -45% 0px" }}
              onMouseEnter={() => setActive(i)}
              className={`py-8 transition-opacity duration-500 lg:py-12 ${i === active ? "" : "lg:opacity-35"}`}
            >
              <h2 className="font-serif text-[clamp(4rem,11vw,10.5rem)] italic leading-[0.9] tracking-[-0.05em]">{room.name}</h2>
              <p className="mt-4 max-w-[40ch] text-[17px] leading-relaxed text-[#D9D6CC]">{room.text}</p>
              <div className="relative mt-6 aspect-[4/3] overflow-hidden lg:hidden">
                <Image src={room.image} alt="" fill sizes="100vw" className="object-cover" style={{ objectPosition: room.at }} />
              </div>
            </motion.li>
          ))}
        </ul>
        <div aria-hidden className="relative hidden lg:block">
          <div className="sticky top-0 h-svh overflow-hidden">
            {ROOMS.map((room, i) => (
              <div
                key={room.name}
                className="absolute inset-0 transition-[clip-path] duration-1000 ease-[cubic-bezier(0.77,0,0.18,1)] motion-reduce:transition-none"
                style={{ clipPath: i <= active ? "inset(0 0 0 0)" : "inset(100% 0 0 0)" }}
              >
                <Image src={room.image} alt="" fill loading="eager" sizes="45vw" className="object-cover" style={{ objectPosition: room.at }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
