"use client";

import { Check } from "lucide-react";
import type { PaletteSwatch } from "@/lib/paletteApi";

/** Favourite colours. These count in the shop as well as the ones that suit your skin tone. */
export default function LikedColours({
  choices,
  liked,
  busy,
  onChange,
}: {
  choices: PaletteSwatch[];
  liked: string[];
  busy: boolean;
  onChange: (names: string[]) => void;
}) {
  return (
    <section aria-label="Colours you like" className="rounded-2xl border border-[#E2DED4] bg-white p-5">
      <h2 className="text-[16px] font-bold">Colours you like</h2>
      <p className="mb-3 mt-0.5 text-[12px] text-[#5F605B]">
        Tap your favourites. The shop shows them too, even when they are not in your palette.
      </p>
      <div className="flex flex-wrap gap-2">
        {choices.map((colour) => {
          const active = liked.includes(colour.name);
          return (
            <button
              key={colour.name}
              type="button"
              aria-pressed={active}
              disabled={busy}
              onClick={() =>
                onChange(active ? liked.filter((name) => name !== colour.name) : [...liked, colour.name])
              }
              className={`inline-flex items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3 text-[12px] font-medium transition-colors ${
                active ? "border-[#181917] bg-[#ECEDE4] text-[#181917]" : "border-[#E2DED4] text-[#5F605B] hover:border-[#8E9E7F]"
              }`}
            >
              <span
                className="flex h-5 w-5 items-center justify-center rounded-full border border-black/10"
                style={{ background: colour.hex }}
              >
                {active && <Check className="h-3 w-3 text-white drop-shadow-[0_0_1px_rgba(0,0,0,0.9)]" />}
              </span>
              {colour.name}
            </button>
          );
        })}
      </div>
    </section>
  );
}
