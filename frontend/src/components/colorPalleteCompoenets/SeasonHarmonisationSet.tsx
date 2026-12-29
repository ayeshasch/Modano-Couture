// components/colorPalleteCompoenets/SeasonHarmonisationSet.tsx
"use client";

import { useState } from "react";
import type { PaletteResponse } from "@/lib/paletteApi";

export default function SeasonHarmonisationSet({ palette }: { palette: PaletteResponse }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const swatches = [...palette.best_colours, ...palette.neutrals];
  const sel = swatches.find((s) => s.hex === selected);

  const copy = () => {
    if (selected) {
      void navigator.clipboard.writeText(selected).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);
      });
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[#E7E3DC] bg-white p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-[#9B9690]">
            Your best colours
          </p>
          <h2 className="text-[16px] font-bold text-[#000000] tracking-[-0.01em]">
            Colours to wear
          </h2>
        </div>
        <div className="flex items-center gap-1.5 bg-[#EAF3DE] rounded-full px-3 py-1">
          <span className="h-1.5 w-1.5 rounded-full bg-[#9CAF88]" />
          <span className="text-[10px] font-bold uppercase text-[#3B6D11]">{palette.season}</span>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2.5 bg-[#F7F5F1] rounded-xl p-3">
        {swatches.map((s) => (
          <button
            key={s.hex}
            onClick={() => setSelected(s.hex === selected ? null : s.hex)}
            className="flex flex-col items-center gap-1.5"
          >
            <div
              className="w-full aspect-square rounded-lg transition-transform hover:-translate-y-0.5"
              style={{
                background: s.hex,
                boxShadow:
                  selected === s.hex
                    ? `0 0 0 2px #fff, 0 0 0 4px ${s.hex}`
                    : "inset 0 0 0 0.5px rgba(0,0,0,0.08)",
              }}
            />
            <p className="text-[11px] font-semibold text-[#000000] text-center leading-tight">{s.name}</p>
            <p className="text-[10px] text-[#9B9690]">{s.hex}</p>
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3 bg-[#F7F5F1] rounded-xl px-4 py-3">
        {sel ? (
          <>
            <div className="h-9 w-9 rounded-lg shrink-0" style={{ background: sel.hex }} />
            <div className="flex-1">
              <p className="text-[13px] font-bold text-[#000000]">{sel.name}</p>
              <p className="text-[11px] text-[#9B9690]">{sel.hex}</p>
            </div>
            <button
              onClick={copy}
              className="text-[11px] font-bold rounded-lg px-3 py-1.5 border border-[#E7E3DC] bg-white text-[#6A6A66] hover:border-[#9CAF88] hover:text-[#5C7A4E] transition-colors"
            >
              {copied ? "Copied" : "Copy code"}
            </button>
          </>
        ) : (
          <p className="text-[12px] text-[#9B9690]">Choose a colour to see it closer</p>
        )}
      </div>
    </div>
  );
}