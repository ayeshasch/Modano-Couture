// components/avatarComponents/MannequinPreview.tsx
"use client";

interface Props {
  bust?: number;
  waist?: number;
  hips?: number;
  frameMode?: "women" | "men" | "neutral";
  imageSrc?: string | null;
  isSample?: boolean;
  loading?: boolean;
}

export default function MannequinPreview({
  bust = 86,
  waist = 68,
  hips = 92,
  frameMode = "neutral",
  imageSrc = null,
  isSample = false,
  loading = false,
}: Props) {
  const defaultMannequin =
    frameMode === "men" ? "/img/avatar-men.jpg" : "/img/avatar3.png";
  const topLabel = frameMode === "men" ? "C" : "B";
  return (
    <div className="rounded-2xl border border-[#E7E3DC] bg-white p-5 flex flex-col items-center min-h-[600px]">
      <div className="self-start mb-4">
        <span className="inline-flex items-center text-[10px] font-bold uppercase tracking-wide text-[#5C7A4E] bg-[#9CAF88]/15 rounded-full px-3 py-1">
          {!imageSrc ? "Example mannequin" : isSample ? "Sample, not AI" : "Your AI avatar"}
        </span>
      </div>

      <div className="relative w-full flex-1 flex items-center justify-center">
        {loading ? (
          <div className="flex flex-col items-center gap-3 text-[#6A6A66]">
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-[#E7E3DC] border-t-[#3D4A35]" />
            <p className="text-[12.5px]">Generating your AI avatar…</p>
          </div>
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={imageSrc || defaultMannequin}
            alt={
              imageSrc
                ? "Generated AI avatar"
                : frameMode === "men"
                  ? "Men's mannequin avatar"
                  : "Women's mannequin avatar"
            }
            className="max-h-[540px] rounded-xl object-contain"
          />
        )}

        {!imageSrc && !loading && (
          <>
        <div className="absolute right-4 top-[28%] flex items-center gap-2">
          <span className="h-px w-4 bg-[#9CAF88]" />
          <span className="rounded-full bg-white border border-[#E7E3DC] text-[11px] font-bold text-[#000000] px-3 py-1">
            {topLabel}: {bust}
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
          </>
        )}
      </div>
    </div>
  );
}