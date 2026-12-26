// components/avatarComponents/MannequinPreview.tsx
"use client";

interface Props {
  bust?: number;
  waist?: number;
  hips?: number;
}

export default function MannequinPreview({ bust = 86, waist = 68, hips = 92 }: Props) {
  return (
    <div className="rounded-2xl border border-[#E7E3DC] bg-white p-5 flex flex-col items-center min-h-[600px]">
      <div className="self-start mb-4">
        <span className="inline-flex items-center text-[10px] font-bold uppercase tracking-wide text-[#5C7A4E] bg-[#9CAF88]/15 rounded-full px-3 py-1">
          Interactive preview
        </span>
      </div>

      <div className="relative w-full flex-1 flex items-center justify-center">
        <img
          src="/img/avatar3.png"
          alt="Your mannequin avatar"
          className="max-h-[540px] object-contain"
        />

        <div className="absolute right-4 top-[28%] flex items-center gap-2">
          <span className="h-px w-4 bg-[#9CAF88]" />
          <span className="rounded-full bg-white border border-[#E7E3DC] text-[11px] font-bold text-[#000000] px-3 py-1">
            B: {bust}
          </span>
        </div>
        <div className="absolute right-4 top-[42%] flex items-center gap-2">
          <span className="h-px w-4 bg-[#9CAF88]" />
          <span className="rounded-full bg-white border border-[#E7E3DC] text-[11px] font-bold text-[#000000] px-3 py-1">
            W: {waist}
          </span>
        </div>
        <div className="absolute right-4 top-[54%] flex items-center gap-2">
          <span className="h-px w-4 bg-[#9CAF88]" />
          <span className="rounded-full bg-white border border-[#E7E3DC] text-[11px] font-bold text-[#000000] px-3 py-1">
            H: {hips}
          </span>
        </div>
      </div>
    </div>
  );
}