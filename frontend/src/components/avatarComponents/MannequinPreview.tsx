"use client";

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
  const men = frameMode === "men";
  const tags: [string, number, string][] = [
    [men ? "Chest" : "Bust", bust, men ? "top-[24%]" : "top-[25%]"],
    ["Waist", waist, men ? "top-[36%]" : "top-[35%]"],
    ["Hips", hips, men ? "top-[45%]" : "top-[45%]"],
  ];

  return (
    <figure className="flex flex-col items-center">
      <div className={`relative flex w-full items-center justify-center ${imageSrc ? "min-h-[300px]" : "h-[clamp(400px,64svh,660px)]"}`}>
        <div className={`relative h-full transition-opacity duration-500 ${loading ? "opacity-30" : ""}`}>
          {imageSrc ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img key={imageSrc} src={imageSrc} alt="Generated AI avatar" className="reveal max-h-[clamp(400px,64svh,660px)] max-w-full rounded-3xl" />
          ) : (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={frameMode}
                src={men ? "/img/avatar-men.jpg" : "/img/avatar3.png"}
                alt={men ? "Men's mannequin avatar" : "Women's mannequin avatar"}
                className={`reveal h-full object-contain ${
                  men ? "mix-blend-multiply [mask-image:radial-gradient(closest-side,#000_78%,transparent)] dark:rounded-3xl dark:mix-blend-normal dark:[mask-image:none]" : ""
                }`}
              />
              {tags.map(([label, value, top]) => (
                <span key={label} className={`absolute left-[78%] flex items-center gap-2 whitespace-nowrap text-[13.5px] text-ink-2 ${men ? "dark:text-[#5F605B]" : ""} ${top}`}>
                  <span className="h-px w-6 bg-sage" aria-hidden />
                  {label} <span className={`text-ink ${men ? "dark:text-[#181917]" : ""}`}>{value}</span>
                </span>
              ))}
            </>
          )}
        </div>
        {loading && (
          <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-ink">
            <span className="h-9 w-9 animate-spin rounded-full border-2 border-line border-t-moss" />
            <p className="text-[15px]">Generating your AI avatar…</p>
          </div>
        )}
      </div>
      <figcaption className="mt-4 text-[14px] text-ink-2">
        {!imageSrc ? "Example mannequin" : isSample ? "Sample, not AI" : "Your AI avatar"}
      </figcaption>
    </figure>
  );
}
