import { SHOP_GRID } from "@/components/brandsComponents/ProductGrid";
import Button from "@/components/ui/Button";
import { Empty } from "@/components/ui/States";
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
    <div className="page-in">
      <p role="status" className="mb-5 text-[14.5px] text-ink-2">
        {total} item{total === 1 ? "" : "s"} found
      </p>
      {listings.length === 0 ? (
        <Empty
          title={hasFilters ? "Nothing matches yet" : "Nothing listed yet"}
          action={
            hasFilters && (
              <Button look="outline" onClick={onResetFilters}>
                Clear search and filters
              </Button>
            )
          }
        >
          {hasFilters
            ? "Try a different word, condition, size or price."
            : "Use Sell & manage to list the first pre-loved piece."}
        </Empty>
      ) : (
        <div className={SHOP_GRID}>
          {listings.map((listing) => (
            <ThriftProductCard key={listing.id} listing={listing} onBuy={onBuy} isOwn={listing.seller_id === ownUid} />
          ))}
        </div>
      )}
    </div>
  );
}
