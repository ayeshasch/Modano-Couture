"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import GarmentPicture from "@/components/ui/Garment";
import { SectionTitle } from "@/components/ui/Page";
import { ErrorNote } from "@/components/ui/States";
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

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!shop) return null;
  if (!shop.personal.has_colours) {
    return (
      <section className="border-t border-line pt-8 text-[15px] text-ink-2">
        Save your colours or pick a few you like, and outfits from the shop will appear here.
      </section>
    );
  }
  const byId = new Map(shop.items.map((item) => [item.id, item]));

  return (
    <section aria-label="Outfits in your colours" className="border-t border-line pt-8">
      <SectionTitle
        note={
          <Link href="/brands" className="group inline-flex min-h-10 items-center gap-2 text-moss hover:text-ink">
            See {shop.total} pieces in the shop
            <ArrowRight className="h-4 w-4 transition-transform duration-500 ease-settle group-hover:translate-x-1" strokeWidth={1.6} aria-hidden />
          </Link>
        }
      >
        Outfits in your colours
      </SectionTitle>
      {shop.outfits.length === 0 ? (
        <p className="text-[15px] text-ink-2">
          There is no full outfit in these colours yet. Add another colour you like to see more.
        </p>
      ) : (
        <div className="grid gap-x-14 gap-y-10 lg:grid-cols-2">
          {shop.outfits.map((outfit) => (
            <div key={outfit.title}>
              <p className="text-[17px] font-medium text-ink">{outfit.title}</p>
              <p className="mb-4 mt-0.5 text-[14.5px] text-ink-2">{outfit.note}</p>
              <ul className="grid grid-cols-3 gap-4">
                {outfit.product_ids.map((id) => {
                  const item = byId.get(id);
                  if (!item) return null;
                  return (
                    <li key={id}>
                      <Link href={tryOnLink("product", id)} aria-label={`Try on ${item.name}`} className="block">
                        <GarmentPicture src={item.image_url} alt="" />
                        <span className="mt-2.5 line-clamp-2 block text-[14.5px] leading-snug text-ink">{item.name}</span>
                        <span className="mt-0.5 block text-[14px] text-ink-2">{formatPkrMinor(item.price_minor)}</span>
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
