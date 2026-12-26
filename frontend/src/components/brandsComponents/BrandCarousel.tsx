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
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9B9690] mb-3">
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
                  ? "bg-[#3D5233] border-[#3D5233] shadow-sm"
                  : "bg-white border-[#e8e2d9] hover:border-[#9CAF88]"
                }
              `}
            >
              <div className={`
                w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-bold shrink-0
                ${active ? "bg-white/20 text-white" : "bg-[#edf2e8] text-[#3D5233]"}
              `}>
                {brand.initials}
              </div>
              <div className="text-left">
                <p className={`text-[12.5px] font-semibold leading-tight whitespace-nowrap ${active ? "text-white" : "text-[#1a2417]"}`}>
                  {brand.name}
                </p>
                <p className={`text-[10.5px] whitespace-nowrap mt-px ${active ? "text-white/70" : "text-[#9B9690]"}`}>
                  {brand.tagline}
                </p>
              </div>
            </button>
          );
        })}
      </div>
      <div className="mt-4 h-px bg-gradient-to-r from-[#d8e8d0] via-[#e8e3dc] to-transparent" />
    </div>
  );
}