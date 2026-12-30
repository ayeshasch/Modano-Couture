import Link from "next/link";
import { Sparkles } from "lucide-react";
import { buttonClass } from "@/components/ui/buttonStyles";
import type { PaletteResponse } from "@/lib/paletteApi";

export default function ColorsToAvoid({ palette }: { palette: PaletteResponse }) {
  return (
    <section aria-label="Colours to avoid" className="border-t border-line pt-6">
      <p className="label-caps">Less flattering</p>
      <h2 className="mt-1.5 font-serif text-[26px] italic leading-tight text-ink">Colours to avoid</h2>
      <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-2">
        These can wash you out near the face. They are a guide, not a rule.
      </p>
      <ul className="mt-3 divide-y divide-line">
        {palette.avoid_colours.map((colour) => (
          <li key={colour.hex} className="flex items-center gap-3.5 py-2.5">
            <span className="h-9 w-9 shrink-0 rounded-lg ring-1 ring-inset ring-black/5" style={{ background: colour.hex }} />
            <span className="flex-1 text-[15px] text-ink">{colour.name}</span>
            <span className="text-[13.5px] tabular-nums text-ink-2">{colour.hex}</span>
          </li>
        ))}
      </ul>
      <Link href="/ai-personal-stylist" className={buttonClass("outline", "md", "mt-5 w-full")}>
        <Sparkles className="h-4 w-4" strokeWidth={1.6} aria-hidden /> Ask the stylist for these colours
      </Link>
    </section>
  );
}
