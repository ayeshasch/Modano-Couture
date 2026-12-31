"use client";

import Link from "next/link";
import AdultCheck from "@/components/studio/AdultCheck";
import Button from "@/components/ui/Button";
import { linkClass } from "@/components/ui/buttonStyles";
import { ErrorNote } from "@/components/ui/States";
import type { AiImage } from "@/lib/aiApi";

/** What can be put on the member's avatar, and how far that has come. */
export interface Look {
  piece: { garment_source: "idea" | "wardrobe"; garment_id?: string; idea?: string };
  picture?: AiImage;
  busy?: boolean;
  error?: string;
}

/** A piece from the conversation, worn by the member's own avatar. */
export default function ChatLook({
  look,
  avatar,
  adult,
  onAgree,
  onWear,
}: {
  look: Look;
  avatar: AiImage | null;
  adult: boolean;
  /** Confirms the person is an adult who agreed, and puts the piece on them. */
  onAgree: () => void;
  onWear: () => void;
}) {
  if (!avatar) {
    return (
      <p className="mt-4 text-[15px] text-ink-2">
        <Link href="/avatar" className={linkClass}>
          Make your avatar
        </Link>{" "}
        to see this on you.
      </p>
    );
  }
  const shown = look.picture ?? avatar;
  return (
    <div className="mt-5 max-w-[440px]">
      <div className="relative overflow-hidden rounded-2xl bg-sunken">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={shown.id}
          src={shown.url}
          alt={look.picture ? `${look.picture.title} on you` : "Your saved avatar"}
          className={`reveal max-h-[520px] w-full object-contain transition-opacity ${look.picture ? "" : "opacity-40"}`}
        />
        {look.busy && (
          <p role="status" className="absolute inset-0 flex items-center justify-center text-[16px] text-ink">
            Putting it on you…
          </p>
        )}
      </div>
      {look.picture?.is_sample && (
        <p className="mt-2 text-[14px] text-ink-2">Live AI is off, so the piece is shown beside you, not worn.</p>
      )}
      {look.error && <ErrorNote className="mt-3">{look.error}</ErrorNote>}
      {!look.picture && !look.busy && (
        <div className="mt-3 space-y-3">
          {adult ? (
            <Button look="key" onClick={onWear}>
              See it on me
            </Button>
          ) : (
            <>
              <p className="text-[15px] text-ink-2">Tick this once and every idea is shown on you.</p>
              <AdultCheck checked={false} onChange={onAgree} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
