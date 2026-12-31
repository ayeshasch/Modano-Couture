"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import Button from "@/components/ui/Button";
import { Range, Select } from "@/components/ui/Field";
import { ErrorNote } from "@/components/ui/States";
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
  /** Colour settings to save with it, or null when the photo could not be read. */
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
        const chosen: PaletteUpdatePayload = {
          undertone: start.undertone,
          lightness: start.lightness,
          contrast: saved.contrast,
          source: "photo",
          photo_skin_hex: read.skin_hex,
        };
        setSettings(chosen);
        setHex(start.skin_hex);
        report.current({ hex: start.skin_hex === read.skin_hex ? null : start.skin_hex, settings: chosen });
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
    <section aria-label="Skin tone" className="border-t border-line pt-6">
      <div className="mb-3 flex min-h-10 items-center justify-between gap-2">
        <h2 className="text-[17px] font-medium text-ink">Your skin tone</h2>
        {reading && settings && hex !== reading.skin_hex && (
          <Button
            look="quiet"
            size="sm"
            className="-mr-3"
            icon={<RotateCcw className="h-4 w-4" strokeWidth={1.6} aria-hidden />}
            onClick={() =>
              change({ ...settings, undertone: reading.palette.undertone, lightness: reading.palette.lightness })
            }
          >
            Same as photo
          </Button>
        )}
      </div>
      {!reading || !settings ? (
        problem ? (
          <p className="text-[14.5px] leading-relaxed text-ink-2">
            {problem} Your avatar will copy the skin tone in the photo as it is.
          </p>
        ) : (
          <p role="status" className="flex items-center gap-2.5 text-[14.5px] text-ink-2">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Reading it from your photo…
          </p>
        )
      ) : (
        <div className="reveal">
          <div className="mb-4 grid grid-cols-2 gap-3 text-[14px] text-ink-2">
            <div>
              <div className="mb-1.5 h-11 rounded-xl" style={{ background: reading.skin_hex }} />
              In your photo
            </div>
            <div>
              <div
                data-testid="skin-used"
                data-hex={hex}
                className="mb-1.5 h-11 rounded-xl transition-colors duration-300"
                style={{ background: hex }}
              />
              Used for you
            </div>
          </div>
          <label className="block text-[14px] text-ink-2">
            Darker or lighter
            <Range
              aria-label="Skin tone, darker or lighter"
              min={Math.max(0, reading.lightness - RANGE)}
              max={Math.min(100, reading.lightness + RANGE)}
              value={settings.lightness}
              onChange={(e) => change({ ...settings, lightness: Number(e.target.value) })}
            />
          </label>
          <label className="mt-2 block text-[14px] text-ink-2">
            Undertone
            <Select
              aria-label="Skin undertone"
              value={settings.undertone}
              onChange={(e) => change({ ...settings, undertone: e.target.value as Undertone })}
              className="mt-1.5"
            >
              <option value="warm">Warm</option>
              <option value="neutral">Neutral</option>
              <option value="cool">Cool</option>
              <option value="uncertain">Not sure</option>
            </Select>
          </label>
          {problem && <ErrorNote className="mt-3">{problem}</ErrorNote>}
          <p className="mt-3.5 text-[14px] leading-relaxed text-ink-2">
            Correct it if the light in your photo was off. Creating your avatar also saves it for your colours and the
            shop.
          </p>
        </div>
      )}
    </section>
  );
}
