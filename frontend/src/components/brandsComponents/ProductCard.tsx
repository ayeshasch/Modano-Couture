// ProductCard.tsx — compact premium product card

import Link from "next/link";
import { Sparkles } from "lucide-react";
import AddToCart from "./AddToCart";
import { tryOnLink } from "@/lib/aiApi";
import { formatPkrMinor, type CatalogProduct } from "@/lib/catalogApi";

interface ProductCardProps {
  product: CatalogProduct;
}

export default function ProductCard({ product }: ProductCardProps) {
  return (
    <article
      data-testid={`product-card-${product.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#e8e2d9] bg-white transition-all duration-200 hover:border-[#9CAF88]/60 hover:shadow-[0_6px_24px_rgba(60,90,40,0.09)]"
    >
      {/* Image */}
      <div className="relative h-[250px] overflow-hidden bg-[#F3EFE8]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {(product.is_exclusive || product.is_sample) && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-[#3D5233] px-2.5 py-1 text-[10.5px] font-semibold text-white shadow-sm">
            {product.is_exclusive ? "Modano exclusive" : "Sample product"}
          </span>
        )}
        <Link
          href={tryOnLink("product", product.id)}
          aria-label={`Try on ${product.name}`}
          className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11.5px] font-semibold text-[#3D4A35] shadow-sm hover:bg-white"
        >
          <Sparkles className="h-3 w-3" /> Try on
        </Link>
      </div>
      {/* Info */}
      <div className="flex flex-1 flex-col px-4 py-3.5">
        <p className="mb-0.5 text-[11px] text-[#7d7871]">
          {product.brand} · {product.category}
        </p>
        <div className="mb-2 flex items-start justify-between gap-3">
          <h3 className="text-[14px] font-semibold leading-snug tracking-[-0.01em] text-[#1a2417]">
            {product.name}
          </h3>
          <span className="shrink-0 text-[14px] font-bold tracking-tight text-[#1a2417]">
            {formatPkrMinor(product.price_minor)}
          </span>
        </div>

        <div className="mb-3 space-y-1 text-[11.5px] leading-relaxed text-[#6b6a64]">
          <p className="flex items-center gap-1.5">
            {product.colours.map((colour) => (
              <span
                key={colour.hex}
                title={colour.name}
                className="inline-block h-3 w-3 rounded-full border border-black/10"
                style={{ backgroundColor: colour.hex }}
              />
            ))}
            <span>{product.colours.map((colour) => colour.name).join(", ")}</span>
          </p>
          {(product.match?.colour_reason || product.match?.your_size) && (
            <p className="flex flex-wrap gap-1.5 pt-0.5">
              {product.match.colour_reason && (
                <span className="rounded-full bg-[#EEF1E9] px-2 py-0.5 text-[11px] font-semibold text-[#3D5233]">
                  {product.match.colour_reason === "liked" ? "A colour you like" : "In your palette"}
                </span>
              )}
              {product.match.your_size && product.match.your_size !== "One Size" && (
                <span className="rounded-full bg-[#F3EFE8] px-2 py-0.5 text-[11px] font-semibold text-[#5b564e]">
                  Your size: {product.match.your_size}
                </span>
              )}
            </p>
          )}
          <p>
            {product.stock} in stock · {product.location}
          </p>
        </div>

        <div className="mt-auto">
          <AddToCart
            productId={product.id}
            name={product.name}
            sizes={product.sizes}
            soldOut={product.stock < 1}
          />
        </div>
      </div>
    </article>
  );
}
