"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Shirt } from "lucide-react";
import { listAiImages, type AiImage } from "@/lib/aiApi";

/** Shows the latest look, so advice and try-on sit side by side. */
export default function AvatarPanel() {
  const [looks, setLooks] = useState<AiImage[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listAiImages()
      .then((items) => {
        if (!cancelled) setLooks(items);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const latest = looks?.[0];
  return (
    <section className="flex flex-col rounded-2xl border border-line bg-surface p-5">
      <h2 className="font-serif text-[19px] font-medium text-ink">Your latest look</h2>
      <div className="my-4 flex min-h-[260px] flex-1 items-center justify-center overflow-hidden rounded-xl bg-sunken">
        {latest ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={latest.url} alt={latest.title} className="max-h-[430px] w-full object-contain" />
        ) : looks === null && !failed ? (
          <Loader2 className="h-5 w-5 animate-spin text-ink-2" />
        ) : (
          <div className="px-6 text-center text-[12.5px] leading-relaxed text-ink-2">
            <Shirt className="mx-auto mb-3 h-8 w-8 text-ink-3" />
            {failed ? "Your looks could not be loaded." : "Pick a suggestion and press Try on to see it on you."}
          </div>
        )}
      </div>
      {latest && (
        <p className="mb-3 text-[12px] text-ink-2">
          {latest.title}
          {latest.is_sample ? " (sample, not AI)" : ""}
        </p>
      )}
      <Link
        href="/try-on"
        className="rounded-full bg-fill py-2.5 text-center text-[12.5px] font-semibold text-white hover:bg-fill-hover"
      >
        Open virtual try-on
      </Link>
    </section>
  );
}
