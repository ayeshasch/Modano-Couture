"use client";

import { Check } from "lucide-react";
import { SectionTitle } from "@/components/ui/Page";
import { Chip } from "@/components/ui/Segmented";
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
    <section aria-label="Colours you like" className="border-t border-line pt-8">
      <SectionTitle>Colours you like</SectionTitle>
      <p className="-mt-2 mb-5 text-[15px] text-ink-2">
        Tap your favourites. The shop shows them too, even when they are not in your palette.
      </p>
      <div className="flex flex-wrap gap-2">
        {choices.map((colour) => {
          const active = liked.includes(colour.name);
          return (
            <Chip
              key={colour.name}
              active={active}
              disabled={busy}
              className="!justify-start gap-2.5 pl-2"
              onClick={() =>
                onChange(active ? liked.filter((name) => name !== colour.name) : [...liked, colour.name])
              }
            >
              <span
                className="flex h-6 w-6 items-center justify-center rounded-md ring-1 ring-inset ring-black/10"
                style={{ background: colour.hex }}
              >
                {active && <Check className="h-3.5 w-3.5 text-white drop-shadow-[0_0_1.5px_rgba(0,0,0,0.95)]" aria-hidden />}
              </span>
              {colour.name}
            </Chip>
          );
        })}
      </div>
    </section>
  );
}
