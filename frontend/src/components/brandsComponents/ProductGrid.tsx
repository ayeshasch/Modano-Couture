import Button from "@/components/ui/Button";
import { Empty } from "@/components/ui/States";
import type { CatalogProduct } from "@/lib/catalogApi";
import ProductCard from "./ProductCard";

export const SHOP_GRID = "grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))] sm:gap-x-5";

interface ProductGridProps {
  products: CatalogProduct[];
  total: number;
  catalogTotal: number;
  hasFilters: boolean;
  onResetFilters: () => void;
}

export default function ProductGrid({ products, total, catalogTotal, hasFilters, onResetFilters }: ProductGridProps) {
  const label =
    total === catalogTotal
      ? `${total} item${total === 1 ? "" : "s"} found`
      : `${total} of ${catalogTotal} item${catalogTotal === 1 ? "" : "s"} found`;

  return (
    <div>
      <p role="status" className="mb-5 text-[14.5px] text-ink-2">
        {label}
      </p>
      {products.length === 0 ? (
        <Empty
          title={hasFilters ? "No products match" : "Nothing in the shop yet"}
          action={
            hasFilters && (
              <Button look="outline" onClick={onResetFilters}>
                Clear search and filters
              </Button>
            )
          }
        >
          {hasFilters
            ? "Try a different search, style, size or price range."
            : "Seed the sample catalogue to start browsing."}
        </Empty>
      ) : (
        <div className={SHOP_GRID}>
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
