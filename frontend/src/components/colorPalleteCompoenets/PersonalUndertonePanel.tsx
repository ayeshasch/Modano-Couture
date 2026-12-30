"use client";

import { Camera, Upload } from "lucide-react";
import Button from "@/components/ui/Button";
import { ErrorNote } from "@/components/ui/States";
import { useFilePicker } from "@/components/ui/Upload";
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
  const picker = useFilePicker(onUpload, busy);
  const rows: [string, string][] = [
    ["Undertone", palette.undertone],
    ["Contrast", palette.contrast],
    ...(reading ? ([["Skin tone", reading.tone_bucket]] as [string, string][]) : []),
  ];

  return (
    <section aria-label="Your colour season" className="flex flex-col items-center text-center">
      {photo ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img src={photo.url} alt="Your photo" className="h-44 w-44 rounded-full bg-sunken object-cover object-top" />
      ) : (
        <div className="flex h-44 w-44 items-center justify-center rounded-full bg-sunken text-ink-3">
          <Camera className="h-9 w-9" strokeWidth={1.2} aria-hidden />
        </div>
      )}
      <p className="mt-6 text-[15px] text-ink-2">Your colour season</p>
      <h2 key={palette.season} className="reveal mt-0.5 font-serif text-[34px] italic leading-tight tracking-[-0.01em] text-ink">
        {palette.season}
      </h2>
      <dl className="mt-5 w-full divide-y divide-line border-y border-line text-[15px]">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between py-2.5">
            <dt className="text-ink-2">{label}</dt>
            <dd className="capitalize text-ink">{value.replace(/_/g, " ")}</dd>
          </div>
        ))}
        {palette.photo_skin_hex && (
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-ink-2">Read from photo</dt>
            <dd className="h-6 w-12 rounded-md" style={{ background: palette.photo_skin_hex }} />
          </div>
        )}
        {palette.source !== "default" && (
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-ink-2">Your skin tone</dt>
            <dd
              data-testid="palette-skin"
              className="h-6 w-12 rounded-md transition-colors duration-300"
              style={{ background: palette.skin_hex }}
            />
          </div>
        )}
      </dl>
      {reading && <p className="reveal mt-4 text-left text-[14.5px] leading-relaxed text-ink-2">{reading.guidance}</p>}
      {error && <ErrorNote className="mt-4 w-full text-left">{error}</ErrorNote>}
      <div className="mt-5 w-full space-y-2.5">
        {photo && (
          <Button look="key" className="w-full !whitespace-normal" onClick={onAnalyse} disabled={busy} busy={busy}>
            {busy ? "Reading your photo…" : "Find my colours from this photo"}
          </Button>
        )}
        <Button
          look="outline"
          className="w-full"
          onClick={picker.open}
          disabled={busy}
          icon={<Upload className="h-4 w-4" strokeWidth={1.6} aria-hidden />}
        >
          {photo ? "Use another photo" : "Add your photo"}
        </Button>
      </div>
      {picker.input("Upload a photo for colours")}
    </section>
  );
}
