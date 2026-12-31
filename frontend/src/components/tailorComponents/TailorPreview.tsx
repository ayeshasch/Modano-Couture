"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AdultCheck from "@/components/studio/AdultCheck";
import Button from "@/components/ui/Button";
import { linkClass } from "@/components/ui/buttonStyles";
import GarmentPicture, { pictureLabel } from "@/components/ui/Garment";
import { ErrorNote } from "@/components/ui/States";
import { getApiErrorMessage } from "@/config/ApiConfig";
import {
  createTryOn,
  getAiStatus,
  listAiImages,
  savedAvatar,
  sketchDesign,
  type AiImage,
  type DesignSketch,
} from "@/lib/aiApi";
import { storeSketchPicture } from "@/lib/designApi";

/** Draws the described piece, then shows it on the member's saved avatar. */
export default function TailorPreview({ details, fabric }: { details: string; fabric: string }) {
  const [avatar, setAvatar] = useState<AiImage | null>(null);
  const [ready, setReady] = useState(false);
  const [design, setDesign] = useState<DesignSketch | null>(null);
  const [pictureId, setPictureId] = useState("");
  const [look, setLook] = useState<AiImage | null>(null);
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState<"" | "draw" | "wear">("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([listAiImages("avatar"), getAiStatus()])
      .then(([items, status]) => {
        if (!cancelled) setAvatar(savedAvatar(items, status.tryon_live));
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function draw() {
    if (details.trim().length < 3) {
      setError("Describe the piece first.");
      return;
    }
    setBusy("draw");
    setError("");
    try {
      setDesign(await sketchDesign(`${details.trim()}, in ${fabric.toLowerCase()}`));
      setPictureId("");
      setLook(null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not draw that piece."));
    } finally {
      setBusy("");
    }
  }

  async function wear() {
    if (!design || !avatar) return;
    setBusy("wear");
    setError("");
    try {
      const picture = pictureId || (await storeSketchPicture(design)).id;
      setPictureId(picture);
      setLook(
        await createTryOn({
          avatar_id: avatar.id,
          garment_source: "wardrobe",
          garment_id: picture,
          adult_confirmed: adult,
        }),
      );
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not show it on your avatar."));
    } finally {
      setBusy("");
    }
  }

  return (
    <section aria-label="See it first" className="border-b border-line pb-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="text-[15px] text-ink-2">See your piece before you send the request.</p>
        <Button
          look="outline"
          busy={busy === "draw"}
          disabled={busy !== ""}
          onClick={() => {
            void draw();
          }}
        >
          {busy === "draw" ? "Drawing…" : design ? "Draw it again" : "Draw this piece"}
        </Button>
      </div>
      {error && <ErrorNote className="mt-4">{error}</ErrorNote>}
      {design && (
        <div className="reveal mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <GarmentPicture src={design.image_data_url} alt={design.title}>
              <span className={`absolute left-3 top-3 ${pictureLabel}`}>{design.is_sample ? "Drawing, not AI" : "Made with AI"}</span>
            </GarmentPicture>
            <p className="mt-2.5 text-[14.5px] text-ink-2">{design.title}</p>
          </div>
          {avatar ? (
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={look?.id ?? avatar.id}
                src={look?.url ?? avatar.url}
                alt={look ? "The piece on your avatar" : "Your saved avatar"}
                className={`reveal aspect-[4/5] w-full rounded-2xl bg-sunken object-contain ${busy === "wear" ? "opacity-40" : ""}`}
              />
              {!look && (
                <div className="mt-3 space-y-3">
                  <AdultCheck checked={adult} onChange={setAdult} />
                  <Button
                    className="w-full"
                    busy={busy === "wear"}
                    disabled={!adult || busy !== ""}
                    onClick={() => {
                      void wear();
                    }}
                  >
                    {busy === "wear" ? "Fitting…" : "See it on my avatar"}
                  </Button>
                </div>
              )}
            </div>
          ) : (
            ready && (
              <p className="self-center text-[15px] leading-relaxed text-ink-2">
                Save an avatar to see this piece on you.{" "}
                <Link href="/avatar" className={linkClass}>
                  Make your avatar
                </Link>
              </p>
            )
          )}
        </div>
      )}
    </section>
  );
}
