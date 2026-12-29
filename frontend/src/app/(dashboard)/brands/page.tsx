"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import BrandCarousel from "@/components/brandsComponents/BrandCarousel";
import ForYouBar from "@/components/brandsComponents/ForYouBar";
import FiltersPanel from "@/components/brandsComponents/FiltersPanel";
import ProductCard from "@/components/brandsComponents/ProductCard";
import ProductGrid from "@/components/brandsComponents/ProductGrid";
import StorefrontHeading from "@/components/brandsComponents/StorefrontHeading";
import { getApiErrorMessage } from "@/config/ApiConfig";
import {
  catalogQueryFromSearchParams,
  listCatalog,
  listForYou,
  type CatalogResponse,
  type PersonalCatalog,
} from "@/lib/catalogApi";

const FILTER_KEYS = [
  "q",
  "category",
  "brand_id",
  "style",
  "colour",
  "size",
  "outlet",
  "location",
  "max_price_minor",
  "my_size",
] as const;

function BrandsLoadingShell() {
  return (
    <main className="min-h-screen flex-1 bg-[#9CAF8820]">
      <div className="max-w-[1400px] px-4 py-7 md:px-8">
        <div className="flex items-center gap-3 text-[12.5px] text-[#6b7a60]">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#e8e2d9] border-t-[#9CAF88]" />
          Loading catalog…
        </div>
      </div>
    </main>
  );
}

