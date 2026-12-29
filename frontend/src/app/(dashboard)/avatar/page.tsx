// app/avatar/page.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, RefreshCw, Save, Shirt, Sparkles, Trash2 } from "lucide-react";
import FaceScanCard from "@/components/avatarComponents/FaceScanCard";
import MannequinPreview from "@/components/avatarComponents/MannequinPreview";
import TailoringMetrics, { type BodyMetrics } from "@/components/avatarComponents/TailoringMetrics";
import AdultCheck from "@/components/studio/AdultCheck";
import PhotoConsentNotice from "@/components/studio/PhotoConsentNotice";
import SkinTonePanel, { type SkinChoice } from "@/components/studio/SkinTonePanel";
import { getApiErrorMessage } from "@/config/ApiConfig";
import {
  createAvatar,
  deleteAiImage,
  getAiStatus,
  listAiImages,
  type AiImage,
  type AvatarFrame,
} from "@/lib/aiApi";
import { savePalette } from "@/lib/paletteApi";
import {
  deletePhoto,
  listPhotos,
  uploadPhoto,
  validatePhotoFile,
  type PhotoResponse,
} from "@/lib/photoApi";
import {
  buildProfileUpdatePayload,
  fetchProfile,
  saveProfile,
  type ProfileResponse,
} from "@/lib/profileApi";

const DEFAULTS: BodyMetrics = { height: 165, bust: 86, waist: 68, hips: 92 };
const FRAME_FOR = { feminine: "women", masculine: "men" } as const;

