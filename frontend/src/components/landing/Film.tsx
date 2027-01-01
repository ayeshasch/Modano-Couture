"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

export interface Shot {
  src: string;
  /** Milliseconds on screen. */
  hold: number;
  /** Which part of the picture to keep in frame. */
  at?: string;
  /** Slow camera move while the shot is on. */
  move?: "in" | "out" | "left";
}

/** The four looks share one person and one wall, so the clothes seem to change on the body. */
export const LOOKS: Shot[] = [
  { src: "/img/look-trench.jpg", hold: 1500, at: "50% 30%", move: "in" },
  { src: "/img/look-blazer.jpg", hold: 1100, at: "50% 30%", move: "in" },
  { src: "/img/look-slip.jpg", hold: 1100, at: "50% 30%", move: "in" },
  { src: "/img/look-knit.jpg", hold: 1500, at: "50% 30%", move: "in" },
];

export const REEL: Shot[] = [
  ...LOOKS,
  { src: "/img/scene-rail.jpg", hold: 2600, at: "62% 50%", move: "left" },
  { src: "/img/clothes/burgundy-saree.jpg", hold: 2600, at: "50% 20%", move: "in" },
  { src: "/img/scene-tailor.jpg", hold: 2600, at: "78% 50%", move: "in" },
  { src: "/img/editorial-gown.jpg", hold: 3200, at: "48% 30%", move: "out" },
];

/** Still pictures cut together so that they play like a film. */
export default function Film({ shots, playing, sizes }: { shots: Shot[]; playing: boolean; sizes: string }) {
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState<Record<string, boolean>>({});
  const next = (index + 1) % shots.length;
  const nextReady = Boolean(ready[shots[next].src]);

  useEffect(() => {
    // Wait for the next picture, so a slow connection never shows an empty frame.
    if (!playing || !nextReady) return;
    const timer = setTimeout(() => setIndex(next), shots[index].hold);
    return () => clearTimeout(timer);
  }, [playing, nextReady, index, next, shots]);

  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      {shots.map((shot, i) => {
        const on = i === index;
        return (
          <div key={shot.src} className={`film-shot absolute inset-0 ${on ? "film-on" : ""}`}>
            <Image
              src={shot.src}
              alt=""
              fill
              sizes={sizes}
              priority={i === 0}
              loading={i === 0 ? undefined : "eager"}
              onLoad={() => setReady((done) => ({ ...done, [shot.src]: true }))}
              className={`object-cover ${on && playing ? `film-${shot.move ?? "in"}` : ""}`}
              style={{ objectPosition: shot.at }}
            />
          </div>
        );
      })}
    </div>
  );
}
