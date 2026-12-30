"use client";

// FiltersPanel.tsx — horizontal filter bar wired to the catalog API.

import Button from "@/components/ui/Button";
import { Input, Range, Select } from "@/components/ui/Field";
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

  const choices: [string, string, string, string[], (value: string) => void][] = [
    ["Category", "All categories", category, facets?.categories ?? [], onCategoryChange],
    ["Size", "All sizes", size, facets?.sizes ?? [], onSizeChange],
    ["Colour", "All colours", colour, facets?.colours ?? [], onColourChange],
    ["Outlet", "All sample outlets", outlet, facets?.outlets ?? [], onOutletChange],
    ["Location", "All locations", location, facets?.locations ?? [], onLocationChange],
  ];

  return (
    <div className="mb-8 space-y-4">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <form
          className="flex w-full gap-2 md:w-[400px]"
          onSubmit={(event) => {
            event.preventDefault();
            onSearch(String(new FormData(event.currentTarget).get("q") ?? "").trim());
          }}
        >
          <Input
            key={q}
            id="catalog-search"
            name="q"
            type="search"
            defaultValue={q}
            aria-label="Search catalog"
            placeholder="Garment, brand, colour or outlet"
          />
          <Button type="submit">Search</Button>
        </form>
        <div role="group" aria-label="Styles" className="flex flex-wrap items-center gap-x-6 gap-y-1">
          {styles.map((tag) => (
            <button
              key={tag}
              type="button"
              aria-pressed={activeStyle === tag}
              onClick={() => onStyleChange(tag === "All" || activeStyle === tag ? "" : tag)}
              className={`min-h-10 cursor-pointer whitespace-nowrap text-[15px] underline-offset-[7px] transition-colors duration-300 ${
                activeStyle === tag ? "text-ink underline decoration-moss decoration-2" : "text-ink-2 hover:text-ink"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 items-center gap-3 sm:grid-cols-3 xl:grid-cols-[repeat(5,minmax(0,1fr))_minmax(230px,1.3fr)_auto]">
        {choices.map(([label, all, value, options, onChange]) => (
          <Select key={label} aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
            <option value="">{all}</option>
            {options.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
        ))}
        <div className="col-span-2 flex items-center gap-4 sm:col-span-1 xl:pl-3">
          <Range
            aria-label="Maximum price"
            min={1000}
            max={maxPkr}
            step={500}
            value={Math.min(Math.max(sliderValue, 1000), maxPkr)}
            onChange={(event) => {
              const nextPkr = Number(event.target.value);
              onMaxPriceChange(nextPkr >= maxPkr ? null : nextPkr * 100);
            }}
          />
          <span className="whitespace-nowrap text-[14px] tabular-nums text-ink-2">
            Up to PKR {sliderValue.toLocaleString("en-US")}
          </span>
        </div>
        {activeFilterCount > 0 && (
          <Button look="quiet" size="sm" onClick={onReset} className="justify-self-start">
            Reset filters
          </Button>
        )}
      </div>
    </div>
  );
}
