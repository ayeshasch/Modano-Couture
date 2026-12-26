const PALETTE = [
  { hex: "#9CAF88", name: "Burnt sienna", sub: "Primary · most worn", width: 82 },
  { hex: "#9CAF88", name: "Sage green", sub: "Accent · well balanced", width: 61 },
  { hex: "#9CAF88", name: "Warm ochre", sub: "Neutral base", width: 48 },
  { hex: "#9CAF88", name: "Dusty plum", sub: "Evening · rarely used", width: 22 },
];

export default function PalettePanel() {
  return (
    <div className="bg-white border border-black/[0.06] rounded-[20px] p-[22px] flex-1">
      <div className="flex items-center justify-between mb-[18px]">
        <span className="text-[13px] font-bold text-[#111110] tracking-[-0.01em]">Warm Autumn palette</span>
        <button className="text-[10px] font-bold tracking-[0.13em] uppercase text-[#9CAF88] hover:text-[#6A8A5A] transition-colors">
          Edit
        </button>
      </div>
      <div className="flex flex-col gap-3.5">
        {PALETTE.map((p) => (
          <div key={p.name} className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-[8px] shrink-0" style={{ background: p.hex }} />
            <div className="flex-1">
              <p className="text-[12px] font-semibold text-[#1a1a18]">{p.name}</p>
              <p className="text-[11px] text-[#9B9690]">{p.sub}</p>
              <div className="h-1 bg-[#EBE8E2] rounded-sm mt-1.5 overflow-hidden">
                <div className="h-full rounded-sm" style={{ width: `${p.width}%`, background: p.hex }} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
