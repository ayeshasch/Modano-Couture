"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { buttonClass, linkClass } from "@/components/ui/buttonStyles";
import { Chip } from "@/components/ui/Segmented";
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
  const source = [
    personal.season && `your ${personal.season} palette`,
    personal.liked_colours.length > 0 && `colours you like (${personal.liked_colours.join(", ")})`,
  ]
    .filter(Boolean)
    .join(" and ");

  return (
    <section aria-label="Picked for you" className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[20px] bg-wash px-5 py-4 sm:px-6">
      {personal.skin_hex && (
        <span title="Your skin tone" className="h-9 w-9 shrink-0 rounded-full" style={{ background: personal.skin_hex }} />
      )}
      <p className="min-w-[220px] flex-1 text-[15px] leading-relaxed text-ink">
        {!personal.has_colours
          ? "Find your colours from a photo and the shop will show them first."
          : coloursOn
            ? `Showing pieces that match ${source}. Other colours are further down.`
            : "Showing every colour."}{" "}
        {personal.styles.length > 0 ? (
          `Your styles come first: ${personal.styles.join(", ")}.`
        ) : (
          <Link href="/profile#preferences" className={linkClass}>
            Choose the styles you wear
          </Link>
        )}
      </p>
      <div className="flex flex-wrap gap-2">
        {personal.has_colours ? (
          <Chip active={coloursOn} onClick={() => onColours(!coloursOn)} className={coloursOn ? "!bg-surface" : ""}>
            {coloursOn && <Check className="h-4 w-4" strokeWidth={1.8} aria-hidden />} My colours
          </Chip>
        ) : (
          <Link href="/color-palette" className={buttonClass("primary", "sm")}>
            Find my colours
          </Link>
        )}
        {personal.has_measurements ? (
          <Chip active={sizeOn} onClick={() => onSize(!sizeOn)} className={sizeOn ? "!bg-surface" : ""}>
            {sizeOn && <Check className="h-4 w-4" strokeWidth={1.8} aria-hidden />} My size
          </Chip>
        ) : (
          <Link href="/avatar" className={buttonClass("outline", "sm", "!border-sage")}>
            Add my size
          </Link>
        )}
      </div>
    </section>
  );
}
