"use client";

import { useRef } from "react";
import { Camera, Loader2, Upload } from "lucide-react";
import type { ColourReading, PaletteResponse } from "@/lib/paletteApi";
import type { PhotoResponse } from "@/lib/photoApi";

/** The photo reading on the left of the colour page. */
export default function PersonalUndertonePanel({
  palette,
  photo,
  reading,
  busy,
  error,
  onUpload,
  onAnalyse,
}: {
  palette: PaletteResponse;
  photo: PhotoResponse | null;
  reading: ColourReading | null;
  busy: boolean;
  error: string;
  onUpload: (file: File) => void;
  onAnalyse: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const rows: [string, string][] = [
    ["Undertone", palette.undertone],
    ["Contrast", palette.contrast],
    ...(reading ? ([["Skin tone", reading.tone_bucket]] as [string, string][]) : []),
  ];

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[#E2DED4] bg-white p-5">
      <div className="flex justify-center">
        {photo ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={photo.url} alt="Your photo" className="h-32 w-32 rounded-full border border-[#E2DED4] object-cover object-top" />
        ) : (
          <div className="flex h-32 w-32 items-center justify-center rounded-full bg-[#F1EEE6] text-[#85857E]">
            <Camera className="h-8 w-8" />
          </div>
        )}
      </div>
      <div className="text-center">
        <p className="text-[11.5px] text-[#5F605B]">Your colour season</p>
        <h2 className="font-serif text-[24px] font-medium text-[#181917]">{palette.season}</h2>
      </div>
      <dl className="flex flex-col gap-2 rounded-xl bg-[#ECEDE4] p-3 text-[12px]">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between">
            <dt className="text-[#5F605B]">{label}</dt>
            <dd className="font-semibold capitalize text-[#181917]">{value.replace(/_/g, " ")}</dd>
          </div>
        ))}
        {palette.photo_skin_hex && (
          <div className="flex items-center justify-between">
            <dt className="text-[#5F605B]">Read from photo</dt>
            <dd className="h-4 w-8 rounded border border-black/10" style={{ background: palette.photo_skin_hex }} />
          </div>
        )}
        {palette.source !== "default" && (
          <div className="flex items-center justify-between">
            <dt className="text-[#5F605B]">Your skin tone</dt>
            <dd
              data-testid="palette-skin"
              className="h-4 w-8 rounded border border-black/10"
              style={{ background: palette.skin_hex }}
            />
          </div>
        )}
      </dl>
      {reading && <p className="text-[12px] leading-relaxed text-[#5F605B]">{reading.guidance}</p>}
      {error && (
        <p role="alert" className="text-[12px] text-red-600">
          {error}
        </p>
      )}
      {photo && (
        <button
          type="button"
          onClick={onAnalyse}
          disabled={busy}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#181917] py-2.5 text-[12.5px] font-semibold text-white hover:bg-[#2F312C] disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
          {busy ? "Reading your photo…" : "Find my colours from this photo"}
        </button>
      )}
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E2DED4] py-2.5 text-[12.5px] font-semibold text-[#181917] hover:bg-[#F7F5F0]"
      >
        <Upload className="h-3.5 w-3.5" /> {photo ? "Use another photo" : "Add your photo"}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png"
        aria-label="Upload a photo for colours"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onUpload(file);
          event.target.value = "";
        }}
      />
    </div>
  );
}
