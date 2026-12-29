// components/avatarComponents/TailoringMetrics.tsx
"use client";

import { useState } from "react";
import { Ruler } from "lucide-react";

type Unit = "CM" | "IN";
type Keys = "height" | "bust" | "waist" | "hips";
export type BodyMetrics = Record<Keys, number>;

const METRICS = [
  { label: "Height", key: "height" as Keys, min: 140, max: 200 },
  { label: "Chest or bust", key: "bust" as Keys, min: 60, max: 130 },
  { label: "Waist", key: "waist" as Keys, min: 50, max: 120 },
  { label: "Hips", key: "hips" as Keys, min: 60, max: 140 },
];

function toIn(cm: number) { return Math.round(cm / 2.54); }
function toCm(i: number) { return Math.round(i * 2.54); }

interface Props {
  value: BodyMetrics;
  onChange: (value: BodyMetrics) => void;
}

export default function TailoringMetrics({ value: vals, onChange }: Props) {
  const [unit, setUnit] = useState<Unit>("CM");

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
    onChange({ ...vals, [k]: cm });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Ruler className="h-4 w-4 text-[#8E9E7F]" />
          <h2 className="text-[14px] font-bold text-[#181917]">Your measurements</h2>
        </div>
        <div className="flex items-center bg-[#F7F5F0] rounded-full p-0.5">
          {(["CM", "IN"] as Unit[]).map((u) => (
            <button
              key={u}
              onClick={() => setUnit(u)}
              className={
                "text-[10px] font-bold px-3 py-1 rounded-full transition-colors " +
                (unit === u ? "bg-[#8E9E7F] text-white" : "text-[#6C6D68] hover:text-[#5C6B52]")
              }
            >
              {u}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-[#E2DED4] bg-white p-5">
        {METRICS.map(({ label, key, min, max }, i) => (
          <div key={key} className={i < METRICS.length - 1 ? "pb-3.5 mb-3.5 border-b border-[#F7F5F0]" : ""}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[12px] text-[#6C6D68]">{label}</span>
              <div className="flex items-baseline gap-1">
                <span className="text-[15px] font-bold text-[#181917]">{dv(vals[key])}</span>
                <span className="text-[10px] text-[#6C6D68]">{unit.toLowerCase()}</span>
              </div>
            </div>
            <input
              type="range"
              aria-label={label}
              min={sMin(min)}
              max={sMax(max)}
              step="1"
              value={sVal(vals[key])}
              onChange={(e) => handleChange(key, Number(e.target.value))}
              className="w-full h-[3px] rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-[16px] [&::-webkit-slider-thumb]:h-[16px] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-[1.5px] [&::-webkit-slider-thumb]:border-[#8E9E7F] [&::-moz-range-thumb]:w-[16px] [&::-moz-range-thumb]:h-[16px] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-[1.5px] [&::-moz-range-thumb]:border-[#8E9E7F]"
              style={{ background: trackBg(key, min, max) }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
