const ITEMS = [
  { name: "Seasonal wardrobe",    pct: 74 },
  { name: "Capsule completeness", pct: 58 },
  { name: "Sustainable swap goal",pct: 41 },
];

export default function StyleProgress() {
  return (
    <div className="bg-white border border-black/[0.06] rounded-[20px] p-[22px]">
      <p className="text-[13px] font-bold text-[#181917] tracking-[-0.01em] mb-[18px]">Style progress</p>
      <div className="flex flex-col gap-4">
        {ITEMS.map((item) => (
          <div key={item.name}>
            <div className="flex justify-between mb-1.5">
              <span className="text-[12px] font-semibold text-[#181917]">{item.name}</span>
              <span className="text-[11px] font-bold text-[#8E9E7F]">{item.pct}%</span>
            </div>
            <div className="h-[5px] bg-[#EBE8E2] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#8E9E7F] rounded-full transition-all duration-500"
                style={{ width: `${item.pct}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
