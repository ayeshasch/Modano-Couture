import { Minus, Plus } from "lucide-react";

export default function Quantity({
  name,
  value,
  max,
  busy,
  onChange,
}: {
  name: string;
  value: number;
  max: number;
  busy: boolean;
  onChange: (value: number) => void;
}) {
  const step = "flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-sunken disabled:cursor-not-allowed disabled:opacity-35";
  return (
    <div className="flex items-center rounded-full border border-line">
      <button type="button" aria-label={`One less ${name}`} disabled={busy || value <= 1} onClick={() => onChange(value - 1)} className={step}>
        <Minus className="h-4 w-4" strokeWidth={1.6} />
      </button>
      <span className="w-7 text-center text-[15px] tabular-nums">{value}</span>
      <button type="button" aria-label={`One more ${name}`} disabled={busy || value >= max} onClick={() => onChange(value + 1)} className={step}>
        <Plus className="h-4 w-4" strokeWidth={1.6} />
      </button>
    </div>
  );
}
