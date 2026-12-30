import Link from "next/link";
import GarmentPicture, { pictureLabel } from "@/components/ui/Garment";
import AddToCart from "./AddToCart";
import { tryOnLink } from "@/lib/aiApi";
import { formatPkrMinor, type CatalogProduct } from "@/lib/catalogApi";

export default function ProductCard({ product }: { product: CatalogProduct }) {
  const reasons = [
    product.match?.colour_reason && (product.match.colour_reason === "liked" ? "A colour you like" : "In your palette"),
    product.match?.your_size && product.match.your_size !== "One Size" && `Your size: ${product.match.your_size}`,
  ].filter(Boolean) as string[];

  return (
    <article data-testid={`product-card-${product.id}`} className="flex flex-col">
      <GarmentPicture src={product.image_url} alt={product.name}>
        {product.is_exclusive && <span className={`absolute left-3 top-3 ${pictureLabel}`}>Modano exclusive</span>}
        <Link
          href={tryOnLink("product", product.id)}
          aria-label={`Try on ${product.name}`}
          className={`absolute bottom-3 right-3 inline-flex min-h-9 items-center px-3.5 transition-colors hover:bg-white ${pictureLabel}`}
        >
          Try on
        </Link>
      </GarmentPicture>

      <p className="mt-3.5 text-[13.5px] text-ink-2">
        {product.brand} · {product.category}
      </p>
      <h3 className="mt-1 text-[16px] leading-snug text-ink">{product.name}</h3>
      <p className="mt-1 text-[15.5px] tabular-nums text-ink">{formatPkrMinor(product.price_minor)}</p>

      <p className="mt-2.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13.5px] text-ink-2">
        {product.colours.map((colour) => (
          <span
            key={colour.hex}
            title={colour.name}
            className="inline-block h-3.5 w-3.5 rounded-full ring-1 ring-inset ring-black/10"
            style={{ backgroundColor: colour.hex }}
          />
        ))}
        <span>{product.colours.map((colour) => colour.name).join(", ")}</span>
      </p>
      {reasons.length > 0 && (
        <p className="mt-1 flex flex-wrap gap-x-3 text-[13.5px] text-moss">
          {reasons.map((reason) => (
            <span key={reason}>{reason}</span>
          ))}
        </p>
      )}
      <p className="mb-4 mt-0.5 text-[13.5px] text-ink-2">
        {product.stock} in stock · {product.location}
        {product.is_sample && !product.is_exclusive && (
          <>
            {" "}
            · <span>Sample product</span>
          </>
        )}
      </p>

      <div className="mt-auto">
        <AddToCart productId={product.id} name={product.name} sizes={product.sizes} soldOut={product.stock < 1} />
      </div>
    </article>
  );
}
