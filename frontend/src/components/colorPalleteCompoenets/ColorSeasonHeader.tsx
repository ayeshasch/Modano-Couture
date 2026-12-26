// components/colorPalleteCompoenets/ColorSeasonHeader.tsx
"use client";

const SEASONS = ["Warm Autumn", "Cool Summer", "Bright Spring", "Deep Winter"];

export default function ColorSeasonHeader({
  season,
  setSeason,
}: {
  season: string;
  setSeason: (s: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3 mb-8 md:flex-row md:items-center md:justify-between">
      <div>
        <h1 className="text-[20px] font-bold text-[#000000] tracking-[-0.02em]">
          AI color season matcher
        </h1>
        <p className="text-[12px] text-[#9B9690] mt-0.5">
          Detect your natural undertone to generate tailored wardrobe colors
        </p>
      </div>
      <div className="flex items-center gap-1 bg-white border border-[#E7E3DC] rounded-xl p-1 overflow-x-auto">
        {SEASONS.map((s) => (
          <button
            key={s}
            onClick={() => setSeason(s)}
            className={
              "px-3 py-1.5 rounded-lg text-[11px] font-bold tracking-wide transition-colors whitespace-nowrap " +
              (season === s
                ? "bg-[#9CAF88] text-white"
                : "text-[#9B9690] hover:text-[#5C7A4E]")
            }
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}