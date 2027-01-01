import Link from "next/link";
import Button from "@/components/ui/Button";
import { RatingNote } from "./Ratings";
import GarmentPicture, { pictureLabel } from "@/components/ui/Garment";
import { tryOnLink } from "@/lib/aiApi";
import { formatPkrMinor, matchReasons } from "@/lib/catalogApi";
import { conditionLabel, type ThriftListing } from "@/lib/thriftApi";

interface Props {
  listing: ThriftListing;
  onBuy?: (listing: ThriftListing) => void;
  isOwn?: boolean;
}

export default function ThriftProductCard({ listing, onBuy, isOwn = false }: Props) {
  const sold = listing.status === "sold";
  return (
    <article data-testid={`thrift-card-${listing.id}`} className="flex flex-col">
      <GarmentPicture src={listing.image_url} alt={listing.title} cover>
        <span className={`absolute left-3 top-3 ${pictureLabel}`}>{conditionLabel(listing.condition)}</span>
        {!sold && (
          <Link
            href={tryOnLink("thrift", listing.id)}
            aria-label={`Try on ${listing.title}`}
            className={`absolute bottom-3 right-3 inline-flex min-h-9 items-center px-3.5 transition-colors hover:bg-white ${pictureLabel}`}
          >
            Try on
          </Link>
        )}
      </GarmentPicture>
      <p className="mt-3.5 text-[13.5px] text-ink-2">
        {listing.category} · Size {listing.size}
      </p>
      <h3 className="mt-1 break-words text-[16px] leading-snug text-ink">{listing.title}</h3>
      <p className="mt-1 text-[15.5px] tabular-nums text-ink">{formatPkrMinor(listing.price_minor)}</p>
      {matchReasons(listing.match).length > 0 && (
        <p className="mt-1 flex flex-wrap gap-x-3 text-[13.5px] text-moss">
          {matchReasons(listing.match).map((reason) => (
            <span key={reason}>{reason}</span>
          ))}
        </p>
      )}
      {listing.ratings && <RatingNote ratings={listing.ratings} />}
      {listing.picture_by_ai && (
        <p className="mt-2 text-[14px] text-ink-2">Picture made by AI from the seller’s photo. Small details may differ.</p>
      )}
      {listing.description && (
        <p className="mt-2 line-clamp-2 text-[14px] leading-relaxed text-ink-2">{listing.description}</p>
      )}
      <p className="mb-4 mt-2 text-[13.5px] text-ink-2">
        {listing.style_tags.length > 0 && `${listing.style_tags.join(", ")} · `}Sold by {listing.seller_name}
      </p>
      <div className="mt-auto">
        {isOwn ? (
          <p className="flex min-h-10 items-center text-[14px] text-ink-2">Your listing</p>
        ) : (
          <Button look="outline" size="sm" className="w-full" disabled={sold || !onBuy} onClick={() => onBuy?.(listing)}>
            {sold ? "Sold" : "Buy"}
          </Button>
        )}
      </div>
    </article>
  );
}
