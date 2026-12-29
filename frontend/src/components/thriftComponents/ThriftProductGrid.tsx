import type { ThriftListing } from "@/lib/thriftApi";
import ThriftProductCard from "./ThriftProductCard";

export default function ThriftProductGrid({
  listings,
  total,
  hasFilters,
  onResetFilters,
  onBuy,
  ownUid,
}: {
  listings: ThriftListing[];
  total: number;
  hasFilters: boolean;
  onResetFilters: () => void;
  onBuy?: (listing: ThriftListing) => void;
  ownUid?: string;
}) {
  return (
    <div>
      <p className="mb-4 text-[10px] font-semibold text-[#6C6D68]">
        Pre-loved listings · {total} item{total === 1 ? "" : "s"} found
      </p>
      {listings.length === 0 ? (
        <div className="rounded-2xl border border-[#E2DED4] bg-white py-14 text-center">
          <p className="text-[13px] text-[#6C6D68]">
            {hasFilters
              ? "No pre-loved items match your current search and filters."
              : "No pre-loved listings are available yet."}
          </p>
          <p className="mt-1 text-[11.5px] text-[#b8b0a0]">
            {hasFilters
              ? "Try a different keyword, condition, size or price."
              : "Use Sell & manage to list the first approved piece."}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-4 rounded-full bg-[#181917] px-4 py-2 text-[10.5px] font-bold text-white transition-colors hover:bg-[#2F312C]"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
          {listings.map((listing) => (
            <ThriftProductCard key={listing.id} listing={listing} onBuy={onBuy} isOwn={listing.seller_id === ownUid} />
          ))}
        </div>
      )}
    </div>
  );
}
