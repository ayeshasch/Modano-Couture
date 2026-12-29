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
      <div className="mb-4 flex items-baseline justify-between border-b border-[#E2DED4] pb-2.5">
        <h2 className="font-serif text-[19px] font-medium text-[#181917]">
          {palette ? palette.season : "Personal Palette"}
        </h2>
        <Link
          href="/color-palette"
          className="text-[11px] font-medium text-[#5C6B52] hover:text-[#181917]"
        >
          Refine
        </Link>
      </div>

      {loading ? (
        <p className="py-4 text-[13px] text-[#6C6D68]">Loading palette…</p>
      ) : !palette ? (
        <p className="py-4 text-[13px] text-[#5F605B]">
          Visit Colour Palette to set your undertone and seasonal swatches.
        </p>
      ) : (
        <div className="space-y-3">
          <p className="text-[12px] text-[#5F605B]">
            Undertone: <span className="font-medium capitalize text-[#181917]">{palette.undertone}</span> · Contrast:{" "}
            <span className="font-medium capitalize text-[#181917]">{palette.contrast}</span>
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {palette.best_colours.slice(0, 6).map((c) => (
              <div key={c.hex} className="flex items-center gap-2 py-1">
                <span
                  className="h-5 w-5 shrink-0 border border-black/10"
                  style={{ backgroundColor: c.hex }}
                />
                <span className="truncate text-[12px] text-[#181917]">{c.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