export default function AvatarPage() {
  const [metrics, setMetrics] = useState(DEFAULTS);
  const [frame, setFrame] = useState<AvatarFrame>("neutral");
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [photo, setPhoto] = useState<PhotoResponse | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [skin, setSkin] = useState<SkinChoice>({ hex: null, settings: null });
  const [adult, setAdult] = useState(false);
  const [avatar, setAvatar] = useState<AiImage | null>(null);
  const [history, setHistory] = useState<AiImage[]>([]);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchProfile(), listPhotos(), listAiImages("avatar"), getAiStatus()])
      .then(([prof, photos, avatars, status]) => {
        if (cancelled) return;
        setProfile(prof);
        setPhoto(photos[0] ?? null);
        setHistory(avatars);
        setAvatar(avatars[0] ?? null);
        setLive(status.avatar_live);
        setMetrics({
          height: Math.round(prof.height_cm ?? DEFAULTS.height),
          bust: Math.round(prof.chest_cm ?? DEFAULTS.bust),
          waist: Math.round(prof.waist_cm ?? DEFAULTS.waist),
          hips: Math.round(prof.hips_cm ?? DEFAULTS.hips),
        });
        if (prof.gender_presentation === "feminine" || prof.gender_presentation === "masculine") {
          setFrame(FRAME_FOR[prof.gender_presentation]);
        }
        setLoadError("");
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(getApiErrorMessage(err, "Could not open the avatar studio."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  async function handleUpload(file: File) {
    if (profile && !profile.consent_photo_processing) {
      setUploadError("Enable photo processing consent before uploading a photo.");
      return;
    }
    const problem = validatePhotoFile(file);
    setUploadError(problem);
    if (problem) return;
    setUploading(true);
    try {
      setPhoto(await uploadPhoto(file));
      setAdult(false);
    } catch (err) {
      setUploadError(getApiErrorMessage(err, "Could not upload your photo."));
    } finally {
      setUploading(false);
    }
  }

  async function handleDeletePhoto() {
    if (!photo) return;
    setUploadError(null);
    try {
      await deletePhoto(photo.id);
      setPhoto((await listPhotos())[0] ?? null);
      setAdult(false);
    } catch (err) {
      setUploadError(getApiErrorMessage(err, "Could not delete the photo."));
    }
  }

  async function handleGenerate(regenerate = false) {
    if (!photo || generating) return;
    setGenerating(true);
    setError("");
    try {
      const made = await createAvatar({
        photo_id: photo.id,
        frame,
        height_cm: metrics.height,
        chest_cm: metrics.bust,
        waist_cm: metrics.waist,
        hips_cm: metrics.hips,
        skin_hex: skin.hex,
        adult_confirmed: adult,
        regenerate,
      });
      setAvatar(made);
      setHistory((current) => [made, ...current.filter((item) => item.id !== made.id)]);
      // Try-on, size advice and the shop read these from the profile and palette.
      if (skin.settings) await savePalette(skin.settings);
      await handleSaveMetrics();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not make your avatar. Please try again."));
    } finally {
      setGenerating(false);
    }
  }

  async function handleDeleteAvatar(id: string) {
    setError("");
    try {
      await deleteAiImage(id);
      const left = history.filter((item) => item.id !== id);
      setHistory(left);
      setAvatar((current) => (current?.id === id ? (left[0] ?? null) : current));
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not delete that avatar."));
    }
  }

  async function handleSaveMetrics() {
    if (!profile) return;
    setSaving(true);
    setError("");
    try {
      setProfile(
        await saveProfile(
          buildProfileUpdatePayload(profile, {
            height_value: metrics.height,
            height_unit: "cm",
            chest_cm: metrics.bust,
            waist_cm: metrics.waist,
            hips_cm: metrics.hips,
          }),
        ),
      );
      setSaved(true);
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not save your measurements."));
    } finally {
      setSaving(false);
    }
  }

  if (loading || loadError || !profile) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-16 text-[13px] text-[#5F605B] sm:px-8">
        {loading ? (
          <p className="flex items-center gap-2.5">
            <Loader2 className="h-4 w-4 animate-spin" /> Opening the avatar studio…
          </p>
        ) : (
          <div role="alert" className="rounded-2xl border border-red-100 bg-red-50 p-6 text-red-700">
            <p>{loadError || "Could not open the avatar studio."}</p>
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

  const made = avatar?.details ?? null;
  const changed =
    made !== null &&
    (made.height_cm !== metrics.height ||
      made.chest_cm !== metrics.bust ||
      made.waist_cm !== metrics.waist ||
      made.hips_cm !== metrics.hips ||
      made.frame !== frame ||
      (photo !== null && made.skin_hex !== skin.hex));
  const missing = !photo ? "Upload your photo first" : !adult ? "Tick the box to continue" : "";

  return (
    <main className="mx-auto max-w-6xl min-h-screen px-4 py-7 pb-16 sm:px-8">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[30px] font-medium tracking-[-0.01em] text-[#181917]">
            Avatar studio
          </h1>
          <p className="mt-1 text-[13px] text-[#5F605B]">
            Turn one photo and your measurements into a fitting avatar.
          </p>
        </div>
        <div className="flex items-center gap-1.5" role="group" aria-label="Avatar frame">
          {(["women", "men", "neutral"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={frame === mode}
              onClick={() => setFrame(mode)}
              className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                frame === mode
                  ? "bg-[#181917] text-[#F7F5F0]"
                  : "border border-[#E2DED4] bg-white text-[#5F605B] hover:bg-[#F7F5F0]"
              }`}
            >
              {mode === "men" ? "Men's" : mode === "women" ? "Women's" : "Neutral"}
            </button>
          ))}
        </div>
      </header>

      <div className="flex flex-col gap-4 xl:grid xl:grid-cols-[270px_1fr_300px] xl:items-start">
        <div className="flex flex-col gap-4">
          {!profile.consent_photo_processing && (
            <PhotoConsentNotice
              profile={profile}
              onAllowed={(updated) => {
                setProfile(updated);
                setUploadError(null);
              }}
            />
          )}
          <FaceScanCard
            onUpload={(file) => {
              void handleUpload(file);
            }}
            uploading={uploading}
            uploadedName={photo ? `${photo.width} x ${photo.height} photo uploaded` : null}
            error={uploadError}
          />
          {photo && (
            <div className="rounded-2xl border border-[#E2DED4] bg-white p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="text-[12.5px] font-bold text-[#181917]">Your photo</h2>
                <button
                  type="button"
                  onClick={() => {
                    void handleDeletePhoto();
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5F605B] hover:text-red-600"
                >
                  <Trash2 className="h-3 w-3" /> Delete photo
                </button>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.url}
                alt="Uploaded profile photo"
                className="max-h-56 w-full rounded-xl border border-[#E2DED4] object-contain"
              />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3">
          {error && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[12px] text-red-700">
              {error}
            </div>
          )}
          <MannequinPreview
            bust={metrics.bust}
            waist={metrics.waist}
            hips={metrics.hips}
            frameMode={frame}
            imageSrc={avatar?.url ?? null}
            isSample={avatar?.is_sample ?? false}
            loading={generating}
          />
          {made && !generating && (
            <div
              data-testid="avatar-details"
              className={`rounded-xl px-4 py-3 text-[12px] leading-relaxed ${
                changed ? "bg-[#FBF3E2] text-[#6b5320]" : "bg-[#ECEDE4] text-[#181917]"
              }`}
            >
              <p>
                Made for {made.height_cm} cm tall, bust or chest {made.chest_cm}, waist {made.waist_cm}, hips{" "}
                {made.hips_cm}, {made.skin_hex ? "with your corrected skin tone" : "with the skin tone in the photo"}.
              </p>
              {changed && (
                <p className="mt-1 font-semibold">
                  You changed something since. Press “Update my avatar” to put it in the picture.
                </p>
              )}
            </div>
          )}
          {avatar && !generating && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  void handleGenerate(true);
                }}
                disabled={Boolean(missing)}
                title={missing || undefined}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2DED4] bg-white py-3 text-[12.5px] font-semibold text-[#181917] hover:bg-[#F7F5F0] disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Make a new one
              </button>
              <Link
                href="/try-on"
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#181917] py-3 text-[12.5px] font-semibold text-white hover:bg-[#2F312C]"
              >
                <Shirt className="h-3.5 w-3.5" /> Try clothes on <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
          {history.length > 0 && (
            <ul className="flex gap-2.5 overflow-x-auto pb-1" aria-label="Your avatars">
              {history.slice(0, 8).map((item) => (
                <li key={item.id} className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setAvatar(item)}
                    aria-label="Show this avatar"
                    aria-pressed={avatar?.id === item.id}
                    className={`block h-24 w-[72px] overflow-hidden rounded-lg border-2 ${
                      avatar?.id === item.id ? "border-[#181917]" : "border-[#E2DED4]"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.url} alt="" className="h-full w-full object-cover" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void handleDeleteAvatar(item.id);
                    }}
                    aria-label="Delete this avatar"
                    className="absolute right-1 top-1 rounded-md bg-white/90 p-1 text-[#5F605B] hover:text-red-600"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-col gap-4">
          {photo && profile.consent_photo_processing && (
            <SkinTonePanel key={photo.id} photoId={photo.id} onChange={setSkin} />
          )}
          <TailoringMetrics
            value={metrics}
            onChange={(next) => {
              setMetrics(next);
              setSaved(false);
            }}
          />
          <button
            type="button"
            onClick={() => {
              void handleSaveMetrics();
            }}
            disabled={saving || saved}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2DED4] bg-white py-2.5 text-[12px] font-semibold text-[#181917] hover:bg-[#F7F5F0] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saved ? "Measurements saved" : saving ? "Saving…" : "Save measurements for size advice"}
          </button>
          {photo && <AdultCheck checked={adult} onChange={setAdult} />}
          <button
            type="button"
            onClick={() => {
              void handleGenerate();
            }}
            disabled={Boolean(missing) || generating}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#181917] py-3.5 text-[13.5px] font-semibold text-white hover:bg-[#2F312C] disabled:cursor-not-allowed disabled:bg-[#B9BFB0]"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {generating ? "Making your avatar…" : missing || (avatar && changed ? "Update my avatar" : "Create my avatar")}
          </button>
          {!live && (
            <p className="text-[11.5px] leading-relaxed text-[#5F605B]">
              Live AI is switched off, so you will see a labelled sample instead of an AI avatar.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
