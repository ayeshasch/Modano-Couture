"use client";

import { useEffect, useRef, useState } from "react";
import ColorsToAvoid from "@/components/colorPalleteCompoenets/ColorsToAvoid";
import LikedColours from "@/components/colorPalleteCompoenets/LikedColours";
import OutfitIdeas from "@/components/colorPalleteCompoenets/OutfitIdeas";
import PersonalUndertonePanel from "@/components/colorPalleteCompoenets/PersonalUndertonePanel";
import SeasonHarmonisationSet from "@/components/colorPalleteCompoenets/SeasonHarmonisationSet";
import PhotoConsentNotice from "@/components/studio/PhotoConsentNotice";
import Button from "@/components/ui/Button";
import { Field, Range, Select } from "@/components/ui/Field";
import { Page, PageHeading } from "@/components/ui/Page";
import { Loading, Problem } from "@/components/ui/States";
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
    // The words about the photo no longer describe what is chosen here.
    setReading(null);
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

  const heading = (
    <PageHeading
      sweep
      label="Your colour analysis"
      title="Colour Palette"
      intro="Read your colours from a photo, or set them yourself. Photo readings depend on the light, so adjust them if they look off."
    />
  );

  if (!palette || !settings || !profile) {
    return (
      <Page>
        {heading}
        {loading ? (
          <Loading>Loading your colours…</Loading>
        ) : (
          <Problem
            onRetry={() => {
              setLoading(true);
              setReloadKey((key) => key + 1);
            }}
          >
            {error}
          </Problem>
        )}
      </Page>
    );
  }

  return (
    <Page>
      {heading}

      {!profile.consent_photo_processing && (
        <div className="mb-9">
          <PhotoConsentNotice
            profile={profile}
            onAllowed={(updated) => {
              setProfile(updated);
              setPhotoError("");
            }}
          />
        </div>
      )}

      <div className="grid gap-x-10 gap-y-10 md:grid-cols-2 md:items-start xl:grid-cols-[250px_minmax(0,1fr)_300px] 2xl:gap-x-14">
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
        <div className="md:order-3 md:col-span-2 xl:order-none xl:col-span-1">
          <SeasonHarmonisationSet palette={palette} />
        </div>
        <div className="space-y-8">
          <section aria-label="Fine-tune">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="font-serif text-[26px] italic leading-tight text-ink">Fine-tune</h2>
              <div className="flex gap-1">
                <Button
                  look="quiet"
                  size="sm"
                  disabled={saving || busy}
                  onClick={() => {
                    setReading(null);
                    void store(resetPalette, "Back to the starting palette.");
                  }}
                >
                  Reset
                </Button>
                <Button
                  size="sm"
                  className="min-w-20"
                  busy={saving}
                  disabled={saving || busy}
                  onClick={() => {
                    void store(() => savePalette(settings), "Saved. The shop and stylist will use these colours.");
                  }}
                >
                  Save
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3.5">
              <Field label="Undertone">
                <Select
                  value={settings.undertone}
                  onChange={(e) => change({ ...settings, source: "manual", undertone: e.target.value as Undertone })}
                >
                  <option value="warm">Warm</option>
                  <option value="cool">Cool</option>
                  <option value="neutral">Neutral</option>
                  <option value="uncertain">Not sure</option>
                </Select>
              </Field>
              <Field label="Contrast">
                <Select
                  value={settings.contrast}
                  onChange={(e) => change({ ...settings, source: "manual", contrast: e.target.value as ContrastLevel })}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </Select>
              </Field>
            </div>
            <Field label={`Skin lightness (${settings.lightness})`} className="mt-4">
              <Range
                min={0}
                max={100}
                value={settings.lightness}
                onChange={(e) => change({ ...settings, source: "manual", lightness: Number(e.target.value) })}
              />
            </Field>
            <p role="status" className={`mt-2 min-h-[1.5em] text-[14.5px] ${error ? "text-danger" : "text-moss"}`}>
              {error || status || (dirty ? "Not saved yet." : "")}
            </p>
          </section>
          <ColorsToAvoid palette={palette} />
        </div>
      </div>

      <div className="mt-14 space-y-12">
        <LikedColours
          choices={palette.colour_choices}
          liked={liked}
          busy={saving}
          onChange={(names) => {
            void changeLiked(names);
          }}
        />
        <OutfitIdeas version={String(version)} />
      </div>
    </Page>
  );
}
