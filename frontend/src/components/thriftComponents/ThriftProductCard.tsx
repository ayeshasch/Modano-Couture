"use client";

import { formatPkrMinor } from "@/lib/catalogApi";
import { conditionLabel, type ThriftListing } from "@/lib/thriftApi";

const CONDITION_DOT: Record<string, string> = {
  new_with_tags: "bg-[#3D5233]",
  like_new: "bg-[#7a9a60]",
  good: "bg-[#b8a070]",
  fair: "bg-[#b89a70]",
};

const CONDITION_TEXT: Record<string, string> = {
  new_with_tags: "text-[#3D5233]",
  like_new: "text-[#7a9a60]",
  good: "text-[#8a7450]",
  fair: "text-[#8a7450]",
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
  onBuy?: (id: string) => void;
}

export default function ThriftProductCard({ listing, onBuy }: Props) {
  const conditionKey = listing.condition;
  const sold = listing.status === "sold";

  return (
    <article
      data-testid={`thrift-card-${listing.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#e8e2d9] bg-white transition-all duration-200 hover:-translate-y-[2px] hover:border-[#9CAF88]/60 hover:shadow-[0_6px_24px_rgba(60,90,40,0.09)]"
    >
      <div className="relative h-[210px] overflow-hidden bg-[#f0ede8]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={listing.image_url}
          alt={listing.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />
        <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-[#3D5233] shadow-sm backdrop-blur-sm">
          {conditionLabel(conditionKey)}
        </span>
        {sold && (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-[#1a2417]/80 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-white">
            Sold
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 px-4 py-3.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9B9690]">
            {listing.category}
          </span>
          <div className="flex items-center gap-1.5">
            <span
              className={`h-1.5 w-1.5 rounded-full ${CONDITION_DOT[conditionKey] ?? "bg-[#b8a070]"}`}
            />
            <span
              className={`text-[10px] font-semibold ${CONDITION_TEXT[conditionKey] ?? "text-[#8a7450]"}`}
            >
              {conditionLabel(conditionKey)}
            </span>
          </div>
        </div>

        <h3 className="text-[13.5px] font-semibold leading-snug tracking-[-0.01em] text-[#1a2417]">
          {listing.title}
        </h3>
        {listing.description && (
          <p className="line-clamp-2 text-[11.5px] leading-relaxed text-[#6b6a64]">
            {listing.description}
          </p>
        )}

        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-md bg-[#9CAF88] px-2.5 py-0.5 text-[11px] font-semibold text-white">
            Size {listing.size}
          </span>
          {listing.style_tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md border border-[#e0dbd3] bg-[#F5F2EE] px-2.5 py-0.5 text-[10.5px] font-medium text-[#4a5e3a]"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-auto flex items-center justify-between pt-1">
          <span className="text-[15px] font-bold tracking-tight text-[#1a2417]">
            {formatPkrMinor(listing.price_minor)}
          </span>
          <button
            type="button"
            disabled
            onClick={() => onBuy?.(listing.id)}
            title="Thrift checkout arrives with wallet settlement"
            className="cursor-not-allowed rounded-lg bg-[#9CAF88]/60 px-3.5 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.1em] text-white"
          >
            Buy
          </button>
        </div>

        <div className="flex items-center gap-2 border-t border-[#ede8e0] pt-2.5">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#edf2e8] text-[9px] font-bold text-[#3D5233]">
            {initials(listing.seller_name)}
          </div>
          <p className="flex-1 truncate text-[11.5px] font-medium text-[#4a4a42]">
            {listing.seller_name}
          </p>
        </div>
      </div>
    </article>
  );
}
