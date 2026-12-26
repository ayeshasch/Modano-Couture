// components/colorPalleteCompoenets/PersonalUndertonePanel.tsx
"use client";

import { SeasonInfo } from "./seasonData";
import { RefreshCw } from "lucide-react";

export default function PersonalUndertonePanel({ data }: { data: SeasonInfo }) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[#E7E3DC] bg-white p-5">
      <p className="text-[10px] font-bold uppercase tracking-wide text-[#9B9690]">
        Personal undertone analysis
      </p>

      <div className="flex justify-center">
        <img
          src={data.avatarUrl}
          alt="Profile"
          className="h-24 w-24 rounded-full object-cover border border-[#E7E3DC]"
        />
      </div>

      <div className="flex flex-col items-center text-center gap-1.5">
        <p className="text-[10px] font-bold uppercase tracking-wide text-[#9B9690]">
          Your analysed season
        </p>
        <h2 className="text-[24px] font-bold text-[#000000] tracking-[-0.02em]">
          {data.name}
        </h2>
        <div className="flex items-center gap-1.5 bg-[#EAF3DE] rounded-full px-3 py-1 mt-1">
          <span className="h-1.5 w-1.5 rounded-full bg-[#9CAF88]" />
          <span className="text-[11px] font-bold text-[#3B6D11]">
            {data.accuracy}% match
          </span>
        </div>
      </div>

      <div className="bg-[#9CAF8820] rounded-xl p-3 flex flex-col gap-2">
        {[
          ["Skin undertone", data.undertone],
          ["Contrast level", data.contrast],
          ["Season type", data.seasonType],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between">
            <span className="text-[11px] text-[#9B9690]">{k}</span>
            <span className="text-[11px] font-semibold text-[#000000]">{v}</span>
          </div>
        ))}
      </div>

      <button className="w-full bg-[#9CAF88] hover:bg-[#86A073] cursor-pointer text-white text-[11px] font-bold tracking-wide rounded-xl py-2.5 flex items-center justify-center gap-2 transition-colors">
        <RefreshCw className="h-3.5 w-3.5" />
        Recalculate palette
      </button>
    </div>
  );
}