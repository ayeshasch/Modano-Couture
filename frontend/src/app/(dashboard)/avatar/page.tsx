// app/avatar/page.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import FaceScanCard from "@/components/avatarComponents/FaceScanCard";
import ProportionStatus from "@/components/avatarComponents/ProportionStatus";
import MannequinPreview from "@/components/avatarComponents/MannequinPreview";
import TailoringMetrics from "@/components/avatarComponents/TailoringMetrics";
import { api, getApiErrorMessage } from "@/config/ApiConfig";
import { fetchProfile, type ProfileResponse } from "@/lib/profileApi";
import {
  uploadPhoto,
  validatePhotoFile,
  type PhotoResponse,
} from "@/lib/photoApi";

const DEFAULTS = { height: 165, bust: 86, waist: 68, hips: 92 };

export default function AvatarPage() {
  const [metrics, setMetrics] = useState(DEFAULTS);
  const [frameMode, setFrameMode] = useState<"women" | "men" | "neutral">("neutral");
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [photo, setPhoto] = useState<PhotoResponse | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [avatarImage, setAvatarImage] = useState<string | null>(null);
  const [generatingAvatar, setGeneratingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  async function handleGenerateAvatar() {
    setAvatarError(null);
    setGeneratingAvatar(true);
    try {
      const notes = `${frameMode} full-body fashion avatar, height ${metrics.height} cm, chest/bust ${metrics.bust} cm, waist ${metrics.waist} cm, hips ${metrics.hips} cm, neutral studio background, photorealistic`;
      const res = await api.post<{
        image_base64: string | null;
        mime_type?: string;
        note?: string;
      }>("/avatar", { notes });
      if (res.data.image_base64) {
        const mime = res.data.mime_type || "image/png";
        setAvatarImage(`data:${mime};base64,${res.data.image_base64}`);
      } else {
        setAvatarError(res.data.note || "No image returned by AI.");
      }
    } catch (err) {
      setAvatarError(getApiErrorMessage(err, "Could not generate avatar."));
      throw err;
    } finally {
      setGeneratingAvatar(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    fetchProfile()
      .then((loaded) => {
        if (cancelled) return;
        setProfile(loaded);
        setProfileLoaded(true);
      })
      .catch(() => {
        if (cancelled) return;
        setProfileLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleUpload(file: File) {
    setUploadError(null);

    if (profileLoaded && profile && !profile.consent_photo_processing) {
      setUploadError(
        "Enable photo processing consent in Profile > Couture preferences before uploading a photo.",
      );
      return;
    }

    const problem = validatePhotoFile(file);
    if (problem) {
      setUploadError(problem);
      return;
    }

    setUploading(true);
    try {
      const saved = await uploadPhoto(file);
      setPhoto(saved);
    } catch (err) {
      setUploadError(getApiErrorMessage(err, "Could not upload your photo."));
    } finally {
      setUploading(false);
    }
  }

  const ratio = parseFloat((metrics.hips / metrics.waist).toFixed(1));
  const fitType = ratio >= 1.4 ? "CURVY" : ratio >= 1.2 ? "BALANCED" : "SLIM FLAT";
  const consentKnown = profileLoaded && profile !== null;
  const hasConsent = Boolean(profile?.consent_photo_processing);

  return (
    <main className="mx-auto max-w-6xl min-h-screen px-4 py-5 pb-16 sm:px-8 sm:py-7">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E0D7] bg-white/95 px-5 py-3.5 shadow-[0_4px_20px_rgba(30,30,30,0.04)]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6A6A66]">
            Avatar Frame &amp; Proportions
          </p>
          <p className="text-[12px] text-[#9B9690]">
            Select men&apos;s, women&apos;s, or neutral tailoring proportions for your fitting avatar.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {(["women", "men", "neutral"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setFrameMode(mode);
                setAvatarImage(null);
              }}
              className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                frameMode === mode
                  ? "bg-[#3D4A35] text-[#FAF8F4]"
                  : "border border-[#E5E0D7] bg-white text-[#6A6A66] hover:bg-[#FAF8F4]"
              }`}
            >
              {mode === "men" ? "Men's" : mode === "women" ? "Women's" : "Neutral"}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile: stack all. Desktop: 3-col fixed layout */}
      <div className="flex flex-col gap-4 xl:grid xl:grid-cols-[260px_1fr_300px] xl:items-start">

        {/* Left col */}
        <div className="flex flex-col gap-4">
          <FaceScanCard
            onUpload={(file) => { void handleUpload(file); }}
            uploading={uploading}
            uploadedName={photo ? `${photo.width} x ${photo.height} photo uploaded` : null}
            error={uploadError}
          />

          {consentKnown && !hasConsent && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] leading-relaxed text-amber-800">
              Photo processing consent is off.{" "}
              <Link href="/profile" className="font-bold underline">
                Open Profile
              </Link>{" "}
              and enable it under Couture preferences before uploading a photo.
            </div>
          )}

          {photo && (
            <div className="rounded-2xl border border-[#E7E3DC] bg-white p-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h2 className="text-[12.5px] font-bold text-[#000000]">Your uploaded photo</h2>
                <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#5C7A4E]">
                  Private
                </span>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.url}
                alt="Uploaded profile photo"
                className="w-full max-h-56 rounded-xl object-cover border border-[#E7E3DC]"
              />
              <p className="text-[10px] text-[#9B9690] leading-relaxed mt-2">
                Metadata removed on upload. This signed preview link is private and expires automatically.
              </p>
            </div>
          )}

          <ProportionStatus
            fitType={fitType}
            ratio={ratio}
            bust={metrics.bust}
            waist={metrics.waist}
            hips={metrics.hips}
          />
        </div>

        {/* Center - mannequin / generated AI avatar */}
        <div className="flex flex-col gap-3">
          {avatarError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[12px] text-red-700">
              {avatarError}
            </div>
          )}
          <MannequinPreview
            bust={metrics.bust}
            waist={metrics.waist}
            hips={metrics.hips}
            frameMode={frameMode}
            imageSrc={avatarImage}
            loading={generatingAvatar}
          />
        </div>

        {/* Right col */}
        <TailoringMetrics
          onChange={setMetrics}
          onGenerate={handleGenerateAvatar}
          generating={generatingAvatar}
        />
      </div>
    </main>
  );
}
