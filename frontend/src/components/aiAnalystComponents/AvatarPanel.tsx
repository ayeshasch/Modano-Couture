"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SectionTitle } from "@/components/ui/Page";
import { listAiImages, type AiImage } from "@/lib/aiApi";

/** Shows the latest look, so advice and try-on sit side by side. */
export default function AvatarPanel({ newest }: { newest: AiImage | null }) {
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

  const all = newest ? [newest, ...(looks ?? []).filter((look) => look.id !== newest.id)] : looks;
  const latest = all?.[0];
  const earlier = all?.slice(1, 4) ?? [];
  return (
    <section aria-label="Your latest look">
      <SectionTitle
        note={
          <Link href="/try-on" className="group inline-flex min-h-10 items-center gap-2 text-moss hover:text-ink">
            {latest ? "View all" : "Open try-on"}
            <ArrowRight className="h-4 w-4 transition-transform duration-500 ease-settle group-hover:translate-x-1" strokeWidth={1.6} aria-hidden />
          </Link>
        }
      >
        Your latest look
      </SectionTitle>
      {latest ? (
        <>
          <div className={`grid gap-3 ${earlier.length ? "grid-cols-[1fr_84px]" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={latest.url} alt={latest.title} className="reveal h-[290px] w-full rounded-2xl bg-sunken object-contain" />
            {earlier.length > 0 && (
              <ul className="grid h-[290px] grid-rows-3 gap-3">
                {earlier.map((look) => (
                  <li key={look.id} className="min-h-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={look.url} alt={look.title} className="h-full w-full rounded-xl bg-sunken object-contain" />
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="mt-3 text-[14px] text-ink-2">
            {latest.title}
            {latest.is_sample ? " (sample, not AI)" : ""}
          </p>
        </>
      ) : looks === null && !failed ? (
        <div className="skeleton h-[290px] rounded-2xl" />
      ) : (
        <p className="border-y border-line py-8 text-[15px] leading-relaxed text-ink-2">
          {failed ? "Your looks could not be loaded." : "Ask for a piece and it appears here, on your avatar."}
        </p>
      )}
    </section>
  );
}
