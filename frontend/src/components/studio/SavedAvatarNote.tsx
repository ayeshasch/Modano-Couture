"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { linkClass } from "@/components/ui/buttonStyles";
import { getAiStatus, listAiImages, savedAvatar, type AiImage } from "@/lib/aiApi";

/** Shows whose picture the pieces on this page will be tried on. Stays silent when it cannot load. */
export default function SavedAvatarNote() {
  const [avatar, setAvatar] = useState<AiImage | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listAiImages("avatar"), getAiStatus()])
      .then(([items, status]) => {
        if (!cancelled) setAvatar(savedAvatar(items, status.tryon_live));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!avatar) return null;
  return (
    <div className="reveal mb-6 flex items-center gap-3.5 text-[14.5px] text-ink-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={avatar.url} alt="Your saved avatar" className="h-14 w-11 rounded-lg bg-sunken object-contain" />
      <p>
        “Try on” uses your saved avatar.{" "}
        <Link href="/avatar" className={linkClass}>
          Change it
        </Link>
      </p>
    </div>
  );
}
