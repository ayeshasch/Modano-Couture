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
      <div className="mb-4 flex items-baseline justify-between border-b border-line pb-2.5">
        <h2 className="font-serif text-[24px] tracking-[-0.01em] text-ink">
          {palette ? palette.season : "Personal Palette"}
        </h2>
        <Link
          href="/color-palette"
          className="text-[14px] text-moss hover:text-ink"
        >
          Refine
        </Link>
      </div>

      {loading ? (
        <p className="py-4 text-[15px] text-ink-3">Loading palette…</p>
      ) : !palette ? (
        <p className="py-4 text-[15px] text-ink-2">
          Visit Colour Palette to set your undertone and seasonal swatches.
        </p>
      ) : (
        <div className="space-y-3">
          <p className="text-[14px] text-ink-2">
            Undertone: <span className="font-medium capitalize text-ink">{palette.undertone}</span> · Contrast:{" "}
            <span className="font-medium capitalize text-ink">{palette.contrast}</span>
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {palette.best_colours.slice(0, 6).map((c) => (
              <div key={c.hex} className="flex items-center gap-2 py-1">
                <span
                  className="h-6 w-6 shrink-0 rounded-full border border-line"
                  style={{ backgroundColor: c.hex }}
                />
                <span className="truncate text-[14px] text-ink">{c.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
