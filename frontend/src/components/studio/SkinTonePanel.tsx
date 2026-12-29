"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { getApiErrorMessage } from "@/config/ApiConfig";
import {
  analyseColours,
  getPalette,
  previewPalette,
  type ColourReading,
  type PaletteUpdatePayload,
  type Undertone,
} from "@/lib/paletteApi";

export interface SkinChoice {
  /** The corrected colour, or null when the photo's own colour is used. */
  hex: string | null;
  /** Colour settings to save with it, or null when nothing was changed here. */
  settings: PaletteUpdatePayload | null;
}

// 20 slider steps are 12 points of lightness: enough to undo bad light, not to change the person.
const RANGE = 20;

/** Skin tone read from the photo, with a small correction for the light. Use a key per photo. */
export default function SkinTonePanel({
  photoId,
  onChange,
}: {
  photoId: string;
  onChange: (choice: SkinChoice) => void;
}) {
  const [reading, setReading] = useState<ColourReading | null>(null);
  const [settings, setSettings] = useState<PaletteUpdatePayload | null>(null);
  const [hex, setHex] = useState("");
  const [problem, setProblem] = useState("");
  const pending = useRef<{ timer?: ReturnType<typeof setTimeout>; request?: AbortController }>({});
  const report = useRef(onChange);
  useEffect(() => {
    report.current = onChange;
  }, [onChange]);

  useEffect(() => {
    let cancelled = false;
    const waiting = pending.current;
    Promise.all([analyseColours(photoId), getPalette()])
      .then(([read, saved]) => {
        if (cancelled) return;
        const mine =
          saved.photo_skin_hex === read.skin_hex && Math.abs(saved.lightness - read.lightness) <= RANGE;
        const start = mine ? saved : read.palette;
        setReading(read);
        setSettings({
          undertone: start.undertone,
          lightness: start.lightness,
          contrast: saved.contrast,
          photo_skin_hex: read.skin_hex,
        });
        setHex(start.skin_hex);
        report.current({ hex: start.skin_hex === read.skin_hex ? null : start.skin_hex, settings: null });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setProblem(getApiErrorMessage(err, "Could not read the skin tone from this photo."));
        report.current({ hex: null, settings: null });
      });
    return () => {
      cancelled = true;
      clearTimeout(waiting.timer);
      waiting.request?.abort();
    };
  }, [photoId]);

  function change(next: PaletteUpdatePayload) {
    if (!reading) return;
    setSettings(next);
    clearTimeout(pending.current.timer);
    pending.current.request?.abort();
    const request = new AbortController();
    pending.current.request = request;
    pending.current.timer = setTimeout(() => {
      previewPalette(next, request.signal)
        .then((shown) => {
          if (request.signal.aborted) return;
          setHex(shown.skin_hex);
          setProblem("");
          report.current({ hex: shown.skin_hex === reading.skin_hex ? null : shown.skin_hex, settings: next });
        })
        .catch((err: unknown) => {
          if (!request.signal.aborted) setProblem(getApiErrorMessage(err, "Could not update the skin tone."));
        });
    }, 150);
  }

  return (
    <section aria-label="Skin tone" className="rounded-2xl border border-[#E7E3DC] bg-white p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-[14px] font-bold text-[#000000]">Your skin tone</h2>
        {reading && settings && hex !== reading.skin_hex && (
          <button
            type="button"
            onClick={() =>
              change({ ...settings, undertone: reading.palette.undertone, lightness: reading.palette.lightness })
            }
            className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#6A6A66] hover:text-[#3D4A35]"
          >
            <RotateCcw className="h-3 w-3" /> Same as photo
          </button>
        )}
      </div>
      {!reading || !settings ? (
        problem ? (
          <p className="text-[12px] leading-relaxed text-[#6A6A66]">
            {problem} Your avatar will copy the skin tone in the photo as it is.
          </p>
        ) : (
          <p className="flex items-center gap-2 text-[12px] text-[#6A6A66]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Reading it from your photo…
          </p>
        )
      ) : (
        <>
          <div className="mb-3 grid grid-cols-2 gap-2 text-[11.5px] text-[#6A6A66]">
            <div>
              <div className="mb-1 h-9 rounded-lg border border-black/10" style={{ background: reading.skin_hex }} />
              In your photo
            </div>
            <div>
              <div
                data-testid="skin-used"
                data-hex={hex}
                className="mb-1 h-9 rounded-lg border border-black/10"
                style={{ background: hex }}
              />
              Used for you
            </div>
          </div>
          <label className="block text-[12px] text-[#6A6A66]">
            Darker or lighter
            <input
              type="range"
              aria-label="Skin tone, darker or lighter"
              min={Math.max(0, reading.lightness - RANGE)}
              max={Math.min(100, reading.lightness + RANGE)}
              value={settings.lightness}
              onChange={(e) => change({ ...settings, lightness: Number(e.target.value) })}
              className="mt-2 w-full accent-[#3D4A35]"
            />
          </label>
          <label className="mt-2 block text-[12px] text-[#6A6A66]">
            Undertone
            <select
              aria-label="Skin undertone"
              value={settings.undertone}
              onChange={(e) => change({ ...settings, undertone: e.target.value as Undertone })}
              className="mt-1 w-full rounded-lg border border-[#E7E3DC] bg-white px-3 py-2 text-[13px] text-[#1E1E1E]"
            >
              <option value="warm">Warm</option>
              <option value="neutral">Neutral</option>
              <option value="cool">Cool</option>
              <option value="uncertain">Not sure</option>
            </select>
          </label>
          {problem && (
            <p role="alert" className="mt-2 text-[12px] text-red-600">
              {problem}
            </p>
          )}
          <p className="mt-3 text-[11.5px] leading-relaxed text-[#6A6A66]">
            Correct it if the light in your photo was off. Creating your avatar also saves it for your colours and the
            shop.
          </p>
        </>
      )}
    </section>
  );
}
