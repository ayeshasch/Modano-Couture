"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getApiErrorMessage } from "@/config/ApiConfig";
import { tryOnLink } from "@/lib/aiApi";
import { formatPkrMinor, listForYou, type PersonalCatalog } from "@/lib/catalogApi";

/** Outfits from the shop in the member's saved colours. Pass a new `version` after each save. */
export default function OutfitIdeas({ version }: { version: string }) {
  const [shop, setShop] = useState<PersonalCatalog | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    listForYou({}, { myColours: true, mySize: false })
      .then((found) => {
        if (cancelled) return;
        setShop(found);
        setError("");
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getApiErrorMessage(err, "Could not load outfit ideas."));
      });
    return () => {
      cancelled = true;
    };
  }, [version]);

  if (error) {
    return (
      <p role="alert" className="rounded-2xl border border-red-100 bg-red-50 p-5 text-[12.5px] text-red-700">
        {error}
      </p>
    );
  }
  if (!shop) return null;
  if (!shop.personal.has_colours) {
    return (
      <section className="rounded-2xl border border-[#E7E3DC] bg-white p-5 text-[12.5px] text-[#6A6A66]">
        Save your colours or pick a few you like, and outfits from the shop will appear here.
      </section>
    );
  }
  const byId = new Map(shop.items.map((item) => [item.id, item]));

  return (
    <section aria-label="Outfits in your colours" className="rounded-2xl border border-[#E7E3DC] bg-white p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[16px] font-bold">Outfits in your colours</h2>
        <Link
          href="/brands"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#3D4A35] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#2f3a29]"
        >
          See {shop.total} pieces in the shop <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      {shop.outfits.length === 0 ? (
        <p className="text-[12.5px] text-[#6A6A66]">
          There is no full outfit in these colours yet. Add another colour you like to see more.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {shop.outfits.map((outfit) => (
            <div key={outfit.title} className="rounded-xl bg-[#F7F5F1] p-3">
              <p className="text-[12.5px] font-semibold text-[#1E1E1E]">{outfit.title}</p>
              <p className="mb-2 text-[11.5px] text-[#6A6A66]">{outfit.note}</p>
              <ul className="flex gap-2">
                {outfit.product_ids.map((id) => {
                  const item = byId.get(id);
                  if (!item) return null;
                  return (
                    <li key={id} className="min-w-0 flex-1">
                      <Link href={tryOnLink("product", id)} aria-label={`Try on ${item.name}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.image_url}
                          alt=""
                          className="h-36 w-full rounded-lg bg-[#F3EFE8] object-contain transition-opacity hover:opacity-80"
                        />
                        <span className="mt-1 line-clamp-2 block text-[11px] font-medium text-[#1E1E1E]">
                          {item.name}
                        </span>
                        <span className="text-[11px] text-[#6A6A66]">{formatPkrMinor(item.price_minor)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
