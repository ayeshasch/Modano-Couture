"use client";

import { useState } from "react";
import { Range } from "@/components/ui/Field";
import Segmented from "@/components/ui/Segmented";

type Unit = "CM" | "IN";
type Keys = "height" | "bust" | "waist" | "hips";
export type BodyMetrics = Record<Keys, number>;

const METRICS: { label: string; key: Keys; min: number; max: number }[] = [
  { label: "Height", key: "height", min: 140, max: 200 },
  { label: "Chest or bust", key: "bust", min: 60, max: 130 },
  { label: "Waist", key: "waist", min: 50, max: 120 },
  { label: "Hips", key: "hips", min: 60, max: 140 },
];

export default function TailoringMetrics({
  value,
  onChange,
}: {
  value: BodyMetrics;
  onChange: (value: BodyMetrics) => void;
}) {
  const [unit, setUnit] = useState<Unit>("CM");
  const shown = (cm: number) => (unit === "IN" ? Math.round(cm / 2.54) : cm);
  const stored = (n: number) => (unit === "IN" ? Math.round(n * 2.54) : n);

  return (
    <section aria-label="Your measurements">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[17px] font-medium text-ink">Your measurements</h2>
        <Segmented
          small
          label="Units"
          options={[
            { id: "CM", label: "cm" },
            { id: "IN", label: "in" },
          ]}
          value={unit}
          onChange={setUnit}
        />
      </div>
      <div className="divide-y divide-line">
        {METRICS.map(({ label, key, min, max }) => (
          <div key={key} className="py-3.5">
            <div className="flex items-baseline justify-between text-[15px]">
              <span className="text-ink-2">{label}</span>
              <span className="tabular-nums text-ink">
                {shown(value[key])} <span className="text-[13.5px] text-ink-2">{unit.toLowerCase()}</span>
              </span>
            </div>
            <Range
              aria-label={label}
              min={shown(min)}
              max={shown(max)}
              step={1}
              value={shown(value[key])}
              onChange={(event) => onChange({ ...value, [key]: stored(Number(event.target.value)) })}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
