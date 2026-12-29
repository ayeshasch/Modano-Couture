// app/color-palette/page.tsx
"use client";

import { useEffect, useState } from "react";
import { Loader2, RotateCcw, Save } from "lucide-react";
import ColorSeasonHeader from "@/components/colorPalleteCompoenets/ColorSeasonHeader";
import ColorsToAvoid from "@/components/colorPalleteCompoenets/ColorsToAvoid";
import PersonalUndertonePanel from "@/components/colorPalleteCompoenets/PersonalUndertonePanel";
import SeasonHarmonisationSet from "@/components/colorPalleteCompoenets/SeasonHarmonisationSet";
import { SEASON_DATA } from "@/components/colorPalleteCompoenets/seasonData";
import { getApiErrorMessage } from "@/config/ApiConfig";
import {
  getPalette,
  resetPalette,
  savePalette,
  type ContrastLevel,
  type PaletteResponse,
  type Undertone,
} from "@/lib/paletteApi";

export default function ColorSeasonPage() {
  const [season, setSeason] = useState("Warm Autumn");
  const [undertone, setUndertone] = useState<Undertone>("neutral");
  const [lightness, setLightness] = useState(50);
  const [contrast, setContrast] = useState<ContrastLevel>("medium");
  const [palette, setPalette] = useState<PaletteResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    getPalette()
      .then((res) => {
        if (cancelled) return;
        setPalette(res);
        setUndertone(res.undertone);
        setLightness(res.lightness);
        setContrast(res.contrast);
        if (SEASON_DATA[res.season]) {
          setSeason(res.season);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(getApiErrorMessage(err, "Could not load your palette."));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSave() {
    setError("");
    setStatusMessage("");
    setSaving(true);
    try {
      const updated = await savePalette({
        undertone,
        lightness,
        contrast,
        season,
      });
      setPalette(updated);
      setStatusMessage("Palette preferences saved.");
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not save palette."));
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setError("");
    setStatusMessage("");
    setSaving(true);
    try {
      const reset = await resetPalette();
      setPalette(reset);
      setUndertone(reset.undertone);
      setLightness(reset.lightness);
      setContrast(reset.contrast);
      setSeason("Warm Autumn");
      setStatusMessage("Palette reset to default.");
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not reset palette."));
    } finally {
      setSaving(false);
    }
  }

  const data = SEASON_DATA[season] ?? SEASON_DATA["Warm Autumn"];

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-5 py-7 pb-16 sm:px-9">
      <ColorSeasonHeader season={season} setSeason={setSeason} />

      <section className="mb-5 rounded-2xl border border-[#E7E3DC] bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[14px] font-semibold text-[#1E1E1E]">
              Manual Palette Refinement
            </h2>
            <p className="text-[11.5px] text-[#9B9690]">
              Heuristic colour guidance — adjust undertone, lightness, and contrast without AI calls.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                void handleReset();
              }}
              disabled={saving || loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E3DC] bg-white px-3 py-1.5 text-[11.5px] font-semibold text-[#6A6A66] hover:bg-[#FAF8F4] disabled:opacity-60"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => {
                void handleSave();
              }}
              disabled={saving || loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E1E1E] px-3.5 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#333] disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {saving ? "Saving…" : "Save Palette"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6A6A66]">
              Undertone
            </label>
            <select
              value={undertone}
              onChange={(e) => setUndertone(e.target.value as Undertone)}
              className="w-full rounded-lg border border-[#E7E3DC] bg-white px-3 py-2 text-[13px] text-[#1E1E1E] outline-none focus:border-[#8E6A4E]"
            >
              <option value="warm">Warm</option>
              <option value="cool">Cool</option>
              <option value="neutral">Neutral</option>
              <option value="uncertain">Uncertain</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6A6A66]">
              Lightness ({lightness})
            </label>
            <input
              type="range"
              min={0}
              max={100}
              value={lightness}
              onChange={(e) => setLightness(Number(e.target.value))}
              className="mt-2 w-full accent-[#8E6A4E]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6A6A66]">
              Contrast
            </label>
            <select
              value={contrast}
              onChange={(e) => setContrast(e.target.value as ContrastLevel)}
              className="w-full rounded-lg border border-[#E7E3DC] bg-white px-3 py-2 text-[13px] text-[#1E1E1E] outline-none focus:border-[#8E6A4E]"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>

        {error && <p className="mt-3 text-[12px] text-red-600">{error}</p>}
        {statusMessage && (
          <p className="mt-3 text-[12px] text-[#5C7A4E]">{statusMessage}</p>
        )}

        {palette && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#F0ECE4] pt-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6A6A66]">
              Persisted ({palette.season}):
            </span>
            {palette.best_colours.map((c) => (
              <span
                key={c.hex}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E3DC] bg-[#FDFCFA] px-2.5 py-0.5 text-[11px] text-[#1E1E1E]"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full border border-black/10"
                  style={{ backgroundColor: c.hex }}
                />
                {c.name}
              </span>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[280px_1fr_280px]">
        <PersonalUndertonePanel data={data} />
        <SeasonHarmonisationSet data={data} />
        <ColorsToAvoid data={data} />
      </div>
    </main>
  );
}
