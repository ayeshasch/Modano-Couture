// app/avatar/page.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import FaceScanCard from "@/components/avatarComponents/FaceScanCard";
import MannequinPreview from "@/components/avatarComponents/MannequinPreview";
import TailoringMetrics, { type BodyMetrics } from "@/components/avatarComponents/TailoringMetrics";
import AdultCheck from "@/components/studio/AdultCheck";
import PhotoConsentNotice from "@/components/studio/PhotoConsentNotice";
import SkinTonePanel, { type SkinChoice } from "@/components/studio/SkinTonePanel";
import Button, { IconButton } from "@/components/ui/Button";
import { buttonClass } from "@/components/ui/buttonStyles";
import { Page, PageHeading } from "@/components/ui/Page";
import Segmented from "@/components/ui/Segmented";
import { ErrorNote, Loading, Problem } from "@/components/ui/States";
import { getApiErrorMessage } from "@/config/ApiConfig";
import {
  chooseAvatar,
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
  /** False until the member gives a measurement: then the photo decides the body. */
  const [measured, setMeasured] = useState(false);
  const [estimated, setEstimated] = useState(false);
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
  const [choosing, setChoosing] = useState(false);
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
        setAvatar(avatars.find((item) => item.is_current) ?? avatars[0] ?? null);
        setLive(status.avatar_live);
        setMeasured(Boolean(prof.height_cm || prof.chest_cm || prof.waist_cm || prof.hips_cm));
        const guess = avatars.find((item) => item.estimate)?.estimate;
        setEstimated(Boolean(guess));
        setMetrics({
          height: Math.round(prof.height_cm ?? guess?.height_cm ?? DEFAULTS.height),
          bust: Math.round(prof.chest_cm ?? guess?.chest_cm ?? DEFAULTS.bust),
          waist: Math.round(prof.waist_cm ?? guess?.waist_cm ?? DEFAULTS.waist),
          hips: Math.round(prof.hips_cm ?? guess?.hips_cm ?? DEFAULTS.hips),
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
        ...(measured && {
          height_cm: metrics.height,
          chest_cm: metrics.bust,
          waist_cm: metrics.waist,
          hips_cm: metrics.hips,
        }),
        skin_hex: skin.hex,
        adult_confirmed: adult,
        regenerate,
      });
      setAvatar(made);
      setHistory((current) => [
        made,
        ...current
          .filter((item) => item.id !== made.id)
          .map((item) => ({ ...item, is_current: item.is_current && !made.is_current })),
      ]);
      // Try-on, size advice and the shop read these from the profile and palette.
      if (skin.settings) await savePalette(skin.settings);
      if (measured) await handleSaveMetrics();
      else if (made.estimate) {
        const guess = made.estimate;
        setMetrics({ height: guess.height_cm, bust: guess.chest_cm, waist: guess.waist_cm, hips: guess.hips_cm });
        setEstimated(true);
      }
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
      const left = await listAiImages("avatar");
      setHistory(left);
      setAvatar((current) => (current?.id === id ? (left[0] ?? null) : current));
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not delete that avatar."));
    }
  }

  async function handleChoose(id: string) {
    setChoosing(true);
    setError("");
    try {
      const chosen = await chooseAvatar(id);
      setAvatar(chosen);
      setHistory((current) =>
        current.map((item) => (item.id === id ? chosen : { ...item, is_current: false })),
      );
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not save that choice."));
    } finally {
      setChoosing(false);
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

  const heading = (
    <PageHeading
      label="The personal atelier"
      title="Avatar Studio"
      intro="Turn one photo into your avatar, adjust it, then save it for every page."
    >
      {profile && (
        <Segmented
          label="Avatar frame"
          options={[
            { id: "women", label: "Women's" },
            { id: "men", label: "Men's" },
            { id: "neutral", label: "Neutral" },
          ]}
          value={frame}
          onChange={setFrame}
        />
      )}
    </PageHeading>
  );

  if (loading || loadError || !profile) {
    return (
      <Page>
        {heading}
        {loading ? (
          <Loading>Opening the avatar studio…</Loading>
        ) : (
          <Problem
            onRetry={() => {
              setLoading(true);
              setReloadKey((key) => key + 1);
            }}
          >
            {loadError || "Could not open the avatar studio."}
          </Problem>
        )}
      </Page>
    );
  }

  const made = avatar?.details ?? null;
  const changed =
    made !== null &&
    ((measured &&
      (made.height_cm !== metrics.height ||
        made.chest_cm !== metrics.bust ||
        made.waist_cm !== metrics.waist ||
        made.hips_cm !== metrics.hips)) ||
      made.frame !== frame ||
      (photo !== null && made.skin_hex !== skin.hex));
  const missing = !photo ? "Upload your photo first" : !adult ? "Tick the box to continue" : "";

  return (
    <Page>
      {heading}

      {!profile.consent_photo_processing && (
        <div className="mb-8">
          <PhotoConsentNotice
            profile={profile}
            onAllowed={(updated) => {
              setProfile(updated);
              setUploadError(null);
            }}
          />
        </div>
      )}

      <div className="grid gap-x-12 gap-y-10 md:grid-cols-2 md:items-start xl:grid-cols-[290px_minmax(0,1fr)_330px] 2xl:gap-x-20">
        <div className="space-y-7">
          <FaceScanCard
            photo={photo}
            uploading={uploading}
            error={uploadError}
            onUpload={(file) => {
              void handleUpload(file);
            }}
            onDelete={() => {
              void handleDeletePhoto();
            }}
          />
          {photo && profile.consent_photo_processing && (
            <SkinTonePanel key={photo.id} photoId={photo.id} onChange={setSkin} />
          )}
        </div>

        <div className="space-y-5 md:col-start-2 md:row-span-2 md:row-start-1 xl:row-span-1">
          {error && <ErrorNote>{error}</ErrorNote>}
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
            <div data-testid="avatar-details" className="mx-auto max-w-[56ch] text-center text-[14.5px] leading-relaxed text-ink-2">
              <p>
                {made.height_cm
                  ? `Made for ${made.height_cm} cm tall, bust or chest ${made.chest_cm}, waist ${made.waist_cm}, hips ${made.hips_cm}, `
                  : "Made with the body and height in your photo, "}
                {made.skin_hex ? "with your corrected skin tone" : "with the skin tone in the photo"}.
              </p>
              {changed && (
                <p className="reveal mt-1.5 text-notice">
                  You changed something since. Press “Update my avatar” to put it in the picture.
                </p>
              )}
            </div>
          )}
          {avatar && !generating && (
            <p className="text-center text-[14.5px] text-ink-2">
              {avatar.is_current
                ? "Saved. Shop, thrift, wardrobe and tailor pieces are tried on this avatar."
                : "Not saved yet. Your saved avatar is still used for trying clothes on."}
            </p>
          )}
          {avatar && !generating && (
            <div className="flex flex-wrap justify-center gap-2.5">
              {!avatar.is_current && (
                <Button
                  look="key"
                  busy={choosing}
                  disabled={choosing}
                  onClick={() => {
                    void handleChoose(avatar.id);
                  }}
                >
                  Save this avatar
                </Button>
              )}
              <Button
                look="outline"
                icon={<RefreshCw className="h-4 w-4" strokeWidth={1.6} aria-hidden />}
                onClick={() => {
                  void handleGenerate(true);
                }}
                disabled={Boolean(missing)}
                title={missing || undefined}
              >
                Make a new one
              </Button>
              <Link href="/try-on" className={buttonClass("primary")}>
                Try clothes on <ArrowRight className="h-4 w-4" strokeWidth={1.6} aria-hidden />
              </Link>
            </div>
          )}
          {history.length > 0 && (
            <ul className="flex gap-3 overflow-x-auto pb-1 pt-2" aria-label="Your avatars">
              {history.slice(0, 8).map((item) => {
                const shown = avatar?.id === item.id;
                return (
                  <li key={item.id} className="w-[76px] shrink-0 first:ml-auto last:mr-auto">
                    <button
                      type="button"
                      onClick={() => setAvatar(item)}
                      aria-label="Show this avatar"
                      aria-pressed={shown}
                      className={`block h-[100px] w-full cursor-pointer overflow-hidden rounded-xl transition-opacity duration-300 ${
                        shown ? "opacity-100 ring-2 ring-moss ring-offset-2 ring-offset-canvas" : "opacity-65 hover:opacity-100"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.url} alt="" className="h-full w-full object-contain" />
                    </button>
                    <IconButton
                      label="Delete this avatar"
                      look="remove"
                      className="mx-auto mt-1 !flex"
                      onClick={() => {
                        void handleDeleteAvatar(item.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                    </IconButton>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="space-y-5">
          {!measured && (
            <p data-testid="body-source" className="text-[14.5px] leading-relaxed text-ink-2">
              {estimated
                ? "These start from the AI’s guess of your body in the photo. Move a slider to put in your real numbers."
                : "Your first avatar copies the body and height in your photo. After that, move a slider to adjust it."}
            </p>
          )}
          <TailoringMetrics
            value={metrics}
            onChange={(next) => {
              setMetrics(next);
              setMeasured(true);
              setSaved(false);
            }}
          />
          <Button
            look="outline"
            className="w-full"
            busy={saving && !generating}
            disabled={saving || saved}
            onClick={() => {
              setMeasured(true);
              void handleSaveMetrics();
            }}
          >
            {saved ? "Measurements saved" : saving ? "Saving…" : "Save measurements"}
          </Button>
          {photo && <AdultCheck checked={adult} onChange={setAdult} />}
          <Button
            look="key"
            size="lg"
            className="w-full"
            busy={generating}
            disabled={Boolean(missing) || generating}
            icon={!missing && <Sparkles className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden />}
            onClick={() => {
              void handleGenerate();
            }}
          >
            {generating ? "Making your avatar…" : missing || (avatar && changed ? "Update my avatar" : "Create my avatar")}
          </Button>
          <p className="text-[14px] leading-relaxed text-ink-2">
            Saved measurements are also used for size advice.
            {!live && " Live AI is switched off, so you will see a labelled sample instead of an AI avatar."}
          </p>
        </div>
      </div>
    </Page>
  );
}
