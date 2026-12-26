// components/colorPalleteCompoenets/ColorsToAvoid.tsx
"use client";

import { SeasonInfo } from "./seasonData";
import { CircleOff } from "lucide-react";

export default function ColorsToAvoid({ data }: { data: SeasonInfo }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E7E3DC] bg-white p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FDECEA] shrink-0">
            <CircleOff className="h-4 w-4 text-[#D94F4F]" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#9B9690]">Clash detection</p>
            <h2 className="text-[16px] font-bold text-[#000000] tracking-[-0.01em]">Colors to avoid</h2>
          </div>
        </div>
        <p className="text-[12px] text-[#9B9690] leading-relaxed">
          These hues create strong shadowing or wash out your contrast. Avoid in outerwear and collar lines.
        </p>
        <div className="flex flex-col gap-2">
          {data.avoid.map((c) => (
            <div key={c.hex} className="flex items-center gap-3 bg-[#F7F5F1] rounded-xl px-3 py-2.5">
              <div className="h-8 w-8 rounded-lg shrink-0" style={{ background: c.hex, boxShadow: "inset 0 0 0 0.5px rgba(0,0,0,0.08)" }} />
              <span className="flex-1 text-[12px] font-semibold text-[#000000]">{c.name}</span>
              <span className="text-[10px] text-[#9B9690] font-mono">{c.hex}</span>
            </div>
          ))}
        </div>
      </div>
      <button className="w-full bg-white border border-[#E7E3DC] rounded-2xl py-3 text-[10px] font-bold uppercase tracking-wide text-[#6A6A66] hover:border-[#9CAF88] hover:text-[#5C7A4E] transition-colors">
        Apply to outfit search
      </button>
    </div>
  );
}