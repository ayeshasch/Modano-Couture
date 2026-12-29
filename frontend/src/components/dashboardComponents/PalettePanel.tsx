"use client";

import Link from "next/link";
import type { PaletteResponse } from "@/lib/paletteApi";

export default function PalettePanel({
  palette,
  loading,
}: {
  palette: PaletteResponse | null;
  loading: boolean;
}) {
  return (
    <section>
      <div className="mb-4 flex items-baseline justify-between border-b border-[#E7E3DC] pb-2.5">
        <h2 className="font-serif text-[19px] font-medium text-[#1E1E1E]">
          {palette ? palette.season : "Personal Palette"}
        </h2>
        <Link
          href="/color-palette"
          className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#5C7A4E] hover:text-[#3D4A35]"
        >
          Refine
        </Link>
      </div>

      {loading ? (
        <p className="py-4 text-[13px] text-[#9B9690]">Loading palette…</p>
      ) : !palette ? (
        <p className="py-4 text-[13px] text-[#6A6A66]">
          Visit Colour Palette to set your undertone and seasonal swatches.
        </p>
      ) : (
        <div className="space-y-3">
          <p className="text-[12px] text-[#6A6A66]">
            Undertone: <span className="font-medium capitalize text-[#1E1E1E]">{palette.undertone}</span> · Contrast:{" "}
            <span className="font-medium capitalize text-[#1E1E1E]">{palette.contrast}</span>
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {palette.best_colours.slice(0, 6).map((c) => (
              <div key={c.hex} className="flex items-center gap-2 py-1">
                <span
                  className="h-5 w-5 shrink-0 border border-black/10"
                  style={{ backgroundColor: c.hex }}
                />
                <span className="truncate text-[12px] text-[#1E1E1E]">{c.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
