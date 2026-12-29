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
    <div className="flex flex-col gap-4 rounded-2xl border border-[#E2DED4] bg-white p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-[#6C6D68]">
            Your best colours
          </p>
          <h2 className="text-[16px] font-bold text-[#181917] tracking-[-0.01em]">
            Colours to wear
          </h2>
        </div>
        <div className="flex items-center gap-1.5 bg-[#ECEDE4] rounded-full px-3 py-1">
          <span className="h-1.5 w-1.5 rounded-full bg-[#8E9E7F]" />
          <span className="text-[10px] font-bold uppercase text-[#5C6B52]">{palette.season}</span>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2.5 bg-[#F7F5F0] rounded-xl p-3">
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
            <p className="text-[11px] font-semibold text-[#181917] text-center leading-tight">{s.name}</p>
            <p className="text-[10px] text-[#6C6D68]">{s.hex}</p>
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3 bg-[#F7F5F0] rounded-xl px-4 py-3">
        {sel ? (
          <>
            <div className="h-9 w-9 rounded-lg shrink-0" style={{ background: sel.hex }} />
            <div className="flex-1">
              <p className="text-[13px] font-bold text-[#181917]">{sel.name}</p>
              <p className="text-[11px] text-[#6C6D68]">{sel.hex}</p>
            </div>
            <button
              onClick={copy}
              className="text-[11px] font-bold rounded-lg px-3 py-1.5 border border-[#E2DED4] bg-white text-[#5F605B] hover:border-[#8E9E7F] hover:text-[#5C6B52] transition-colors"
            >
              {copied ? "Copied" : "Copy code"}
            </button>
          </>
        ) : (
          <p className="text-[12px] text-[#6C6D68]">Choose a colour to see it closer</p>
        )}
      </div>
    </div>
  );
}