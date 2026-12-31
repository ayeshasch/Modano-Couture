"use client";

import DressForm from "./DressForm";

interface Props {
  bust: number;
  waist: number;
  hips: number;
  frameMode: "women" | "men" | "neutral";
  imageSrc: string | null;
  isSample: boolean;
  loading: boolean;
}

/** The avatar stands on the page itself, without a card around it. */
export default function MannequinPreview({ bust, waist, hips, frameMode, imageSrc, isSample, loading }: Props) {
  return (
    <figure className="flex flex-col items-center">
      <div className={`relative flex w-full items-center justify-center ${imageSrc ? "min-h-[300px]" : "h-[clamp(400px,64svh,660px)]"}`}>
        <div className={`relative h-full transition-opacity duration-500 ${loading ? "opacity-30" : ""}`}>
          {imageSrc ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img key={imageSrc} src={imageSrc} alt="Generated AI avatar" className="reveal max-h-[clamp(400px,64svh,660px)] max-w-full rounded-3xl" />
          ) : (
            <DressForm bust={bust} waist={waist} hips={hips} frameMode={frameMode} />
          )}
        </div>
        {loading && (
          <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-ink">
            <span className="h-9 w-9 animate-spin rounded-full border-2 border-line border-t-moss" />
            <p className="text-[15px]">Generating your AI avatar…</p>
          </div>
        )}
      </div>
      <figcaption className="mt-4 text-center text-[14px] text-ink-2">
        {!imageSrc ? "A dress form in your measurements, until you make your avatar" : isSample ? "Your photo stands in until live AI is on" : "Your AI avatar"}
      </figcaption>
    </figure>
  );
}
