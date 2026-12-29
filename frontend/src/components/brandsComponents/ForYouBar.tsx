"use client";

import Link from "next/link";
import { Palette, Ruler } from "lucide-react";
import type { PersonalProfile } from "@/lib/catalogApi";

/** Switches the shop between the member's own colours and size, and everything. */
export default function ForYouBar({
  personal,
  coloursOn,
  sizeOn,
  onColours,
  onSize,
}: {
  personal: PersonalProfile;
  coloursOn: boolean;
  sizeOn: boolean;
  onColours: (on: boolean) => void;
  onSize: (on: boolean) => void;
}) {
  const chip = (on: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[12px] font-semibold transition-colors ${
      on ? "border-[#3D5233] bg-[#3D5233] text-white" : "border-[#d8d2c8] bg-white text-[#3D5233] hover:border-[#9CAF88]"
    }`;
  const source = [
    personal.season && `your ${personal.season} palette`,
    personal.liked_colours.length > 0 && `colours you like (${personal.liked_colours.join(", ")})`,
  ]
    .filter(Boolean)
    .join(" and ");

  return (
    <section
      aria-label="Picked for you"
      className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-[#e8e2d9] bg-white px-5 py-4"
    >
      {personal.skin_hex && (
        <span
          title="Your skin tone"
          className="h-8 w-8 shrink-0 rounded-full border border-black/10"
          style={{ background: personal.skin_hex }}
        />
      )}
      <p className="min-w-[200px] flex-1 text-[12.5px] leading-relaxed text-[#4a4a45]">
        {!personal.has_colours
          ? "Find your colours from a photo and the shop will show them first."
          : coloursOn
            ? `Showing pieces that match ${source}. Other colours are further down.`
            : "Showing every colour."}
      </p>
      <div className="flex flex-wrap gap-2">
        {personal.has_colours ? (
          <button type="button" aria-pressed={coloursOn} onClick={() => onColours(!coloursOn)} className={chip(coloursOn)}>
            <Palette className="h-3.5 w-3.5" /> My colours
          </button>
        ) : (
          <Link href="/color-palette" className={chip(false)}>
            <Palette className="h-3.5 w-3.5" /> Find my colours
          </Link>
        )}
        {personal.has_measurements ? (
          <button type="button" aria-pressed={sizeOn} onClick={() => onSize(!sizeOn)} className={chip(sizeOn)}>
            <Ruler className="h-3.5 w-3.5" /> My size
          </button>
        ) : (
          <Link href="/avatar" className={chip(false)}>
            <Ruler className="h-3.5 w-3.5" /> Add my size
          </Link>
        )}
      </div>
    </section>
  );
}
