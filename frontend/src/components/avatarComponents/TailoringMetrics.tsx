// components/avatarComponents/TailoringMetrics.tsx
"use client";

import { useState } from "react";
import { Ruler, ArrowRight, Check } from "lucide-react";

type Unit = "CM" | "IN";
type Keys = "height" | "bust" | "waist" | "hips";

const METRICS = [
  { label: "Height", key: "height" as Keys, min: 140, max: 200 },
  { label: "Bust contour", key: "bust" as Keys, min: 60, max: 130 },
  { label: "Waistline", key: "waist" as Keys, min: 50, max: 120 },
  { label: "Hips", key: "hips" as Keys, min: 60, max: 140 },
];

const CM_DEFAULTS: Record<Keys, number> = { height: 165, bust: 86, waist: 68, hips: 92 };

function toIn(cm: number) { return Math.round(cm / 2.54); }
function toCm(i: number) { return Math.round(i * 2.54); }

interface Props {
  onChange?: (v: typeof CM_DEFAULTS) => void;
  onGenerate?: () => Promise<void> | void;
  generating?: boolean;
}

export default function TailoringMetrics({ onChange, onGenerate, generating = false }: Props) {
  const [unit, setUnit] = useState<Unit>("CM");
  const [vals, setVals] = useState(CM_DEFAULTS);
  const [ctaState, setCtaState] = useState<"idle" | "loading" | "done">("idle");

  const dv = (cm: number) => unit === "IN" ? toIn(cm) : cm;
  const sMin = (mn: number) => unit === "IN" ? Math.round(mn / 2.54) : mn;
  const sMax = (mx: number) => unit === "IN" ? Math.round(mx / 2.54) : mx;
  const sVal = (cm: number) => unit === "IN" ? toIn(cm) : cm;
  const pct = (k: Keys, mn: number, mx: number) => ((sVal(vals[k]) - sMin(mn)) / (sMax(mx) - sMin(mn))) * 100;
  const trackBg = (k: Keys, mn: number, mx: number) => {
    const p = pct(k, mn, mx);
    return `linear-gradient(to right,#9CAF88 0%,#9CAF88 ${p}%,#E7E3DC ${p}% 100%)`;
  };

  const handleChange = (k: Keys, raw: number) => {
    const cm = unit === "IN" ? toCm(raw) : raw;
    const next = { ...vals, [k]: cm };
    setVals(next);
    onChange?.(next);
  };

  const handleCTA = async () => {
    if (ctaState === "loading" || generating) return;
    setCtaState("loading");
    try {
      await onGenerate?.();
      setCtaState("done");
      setTimeout(() => setCtaState("idle"), 2400);
    } catch {
      setCtaState("idle");
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Ruler className="h-4 w-4 text-[#9CAF88]" />
          <h2 className="text-[14px] font-bold text-[#000000]">Tailoring metrics</h2>
        </div>
        <div className="flex items-center bg-[#F7F5F1] rounded-full p-0.5">
          {(["CM", "IN"] as Unit[]).map((u) => (
            <button
              key={u}
              onClick={() => setUnit(u)}
              className={
                "text-[10px] font-bold px-3 py-1 rounded-full transition-colors " +
                (unit === u ? "bg-[#9CAF88] text-white" : "text-[#9B9690] hover:text-[#5C7A4E]")
              }
            >
              {u}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-[#E7E3DC] bg-white p-5">
        {METRICS.map(({ label, key, min, max }, i) => (
          <div key={key} className={i < METRICS.length - 1 ? "pb-3.5 mb-3.5 border-b border-[#F7F5F1]" : ""}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[12px] text-[#9B9690]">{label}</span>
              <div className="flex items-baseline gap-1">
                <span className="text-[15px] font-bold text-[#000000]">{dv(vals[key])}</span>
                <span className="text-[10px] text-[#9B9690]">{unit.toLowerCase()}</span>
              </div>
            </div>
            <input
              type="range"
              min={sMin(min)}
              max={sMax(max)}
              step="1"
              value={sVal(vals[key])}
              onChange={(e) => handleChange(key, Number(e.target.value))}
              className="w-full h-[3px] rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-[16px] [&::-webkit-slider-thumb]:h-[16px] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-[1.5px] [&::-webkit-slider-thumb]:border-[#9CAF88] [&::-moz-range-thumb]:w-[16px] [&::-moz-range-thumb]:h-[16px] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-[1.5px] [&::-moz-range-thumb]:border-[#9CAF88]"
              style={{ background: trackBg(key, min, max) }}
            />
          </div>
        ))}
      </div>

      <div className="rounded-xl bg-white border border-[#E7E3DC] px-3.5 py-3">
        <p className="text-[11px] text-[#9B9690] leading-relaxed">
          <span className="font-bold text-[#000000]">Bespoke dimension engine — </span>
          these measurements configure custom cut patterns across the atelier platform.
        </p>
      </div>

      <button
        onClick={handleCTA}
        disabled={ctaState === "loading"}
        className={
          "w-full text-[11px] font-bold uppercase tracking-wide rounded-xl py-3.5 flex items-center justify-center gap-2 transition-colors " +
          (ctaState === "done"
            ? "bg-[#EAF3DE] text-[#3B6D11]"
            : ctaState === "loading"
              ? "bg-[#9CAF88]/60 text-white cursor-not-allowed"
              : "bg-[#9CAF88] text-white hover:bg-[#86A073]")
        }
      >
        {ctaState === "done" ? (
          <><Check className="h-3.5 w-3.5" /> Avatar ready</>
        ) : ctaState === "loading" ? (
          "Generating…"
        ) : (
          <>Confirm & generate avatar <ArrowRight className="h-3.5 w-3.5" /></>
        )}
      </button>
    </div>
  );
}