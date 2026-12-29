"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, RotateCcw, Save } from "lucide-react";
import ColorsToAvoid from "@/components/colorPalleteCompoenets/ColorsToAvoid";
import LikedColours from "@/components/colorPalleteCompoenets/LikedColours";
import OutfitIdeas from "@/components/colorPalleteCompoenets/OutfitIdeas";
import PersonalUndertonePanel from "@/components/colorPalleteCompoenets/PersonalUndertonePanel";
import SeasonHarmonisationSet from "@/components/colorPalleteCompoenets/SeasonHarmonisationSet";
import PhotoConsentNotice from "@/components/studio/PhotoConsentNotice";
import { getApiErrorMessage } from "@/config/ApiConfig";
import {
  analyseColours,
  getPalette,
  previewPalette,
  resetPalette,
  saveLikedColours,
  savePalette,
  type ColourReading,
  type ContrastLevel,
  type PaletteResponse,
  type PaletteUpdatePayload,
  type Undertone,
} from "@/lib/paletteApi";
import { listPhotos, uploadPhoto, validatePhotoFile, type PhotoResponse } from "@/lib/photoApi";
import { fetchProfile, type ProfileResponse } from "@/lib/profileApi";

const settingsOf = (p: PaletteResponse): PaletteUpdatePayload => ({
  undertone: p.undertone,
  lightness: p.lightness,
  contrast: p.contrast,
  photo_skin_hex: p.photo_skin_hex,
});

