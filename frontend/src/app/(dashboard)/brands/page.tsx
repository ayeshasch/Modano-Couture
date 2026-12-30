"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import BrandCarousel from "@/components/brandsComponents/BrandCarousel";
import ForYouBar from "@/components/brandsComponents/ForYouBar";
import FiltersPanel from "@/components/brandsComponents/FiltersPanel";
import ProductCard from "@/components/brandsComponents/ProductCard";
import ProductGrid, { SHOP_GRID } from "@/components/brandsComponents/ProductGrid";
import Button from "@/components/ui/Button";
import { Page, PageHeading, SectionTitle } from "@/components/ui/Page";
import { Problem, TileSkeletons } from "@/components/ui/States";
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

function ShopFrame({ children }: { children: React.ReactNode }) {
  return (
    <Page>
      <PageHeading label="The boutique" title="Shop" intro="Modano prints and curated pieces, shown in your colours first." />
      {children}
    </Page>
  );
}

const LOADING = (
  <>
    <p role="status" className="sr-only">
      Loading catalog…
    </p>
    <TileSkeletons count={8} className={SHOP_GRID} />
  </>
);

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
    <ShopFrame>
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

      {loading ? (
        LOADING
      ) : error ? (
        <Problem
          onRetry={() => {
            setError("");
            setLoading(true);
            setReloadKey((key) => key + 1);
          }}
        >
          {error}
        </Problem>
      ) : catalog && forYou ? (
        <div className="page-in">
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
            <section aria-label="More colours to explore" className="mt-14 border-t border-line pt-9">
              <SectionTitle>More colours to explore</SectionTitle>
              <p className="-mt-2 mb-6 text-[15px] text-ink-2">
                {forYou.items.length === 0
                  ? "Nothing here is in your colours with these filters, but these fit the rest."
                  : "Outside your palette, in case you want a change."}
              </p>
              <div className={SHOP_GRID}>
                {(showAllOthers ? forYou.others : forYou.others.slice(0, 8)).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              {forYou.others.length > 8 && (
                <Button look="outline" className="mt-10" onClick={() => setShowAllOthers((all) => !all)}>
                  {showAllOthers ? "Show fewer" : `Show all ${forYou.others.length} other pieces`}
                </Button>
              )}
            </section>
          )}
        </div>
      ) : null}

      {catalog?.is_sample_catalog && (
        <p role="note" className="mt-14 max-w-[90ch] border-t border-line pt-6 text-[14px] leading-relaxed text-ink-2">
          Sample catalogue: {catalog.catalog_total} clearly labelled demo products. Names, brands, prices and stock are
          synthetic and are not live brand inventory or availability.
        </p>
      )}
    </ShopFrame>
  );
}

export default function BrandsPage() {
  return (
    <Suspense fallback={<ShopFrame>{LOADING}</ShopFrame>}>
      <CatalogBrowser />
    </Suspense>
  );
}
