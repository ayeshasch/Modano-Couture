import type { Brand } from "./types";

/** The houses in the shop, as a line of names. */
export default function BrandCarousel({
  brands,
  activeBrandId,
  onBrandSelect,
}: {
  brands: Brand[];
  activeBrandId: string | null;
  onBrandSelect: (id: string | null) => void;
}) {
  if (brands.length === 0) return null;
  return (
    <div role="group" aria-label="Brands" className="mb-6 flex gap-8 overflow-x-auto border-b border-line">
      {brands.map((brand) => {
        const active = activeBrandId === brand.id;
        return (
          <button
            key={brand.id}
            type="button"
            aria-pressed={active}
            onClick={() => onBrandSelect(active ? null : brand.id)}
            className={`shrink-0 cursor-pointer whitespace-nowrap border-b-2 pb-3 pt-1 text-left transition-colors duration-300 ${
              active ? "border-moss" : "border-transparent hover:border-line"
            }`}
          >
            <span className="block text-[16px] text-ink">{brand.name}</span>
            <span className="mt-0.5 block text-[13.5px] text-ink-2">{brand.tagline}</span>
          </button>
        );
      })}
    </div>
  );
}
