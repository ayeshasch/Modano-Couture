"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import Button from "@/components/ui/Button";
import type { PaletteResponse, PaletteSwatch } from "@/lib/paletteApi";

/** The swatches are flat, so the colour on screen is exactly the colour named under it. */
export default function SeasonHarmonisationSet({ palette }: { palette: PaletteResponse }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const swatches = [...palette.best_colours, ...palette.neutrals];
  const chosen = swatches.find((s) => s.hex === selected);

  function copy(hex: string) {
    void navigator.clipboard.writeText(hex).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    });
  }

  const swatch = (s: PaletteSwatch, tall: boolean) => (
    <button
      key={s.hex}
      type="button"
      aria-pressed={selected === s.hex}
      onClick={() => setSelected(s.hex === selected ? null : s.hex)}
      className="group flex cursor-pointer flex-col items-stretch text-left"
    >
      <span
        className={`block w-full ring-1 ring-inset ring-black/5 transition-[transform,background-color] duration-500 ease-settle motion-safe:group-hover:-translate-y-0.5 ${
          tall ? "h-[clamp(130px,24svh,220px)] rounded-2xl" : "h-14 rounded-xl"
        } ${selected === s.hex ? "outline-2 outline-offset-[3px] outline-moss" : ""}`}
        style={{ background: s.hex }}
      />
      <span className={`mt-2.5 leading-tight text-ink ${tall ? "text-[16px]" : "text-[14px]"}`}>{s.name}</span>
      <span className="mt-0.5 text-[13.5px] tabular-nums text-ink-2">{s.hex}</span>
    </button>
  );

  return (
    <section aria-label="Colours to wear" className="rounded-[24px] bg-surface p-5 sm:p-7">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label-caps">Your best colours</p>
          <h2 className="mt-1.5 font-serif text-[32px] italic leading-tight tracking-[-0.01em] text-ink">Colours to wear</h2>
        </div>
        <p className="flex items-center gap-2 text-[14.5px] text-ink-2">
          <span className="h-2 w-2 rounded-full bg-sage" aria-hidden /> {palette.season}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">{swatches.slice(0, 4).map((s) => swatch(s, true))}</div>
      <div className="mt-7 border-t border-line pt-6">
        <h3 className="label-caps mb-4">A curated palette</h3>
        <div className="grid grid-cols-3 gap-x-3.5 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(88px,1fr))]">
          {swatches.slice(4).map((s) => swatch(s, false))}
        </div>
      </div>
      <div className="mt-6 flex min-h-10 items-center gap-3 text-[14.5px] text-ink-2">
        {chosen ? (
          <>
            <span className="h-8 w-8 rounded-lg" style={{ background: chosen.hex }} />
            <span className="flex-1">
              <span className="text-ink">{chosen.name}</span> {chosen.hex}
            </span>
            <Button
              look="quiet"
              size="sm"
              icon={copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" strokeWidth={1.6} aria-hidden />}
              onClick={() => copy(chosen.hex)}
            >
              {copied ? "Copied" : "Copy code"}
            </Button>
          </>
        ) : (
          "Choose a colour to copy its code."
        )}
      </div>
    </section>
  );
}
