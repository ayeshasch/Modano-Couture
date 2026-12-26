// components/avatarComponents/ProportionStatus.tsx
"use client";

interface Props {
  fitType?: string;
  ratio?: number;
  bust?: number;
  waist?: number;
  hips?: number;
}

function archetype(waist: number, hips: number) {
  const r = hips / waist;
  if (r >= 1.4) return { label: "Hourglass", color: "#3B6D11", bg: "#EAF3DE" };
  if (r >= 1.2) return { label: "Pear", color: "#854F0B", bg: "#FAEEDA" };
  return { label: "Straight", color: "#5F5E5A", bg: "#F1EFE8" };
}

export default function ProportionStatus({ fitType = "SLIM FLAT", ratio = 1.4, bust = 86, waist = 68, hips = 92 }: Props) {
  const arc = archetype(waist, hips);
  const mx = Math.max(bust, waist, hips);
  const bp = Math.round((bust / mx) * 100);
  const wp = Math.round((waist / mx) * 100);
  const hp = Math.round((hips / mx) * 100);

  return (
    <div className="rounded-2xl border border-[#E7E3DC] bg-white p-5">
      <p className="text-[10px] font-bold uppercase tracking-wide text-[#9B9690] mb-3">Proportion status</p>

      {[["Mannequin fit", fitType], ["Ratio (H/W)", ratio.toFixed(1)]].map(([label, value]) => (
        <div key={label} className="flex items-center justify-between py-2.5 border-b border-[#F7F5F1]">
          <span className="text-[12px] text-[#9B9690]">{label}</span>
          <span className="text-[12px] font-bold text-[#000000]">{value}</span>
        </div>
      ))}

      <div className="flex items-center justify-between py-2.5">
        <span className="text-[12px] text-[#9B9690]">Body archetype</span>
        <span className="text-[11px] font-bold rounded-full px-2.5 py-1" style={{ color: arc.color, background: arc.bg }}>
          {arc.label}
        </span>
      </div>

      <div className="mt-3 pt-3 border-t border-[#F7F5F1]">
        <div className="flex justify-between mb-1.5">
          {["B", "W", "H"].map((l) => (
            <span key={l} className="text-[9px] font-bold uppercase tracking-wide text-[#9B9690]">{l}</span>
          ))}
        </div>
        <div className="flex gap-1.5 items-end h-8">
          <div className="flex-1 bg-[#9CAF88] rounded-t opacity-70" style={{ height: `${bp}%` }} />
          <div className="flex-1 bg-[#9CAF88] rounded-t opacity-50" style={{ height: `${wp}%` }} />
          <div className="flex-1 bg-[#9CAF88] rounded-t opacity-90" style={{ height: `${hp}%` }} />
        </div>
      </div>
    </div>
  );
}