export default function ColorSeasonPage() {
  const [palette, setPalette] = useState<PaletteResponse | null>(null);
  const [settings, setSettings] = useState<PaletteUpdatePayload | null>(null);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [photo, setPhoto] = useState<PhotoResponse | null>(null);
  const [liked, setLiked] = useState<string[]>([]);
  const [version, setVersion] = useState(0);
  const [reading, setReading] = useState<ColourReading | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [status, setStatus] = useState("");
  const pending = useRef<{ timer?: ReturnType<typeof setTimeout>; request?: AbortController }>({});

  useEffect(() => {
    let cancelled = false;
    Promise.all([getPalette(), fetchProfile(), listPhotos()])
      .then(([saved, prof, photos]) => {
        if (cancelled) return;
        setPalette(saved);
        setSettings(settingsOf(saved));
        setLiked(saved.liked_colours);
        setProfile(prof);
        setPhoto(photos[0] ?? null);
        setError("");
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getApiErrorMessage(err, "Could not load your colours."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function stopPreview() {
    clearTimeout(pending.current.timer);
    pending.current.request?.abort();
    pending.current = {};
  }
  useEffect(() => stopPreview, []);

  /** Show the new colours straight away. Nothing is stored until Save. */
  function change(next: PaletteUpdatePayload) {
    setSettings(next);
    setDirty(true);
    setStatus("");
    stopPreview();
    const request = new AbortController();
    pending.current = {
      request,
      timer: setTimeout(() => {
        previewPalette(next, request.signal)
          .then((shown) => {
            if (!request.signal.aborted) setPalette(shown);
          })
          .catch((err: unknown) => {
            if (!request.signal.aborted) setError(getApiErrorMessage(err, "Could not update the colours."));
          });
      }, 150),
    };
  }

  async function store(action: () => Promise<PaletteResponse>, message: string) {
    stopPreview();
    setSaving(true);
    setError("");
    try {
      const saved = await action();
      setPalette(saved);
      setSettings(settingsOf(saved));
      setDirty(false);
      setStatus(message);
      setVersion((n) => n + 1);
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not save your colours."));
    } finally {
      setSaving(false);
    }
  }

  async function analyse(target: PhotoResponse) {
    stopPreview();
    setBusy(true);
    setPhotoError("");
    setStatus("");
    try {
      const result = await analyseColours(target.id);
      setReading(result);
      setPalette(result.palette);
      const read = { ...settingsOf(result.palette), source: "photo" as const };
      setSettings(read);
      setDirty(true);
      // A clear reading is saved at once, so the shop and stylist follow it straight away.
      if (result.confidence >= 0.5) {
        await store(() => savePalette(read), "Saved from your photo. The shop now shows these colours first.");
      }
    } catch (err) {
      setPhotoError(getApiErrorMessage(err, "Could not read that photo."));
    } finally {
      setBusy(false);
    }
  }

  async function changeLiked(names: string[]) {
    const before = liked;
    setLiked(names);
    setSaving(true);
    setError("");
    try {
      setLiked((await saveLikedColours(names)).liked_colours);
      setVersion((n) => n + 1);
    } catch (err) {
      setLiked(before);
      setError(getApiErrorMessage(err, "Could not save the colours you like."));
    } finally {
      setSaving(false);
    }
  }

  async function upload(file: File) {
    if (profile && !profile.consent_photo_processing) {
      setPhotoError("Allow photo processing above first.");
      return;
    }
    const problem = validatePhotoFile(file);
    setPhotoError(problem ?? "");
    if (problem) return;
    setBusy(true);
    try {
      const saved = await uploadPhoto(file);
      setPhoto(saved);
      setReading(null);
      await analyse(saved);
    } catch (err) {
      setPhotoError(getApiErrorMessage(err, "Could not upload your photo."));
    } finally {
      setBusy(false);
    }
  }

  if (!palette || !settings || !profile) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-16 text-[13px] text-[#5F605B] sm:px-8">
        {loading ? (
          <p className="flex items-center gap-2.5">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading your colours…
          </p>
        ) : (
          <div role="alert" className="rounded-2xl border border-red-100 bg-red-50 p-6 text-red-700">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setReloadKey((key) => key + 1);
              }}
              className="mt-3 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-[12px] font-semibold"
            >
              Try again
            </button>
          </div>
        )}
      </main>
    );
  }

  const field =
    "w-full rounded-lg border border-[#E2DED4] bg-white px-3 py-2 text-[13px] text-[#181917] outline-none focus:border-[#5C6B52]";

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-7 pb-16 sm:px-8">
      <header className="mb-6">
        <h1 className="font-serif text-[30px] font-medium tracking-[-0.01em] text-[#181917]">Colour palette</h1>
        <p className="mt-1 text-[13px] text-[#5F605B]">
          Read your colours from a photo, or set them yourself. Photo readings depend on the light, so adjust them if
          they look off.
        </p>
      </header>

      {!profile.consent_photo_processing && (
        <div className="mb-4">
          <PhotoConsentNotice
            profile={profile}
            onAllowed={(updated) => {
              setProfile(updated);
              setPhotoError("");
            }}
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[270px_1fr_270px] md:items-start">
        <PersonalUndertonePanel
          palette={palette}
          photo={photo}
          reading={reading}
          busy={busy}
          error={photoError}
          onUpload={(file) => {
            void upload(file);
          }}
          onAnalyse={() => {
            if (photo) void analyse(photo);
          }}
        />
        <div className="space-y-4">
          <section className="rounded-2xl border border-[#E2DED4] bg-white p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[16px] font-bold">Fine-tune</h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setReading(null);
                    void store(resetPalette, "Back to the starting palette.");
                  }}
                  disabled={saving || busy}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2DED4] px-3 py-2 text-[12px] font-semibold text-[#5F605B] hover:bg-[#F7F5F0] disabled:opacity-60"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void store(() => savePalette(settings), "Saved. The shop and stylist will use these colours.");
                  }}
                  disabled={saving || busy}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#181917] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#2F312C] disabled:opacity-60"
                >
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save
                </button>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="text-[12px] font-medium text-[#5F605B]">
                Undertone
                <select
                  value={settings.undertone}
                  onChange={(e) => change({ ...settings, source: "manual", undertone: e.target.value as Undertone })}
                  className={`mt-1 ${field}`}
                >
                  <option value="warm">Warm</option>
                  <option value="cool">Cool</option>
                  <option value="neutral">Neutral</option>
                  <option value="uncertain">Not sure</option>
                </select>
              </label>
              <label className="text-[12px] font-medium text-[#5F605B]">
                Skin lightness ({settings.lightness})
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={settings.lightness}
                  onChange={(e) => change({ ...settings, source: "manual", lightness: Number(e.target.value) })}
                  className="mt-3 w-full accent-[#181917]"
                />
              </label>
              <label className="text-[12px] font-medium text-[#5F605B]">
                Contrast
                <select
                  value={settings.contrast}
                  onChange={(e) => change({ ...settings, source: "manual", contrast: e.target.value as ContrastLevel })}
                  className={`mt-1 ${field}`}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
            </div>
            <p role="status" className={`mt-3 text-[12px] ${error ? "text-red-600" : "text-[#5C6B52]"}`}>
              {error || status || (dirty ? "Not saved yet." : "")}
            </p>
          </section>
          <SeasonHarmonisationSet palette={palette} />
          <LikedColours
            choices={palette.colour_choices}
            liked={liked}
            busy={saving}
            onChange={(names) => {
              void changeLiked(names);
            }}
          />
        </div>
        <ColorsToAvoid palette={palette} />
      </div>
      <div className="mt-4">
        <OutfitIdeas version={String(version)} />
      </div>
    </main>
  );
}
