"use client";

// FiltersPanel.tsx — horizontal filter bar wired to the catalog API.

import type { CatalogFacets } from "@/lib/catalogApi";

interface FiltersPanelProps {
  q: string;
  onSearch: (value: string) => void;
  facets: CatalogFacets | null;
  category: string;
  onCategoryChange: (value: string) => void;
  style: string;
  onStyleChange: (value: string) => void;
  colour: string;
  onColourChange: (value: string) => void;
  size: string;
  onSizeChange: (value: string) => void;
  outlet: string;
  onOutletChange: (value: string) => void;
  location: string;
  onLocationChange: (value: string) => void;
  maxPriceMinor: number | null;
  onMaxPriceChange: (value: number | null) => void;
  activeFilterCount: number;
  onReset: () => void;
}

const selectClass =
  "rounded-lg border border-[#e8e2d9] bg-[#F5F2EE] px-2.5 py-1.5 text-[11.5px] font-medium text-[#3D5233] outline-none transition-colors focus:border-[#9CAF88]";

export default function FiltersPanel({
  q,
  onSearch,
  facets,
  category,
  onCategoryChange,
  style,
  onStyleChange,
  colour,
  onColourChange,
  size,
  onSizeChange,
  outlet,
  onOutletChange,
  location,
  onLocationChange,
  maxPriceMinor,
  onMaxPriceChange,
  activeFilterCount,
  onReset,
}: FiltersPanelProps) {
  const styles = ["All", ...(facets?.styles ?? [])];
  const activeStyle = style || "All";
  const maxPkr = Math.max(
    1000,
    Math.ceil((facets?.max_price_minor ?? 50_000_00) / 100 / 500) * 500,
  );
  const sliderValue = maxPriceMinor ? maxPriceMinor / 100 : maxPkr;
  const sliderPct = Math.max(
    0,
    Math.min(100, ((sliderValue - 1000) / (maxPkr - 1000)) * 100),
  );

  return (
    <div className="mb-6 rounded-2xl border border-[#e8e2d9] bg-white px-5 py-4">
      <div className="flex flex-col gap-4">
        {/* Search */}
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            onSearch(String(data.get("q") ?? "").trim());
          }}
        >
          <label
            htmlFor="catalog-search"
            className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9B9690]"
          >
            Search
          </label>
          <input
            key={q}
            id="catalog-search"
            name="q"
            type="search"
            defaultValue={q}
            aria-label="Search catalog"
            placeholder="Garment, brand, colour, size or outlet…"
            className="min-w-[220px] flex-1 rounded-lg border border-[#e8e2d9] bg-[#F5F2EE] px-3.5 py-2 text-[12px] text-[#1a2417] outline-none transition-colors placeholder:text-[#9B9690] focus:border-[#9CAF88]"
          />
          <button
            type="submit"
            className="rounded-lg bg-[#3D5233] px-4 py-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#32452a]"
          >
            Search
          </button>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="rounded-lg border border-[#e8e2d9] bg-white px-3.5 py-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6b7a60] transition-colors hover:border-[#9CAF88] hover:text-[#3D5233]"
            >
              Reset filters
            </button>
          )}
        </form>

        {/* Style tags */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 shrink-0 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9B9690]">
            Style
          </span>
          {styles.map((tag) => (
            <button
              key={tag}
              type="button"
              aria-pressed={activeStyle === tag}
              onClick={() => {
                if (tag === "All" || activeStyle === tag) onStyleChange("");
                else onStyleChange(tag);
              }}
              className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-[12px] font-medium transition-all duration-150 ${
                activeStyle === tag
                  ? "bg-[#9CAF88] text-white shadow-sm"
                  : "bg-[#F5F2EE] text-[#4a5e3a] hover:bg-[#e8ede3]"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 border-t border-[#e8e2d9] pt-3 lg:flex-row lg:items-center lg:gap-5">
          {/* Category, size, colour */}
          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="filter-category" className="sr-only">
              Category
            </label>
            <select
              id="filter-category"
              aria-label="Category"
              value={category}
              onChange={(event) => onCategoryChange(event.target.value)}
              className={selectClass}
            >
              <option value="">All categories</option>
              {facets?.categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <select
              aria-label="Size"
              value={size}
              onChange={(event) => onSizeChange(event.target.value)}
              className={selectClass}
            >
              <option value="">All sizes</option>
              {facets?.sizes.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <select
              aria-label="Colour"
              value={colour}
              onChange={(event) => onColourChange(event.target.value)}
              className={selectClass}
            >
              <option value="">All colours</option>
              {facets?.colours.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          {/* Price range */}
          <div className="flex min-w-[220px] items-center gap-3 lg:ml-auto">
            <label
              htmlFor="filter-max-price"
              className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9B9690]"
            >
              Max
            </label>
            <input
              id="filter-max-price"
              aria-label="Maximum price"
              type="range"
              min={1000}
              max={maxPkr}
              step={500}
              value={Math.min(Math.max(sliderValue, 1000), maxPkr)}
              onChange={(event) => {
                const nextPkr = Number(event.target.value);
                onMaxPriceChange(nextPkr >= maxPkr ? null : nextPkr * 100);
              }}
              className="h-[3px] w-[120px] cursor-pointer appearance-none rounded-full [&::-webkit-slider-runnable-track]:h-[3px] [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-thumb]:mt-[-5.5px] [&::-webkit-slider-thumb]:h-[14px] [&::-webkit-slider-thumb]:w-[14px] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-[#3D5233] [&::-webkit-slider-thumb]:shadow-md"
              style={{
                background: `linear-gradient(to right, #3D5233 0%, #3D5233 ${sliderPct}%, #ddd8d0 ${sliderPct}%, #ddd8d0 100%)`,
              }}
            />
            <span className="whitespace-nowrap text-[12px] font-semibold text-[#3D5233]">
              PKR {sliderValue.toLocaleString("en-US")}
            </span>
          </div>
        </div>

        {/* Outlet and location */}
        {(facets?.outlets.length ?? 0) > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="mr-1 shrink-0 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9B9690]">
              Availability
            </span>
            <select
              aria-label="Outlet"
              value={outlet}
              onChange={(event) => onOutletChange(event.target.value)}
              className={selectClass}
            >
              <option value="">All sample outlets</option>
              {facets?.outlets.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <select
              aria-label="Location"
              value={location}
              onChange={(event) => onLocationChange(event.target.value)}
              className={selectClass}
            >
              <option value="">All locations</option>
              {facets?.locations.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
}
