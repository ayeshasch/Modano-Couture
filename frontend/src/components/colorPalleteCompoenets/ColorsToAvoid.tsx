// components/colorPalleteCompoenets/ColorsToAvoid.tsx
"use client";

import Link from "next/link";
import type { PaletteResponse } from "@/lib/paletteApi";
import { CircleOff } from "lucide-react";

export default function ColorsToAvoid({ palette }: { palette: PaletteResponse }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E2DED4] bg-white p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FDECEA] shrink-0">
            <CircleOff className="h-4 w-4 text-[#D94F4F]" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#6C6D68]">Less flattering</p>
            <h2 className="text-[16px] font-bold text-[#181917] tracking-[-0.01em]">Colours to avoid</h2>
          </div>
        </div>
        <p className="text-[12px] text-[#6C6D68] leading-relaxed">
          These can wash you out near the face. They are a guide, not a rule.
        </p>
        <div className="flex flex-col gap-2">
          {palette.avoid_colours.map((c) => (
            <div key={c.hex} className="flex items-center gap-3 bg-[#F7F5F0] rounded-xl px-3 py-2.5">
              <div className="h-8 w-8 rounded-lg shrink-0" style={{ background: c.hex, boxShadow: "inset 0 0 0 0.5px rgba(0,0,0,0.08)" }} />
              <span className="flex-1 text-[12px] font-semibold text-[#181917]">{c.name}</span>
              <span className="text-[10px] text-[#6C6D68] font-mono">{c.hex}</span>
            </div>
          ))}
        </div>
      </div>
      <Link
        href="/ai-personal-stylist"
        className="w-full rounded-2xl border border-[#E2DED4] bg-white py-3 text-center text-[12.5px] font-semibold text-[#181917] transition-colors hover:border-[#8E9E7F]"
      >
        Ask the stylist for these colours
      </Link>
    </div>
  );
}