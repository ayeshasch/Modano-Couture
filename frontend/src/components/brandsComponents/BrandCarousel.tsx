// BrandCarousel.tsx — compact horizontal brand selector

import type { Brand } from "./types";

interface BrandCarouselProps {
  brands: Brand[];
  activeBrandId: string | null;
  onBrandSelect: (id: string | null) => void;
}

export default function BrandCarousel({ brands, activeBrandId, onBrandSelect }: BrandCarouselProps) {
  return (
    <div className="mb-5 min-w-0">
      <p className="text-[10px] font-semibold text-ink-3 mb-3">
        Curated Ateliers
      </p>
      <div className="flex flex-nowrap gap-2.5 overflow-x-auto pb-1 scrollbar-none -mx-1 px-1">
        {brands.map((brand) => {
          const active = activeBrandId === brand.id;
          return (
            <button
              key={brand.id}
              onClick={() => onBrandSelect(active ? null : brand.id)}
              className={`
                flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border shrink-0
                transition-all duration-150
                ${active
                  ? "bg-fill border-ink shadow-sm"
                  : "bg-surface border-line hover:border-sage"
                }
              `}
            >
              <div className={`
                w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-bold shrink-0
                ${active ? "bg-white/20 text-white" : "bg-wash text-ink"}
              `}>
                {brand.initials}
              </div>
              <div className="text-left">
                <p className={`text-[12.5px] font-semibold leading-tight whitespace-nowrap ${active ? "text-white" : "text-ink"}`}>
                  {brand.name}
                </p>
                <p className={`text-[10.5px] whitespace-nowrap mt-px ${active ? "text-white/70" : "text-ink-3"}`}>
                  {brand.tagline}
                </p>
              </div>
            </button>
          );
        })}
      </div>
      <div className="mt-4 h-px bg-gradient-to-r from-wash via-sunken to-transparent" />
    </div>
  );
}