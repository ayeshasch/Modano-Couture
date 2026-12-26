// app/avatar/page.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import FaceScanCard from "@/components/avatarComponents/FaceScanCard";
import ProportionStatus from "@/components/avatarComponents/ProportionStatus";
import MannequinPreview from "@/components/avatarComponents/MannequinPreview";
import TailoringMetrics from "@/components/avatarComponents/TailoringMetrics";
import { getApiErrorMessage } from "@/config/ApiConfig";
import { fetchProfile, type ProfileResponse } from "@/lib/profileApi";
import {
  uploadPhoto,
  validatePhotoFile,
  type PhotoResponse,
} from "@/lib/photoApi";

const DEFAULTS = { height: 165, bust: 86, waist: 68, hips: 92 };

export default function AvatarPage() {
  const [metrics, setMetrics] = useState(DEFAULTS);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [photo, setPhoto] = useState<PhotoResponse | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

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
    <main className="bg-[#9CAF8820] rounded-md min-h-screen px-4 py-5 pb-16 sm:px-8 sm:py-7">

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

        {/* Center - mannequin; hide on small, show on md+ */}
        <MannequinPreview bust={metrics.bust} waist={metrics.waist} hips={metrics.hips} />

        {/* Right col */}
        <TailoringMetrics onChange={setMetrics} />
      </div>
    </main>
  );
}