function CatalogBrowser() {
  const router = useRouter();
  const pathname = usePathname() ?? "/brands";
  const searchParams = useSearchParams();
  const queryKey = searchParams.toString();

  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [forYou, setForYou] = useState<PersonalCatalog | null>(null);
  const [showAllOthers, setShowAllOthers] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(queryKey);
    const query = catalogQueryFromSearchParams(params);
    Promise.all([
      listCatalog(query),
      listForYou(query, {
        // Choosing one colour by hand is a clearer wish than the saved palette.
        myColours: params.get("palette") !== "off" && !query.colour,
        mySize: params.get("my_size") === "1",
      }),
    ])
      .then(([data, mine]) => {
        if (cancelled) return;
        setCatalog(data);
        setForYou(mine);
        setError("");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(getApiErrorMessage(err, "Could not load the catalog."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [queryKey, reloadKey]);

  function updateFilters(updates: Partial<Record<string, string | null>>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === undefined || value === "") next.delete(key);
      else next.set(key, value);
    }
    const nextQuery = next.toString();
    if (nextQuery === queryKey) return;
    setLoading(true);
    setError("");
    router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, {
      scroll: false,
    });
  }

  function resetFilters() {
    updateFilters(
      Object.fromEntries(FILTER_KEYS.map((key) => [key, null])) as Record<
        string,
        null
      >,
    );
  }

  const q = searchParams.get("q") ?? "";
  const category = searchParams.get("category") ?? "";
  const brandId = searchParams.get("brand_id") ?? "";
  const style = searchParams.get("style") ?? "";
  const colour = searchParams.get("colour") ?? "";
  const size = searchParams.get("size") ?? "";
  const outlet = searchParams.get("outlet") ?? "";
  const location = searchParams.get("location") ?? "";
  const rawMaxPrice = searchParams.get("max_price_minor");
  const maxPriceMinor =
    rawMaxPrice && /^\d+$/.test(rawMaxPrice) ? Number(rawMaxPrice) : null;
  const activeFilterCount = FILTER_KEYS.filter((key) =>
    Boolean(searchParams.get(key)),
  ).length;

  const facets = catalog?.facets ?? null;
  const brands = facets?.brands ?? [];

  return (
    <main className="min-h-screen flex-1 bg-[#9CAF8820]">
      <div className="max-w-[1400px] px-4 py-7 md:px-8">
        {/* Heading */}
        <div className="mb-6">
          <StorefrontHeading
            eyebrow="Curated Catalog"
            title="Curated Brand Storefront"
            subtitle="Browse and filter the catalog. Sample entries are synthetic demo data, not live brand availability."
          />
        </div>

        {catalog?.is_sample_catalog && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-[#d8e3cf] bg-[#F4F8F0] px-4 py-3 text-[11.5px] leading-relaxed text-[#3D5233]"
          >
            <span className="font-bold uppercase tracking-[0.12em]">
              Sample catalogue
            </span>{" "}
            — {catalog.catalog_total} clearly labelled demo products. Names,
            brands, prices and stock are synthetic and are not live brand
            inventory or availability.
          </div>
        )}

        {/* Brand carousel */}
        <BrandCarousel
          brands={brands}
          activeBrandId={brandId || null}
          onBrandSelect={(id) => updateFilters({ brand_id: id })}
        />

        {forYou && (
          <ForYouBar
            personal={forYou.personal}
            coloursOn={forYou.personal.has_colours && searchParams.get("palette") !== "off" && !colour}
            sizeOn={searchParams.get("my_size") === "1"}
            onColours={(on) => updateFilters({ palette: on ? null : "off", ...(on ? { colour: null } : {}) })}
            onSize={(on) => updateFilters({ my_size: on ? "1" : null })}
          />
        )}

        {/* Filters bar — horizontal, above grid */}
        <FiltersPanel
          q={q}
          onSearch={(value) => updateFilters({ q: value || null })}
          facets={facets}
          category={category}
          onCategoryChange={(value) =>
            updateFilters({ category: value || null })
          }
          style={style}
          onStyleChange={(value) => updateFilters({ style: value || null })}
          colour={colour}
          onColourChange={(value) => updateFilters({ colour: value || null })}
          size={size}
          onSizeChange={(value) => updateFilters({ size: value || null })}
          outlet={outlet}
          onOutletChange={(value) => updateFilters({ outlet: value || null })}
          location={location}
          onLocationChange={(value) =>
            updateFilters({ location: value || null })
          }
          maxPriceMinor={maxPriceMinor}
          onMaxPriceChange={(value) =>
            updateFilters({
              max_price_minor: value === null ? null : String(value),
            })
          }
          activeFilterCount={activeFilterCount}
          onReset={resetFilters}
        />

        {/* Product grid states */}
        {loading ? (
          <div className="flex items-center gap-2.5 rounded-2xl border border-[#e8e2d9] bg-white px-5 py-10 text-[12.5px] text-[#9B9690]">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#e8e2d9] border-t-[#9CAF88]" />
            Loading catalog…
          </div>
        ) : error ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-100 bg-red-50 px-5 py-6 text-[12px] text-red-700"
          >
            <p>{error}</p>
            <button
              type="button"
              onClick={() => {
                setError("");
                setLoading(true);
                setReloadKey((key) => key + 1);
              }}
              className="mt-3 rounded-lg border border-red-200 bg-white px-3.5 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-red-700 hover:bg-red-50"
            >
              Retry
            </button>
          </div>
        ) : catalog && forYou ? (
          <>
            {(forYou.items.length > 0 || forYou.others.length === 0) && (
              <ProductGrid
                products={forYou.items}
                total={forYou.total}
                catalogTotal={catalog.catalog_total}
                hasFilters={activeFilterCount > 0}
                onResetFilters={resetFilters}
              />
            )}
            {forYou.others.length > 0 && (
              <section aria-label="More colours to explore" className="mt-9">
                <h2 className="text-[17px] font-bold tracking-[-0.01em] text-[#1a1a18]">More colours to explore</h2>
                <p className="mb-4 mt-0.5 text-[12.5px] text-[#6b6a64]">
                  {forYou.items.length === 0
                    ? "Nothing here is in your colours with these filters, but these fit the rest."
                    : "Outside your palette, in case you want a change."}
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                  {(showAllOthers ? forYou.others : forYou.others.slice(0, 6)).map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
                {forYou.others.length > 6 && (
                  <button
                    type="button"
                    onClick={() => setShowAllOthers((all) => !all)}
                    className="mx-auto mt-5 block rounded-xl border border-[#d8d2c8] bg-white px-5 py-2.5 text-[12.5px] font-semibold text-[#3D5233] hover:border-[#9CAF88]"
                  >
                    {showAllOthers ? "Show fewer" : `Show all ${forYou.others.length} other pieces`}
                  </button>
                )}
              </section>
            )}
          </>
        ) : null}
      </div>
    </main>
  );
}

export default function BrandsPage() {
  return (
    <Suspense fallback={<BrandsLoadingShell />}>
      <CatalogBrowser />
    </Suspense>
  );
}
