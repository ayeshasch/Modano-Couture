// ProductCard.tsx — compact premium product card

import { formatPkrMinor, type CatalogProduct } from "@/lib/catalogApi";

interface ProductCardProps {
  product: CatalogProduct;
}

export default function ProductCard({ product }: ProductCardProps) {
  return (
    <article
      data-testid={`product-card-${product.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#e8e2d9] bg-white transition-all duration-200 hover:-translate-y-[2px] hover:border-[#9CAF88]/60 hover:shadow-[0_6px_24px_rgba(60,90,40,0.09)]"
    >
      {/* Image */}
      <div className="relative h-[200px] overflow-hidden bg-[#f0ede8]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image_url}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />
        {product.is_sample && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-[#3D5233] px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.14em] text-white shadow-sm">
            Sample product
          </span>
        )}
        <span className="absolute right-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#3D5233] shadow-sm backdrop-blur-sm">
          {product.category}
        </span>
      </div>
      {/* Info */}
      <div className="flex flex-1 flex-col px-4 py-3.5">
        <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9B9690]">
          {product.brand}
        </p>
        <h3 className="mb-2 text-[13.5px] font-semibold leading-snug tracking-[-0.01em] text-[#1a2417]">
          {product.name}
        </h3>

        <div className="mb-3 space-y-1 text-[11px] leading-relaxed text-[#6b6a64]">
          <p>
            Sizes: {product.sizes.join(" · ")} · Stock: {product.stock}
          </p>
          <p>
            Seller: {product.seller_name} · {product.location}
          </p>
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
        </div>

        <div className="mt-auto flex items-center justify-between gap-2">
          <span className="text-[15px] font-bold tracking-tight text-[#1a2417]">
            {formatPkrMinor(product.price_minor)}
          </span>
          <button
            type="button"
            disabled
            title="Cart checkout is not implemented yet"
            className="cursor-not-allowed rounded-lg bg-[#9CAF88]/60 px-3.5 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.1em] text-white"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </article>
  );
}
