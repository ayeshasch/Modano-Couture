// ProductGrid.tsx

import type { CatalogProduct } from "@/lib/catalogApi";
import ProductCard from "./ProductCard";

interface ProductGridProps {
  products: CatalogProduct[];
  total: number;
  catalogTotal: number;
  hasFilters: boolean;
  onResetFilters: () => void;
}

export default function ProductGrid({
  products,
  total,
  catalogTotal,
  hasFilters,
  onResetFilters,
}: ProductGridProps) {
  const label =
    total === catalogTotal
      ? `${total} item${total === 1 ? "" : "s"} found`
      : `${total} of ${catalogTotal} item${catalogTotal === 1 ? "" : "s"} found`;

  return (
    <div>
      <p className="mb-4 text-[10px] font-semibold text-[#6C6D68]">
        Catalog · {label}
      </p>
      {products.length === 0 ? (
        <div className="rounded-2xl border border-[#E2DED4] bg-white py-14 text-center">
          <p className="text-[13px] text-[#6C6D68]">
            {hasFilters
              ? "No products match your current search and filters."
              : "No products are available yet."}
          </p>
          <p className="mt-1 text-[11.5px] text-[#b8b0a0]">
            {hasFilters
              ? "Try a different search, style, size or price range."
              : "Seed the sample catalogue to start browsing."}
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
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
