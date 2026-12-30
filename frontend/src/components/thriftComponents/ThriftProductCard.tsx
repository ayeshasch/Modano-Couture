"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { tryOnLink } from "@/lib/aiApi";
import { formatPkrMinor } from "@/lib/catalogApi";
import { conditionLabel, type ThriftListing } from "@/lib/thriftApi";

const CONDITION_DOT: Record<string, string> = {
  new_with_tags: "bg-fill",
  like_new: "bg-[#5C6B52]",
  good: "bg-[#b8a070]",
  fair: "bg-[#b89a70]",
};

const CONDITION_TEXT: Record<string, string> = {
  new_with_tags: "text-ink",
  like_new: "text-moss",
  good: "text-notice",
  fair: "text-notice",
};

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "S"
  );
}

interface Props {
  listing: ThriftListing;
  onBuy?: (listing: ThriftListing) => void;
  isOwn?: boolean;
}

export default function ThriftProductCard({ listing, onBuy, isOwn = false }: Props) {
  const conditionKey = listing.condition;
  const sold = listing.status === "sold";

  return (
    <article
      data-testid={`thrift-card-${listing.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-all duration-200 hover:-translate-y-[2px] hover:border-sage/60 hover:shadow-[0_6px_24px_rgba(60,90,40,0.09)]"
    >
      <div className="relative h-[210px] overflow-hidden bg-paper">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={listing.image_url}
          alt={listing.title}
          className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.04]"
        />
        <span className="absolute left-2.5 top-2.5 rounded-full bg-surface/90 px-2.5 py-1 text-[9px] font-bold text-ink shadow-sm backdrop-blur-sm">
          {conditionLabel(conditionKey)}
        </span>
        {!sold && (
          <Link
            href={tryOnLink("thrift", listing.id)}
            aria-label={`Try on ${listing.title}`}
            className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-full bg-surface/95 px-3 py-1.5 text-[11.5px] font-semibold text-ink shadow-sm hover:bg-surface"
          >
            <Sparkles className="h-3 w-3" /> Try on
          </Link>
        )}
        {sold && (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-fill/80 px-2.5 py-1 text-[9px] font-bold text-white">
            Sold
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 px-4 py-3.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold text-ink-3">
            {listing.category}
          </span>
          <div className="flex items-center gap-1.5">
            <span
              className={`h-1.5 w-1.5 rounded-full ${CONDITION_DOT[conditionKey] ?? "bg-[#b8a070]"}`}
            />
            <span
              className={`text-[10px] font-semibold ${CONDITION_TEXT[conditionKey] ?? "text-notice"}`}
            >
              {conditionLabel(conditionKey)}
            </span>
          </div>
        </div>

        <h3 className="text-[13.5px] font-semibold leading-snug tracking-[-0.01em] text-ink">
          {listing.title}
        </h3>
        {listing.description && (
          <p className="line-clamp-2 text-[11.5px] leading-relaxed text-ink-2">
            {listing.description}
          </p>
        )}

        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-md bg-sage px-2.5 py-0.5 text-[11px] font-semibold text-white">
            Size {listing.size}
          </span>
          {listing.style_tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md border border-line bg-sunken px-2.5 py-0.5 text-[10.5px] font-medium text-moss"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-auto flex items-center justify-between pt-1">
          <span className="text-[15px] font-bold tracking-tight text-ink">
            {formatPkrMinor(listing.price_minor)}
          </span>
          {isOwn ? (
            <span className="text-[12px] font-medium text-ink-2">Your listing</span>
          ) : (
            <button
              type="button"
              disabled={sold || !onBuy}
              onClick={() => onBuy?.(listing)}
              className="rounded-full bg-fill px-4 py-2 text-[12px] font-semibold text-white hover:bg-fill-hover disabled:bg-sage/60"
            >
              {sold ? "Sold" : "Buy"}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 border-t border-line pt-2.5">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-wash text-[9px] font-bold text-ink">
            {initials(listing.seller_name)}
          </div>
          <p className="flex-1 truncate text-[11.5px] font-medium text-ink">
            {listing.seller_name}
          </p>
        </div>
      </div>
    </article>
  );
}
