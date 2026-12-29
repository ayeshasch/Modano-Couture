"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Clock,
  Loader2,
  Pencil,
  Recycle,
  Search,
  Tag,
  XCircle,
} from "lucide-react";
import StorefrontHeading from "@/components/brandsComponents/StorefrontHeading";
import BuyThriftDialog from "@/components/thriftComponents/BuyThriftDialog";
import ThriftProductGrid from "@/components/thriftComponents/ThriftProductGrid";
import { getApiErrorMessage } from "@/config/ApiConfig";
import { formatPkrMinor } from "@/lib/catalogApi";
import { useAuthStore } from "@/store/auth.store";
import { listGarmentImages, type GarmentImage } from "@/lib/garmentApi";
import {
  SELLER_CATEGORIES,
  SELLER_SIZES,
  SELLER_STYLE_TAGS,
} from "@/lib/sellerApi";
import {
  THRIFT_CONDITIONS,
  archiveThriftListing,
  conditionLabel,
  createThriftListing,
  listMyThriftListings,
  listThriftCatalog,
  updateThriftListing,
  type ThriftCatalogResponse,
  type ThriftListing,
  type ThriftListingPayload,
} from "@/lib/thriftApi";

const inputClass =
  "w-full rounded-lg border border-[#E7E3DC] bg-[#FDFCFA] px-3 py-2 text-[12px] text-[#1a2417] outline-none transition-colors placeholder:text-[#B9B3AB] focus:border-[#9CAF88]";
const labelClass =
  "mb-1 block text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#6A6A66]";

const EMPTY_CATALOG: ThriftCatalogResponse = {
  items: [],
  total: 0,
  facets: {
    categories: [],
    conditions: [],
    sizes: [],
    styles: [],
    max_price_minor: 0,
  },
};

interface BrowseFilters {
  q: string;
  category: string;
  condition: string;
  size: string;
  maxPriceMinor?: number;
}

const EMPTY_FILTERS: BrowseFilters = {
  q: "",
  category: "",
  condition: "",
  size: "",
};

function StyleChip({
  label,
  active,
  onToggle,
}: {
  label: string;
  active: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`Style ${label}`}
      aria-pressed={active}
      onClick={onToggle}
      className={`rounded-lg px-3 py-1.5 text-[11.5px] font-medium transition-colors ${
        active
          ? "bg-[#9CAF88] text-white"
          : "bg-[#F5F2EE] text-[#4a5e3a] hover:bg-[#e8ede3]"
      }`}
    >
      {label}
    </button>
  );
}

function ModerationBadge({ listing }: { listing: ThriftListing }) {
  if (listing.moderation_status === "pending") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.1em] text-amber-700">
        <Clock className="h-2.5 w-2.5" /> Pending review
      </span>
    );
  }
  if (listing.moderation_status === "rejected") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.1em] text-red-700">
        <XCircle className="h-2.5 w-2.5" /> Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#9CAF88]/20 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.1em] text-[#3D5233]">
      <CheckCircle2 className="h-2.5 w-2.5" /> Approved
    </span>
  );
}

export default function ThriftPage() {
  const [tab, setTab] = useState<"browse" | "sell">("browse");

  // Public browse state
  const [filters, setFilters] = useState<BrowseFilters>(EMPTY_FILTERS);
  const [qInput, setQInput] = useState("");
  const [maxPkrInput, setMaxPkrInput] = useState("");
  const [catalog, setCatalog] = useState<ThriftCatalogResponse>(EMPTY_CATALOG);
  const [browseLoading, setBrowseLoading] = useState(true);
  const [browseError, setBrowseError] = useState("");
  const [browseVersion, setBrowseVersion] = useState(0);
  const [buying, setBuying] = useState<ThriftListing | null>(null);
  const ownUid = useAuthStore((state) => state.user?.uid);

  // Owner studio state
  const [ownListings, setOwnListings] = useState<ThriftListing[]>([]);
  const [images, setImages] = useState<GarmentImage[]>([]);
  const [ownLoading, setOwnLoading] = useState(true);
  const [ownError, setOwnError] = useState("");
  const [ownVersion, setOwnVersion] = useState(0);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formVersion, setFormVersion] = useState(0);
  const [imageId, setImageId] = useState("");
  const [size, setSize] = useState("M");
  const [selectedStyles, setSelectedStyles] = useState<string[]>(["Casual"]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let cancelled = false;
    listThriftCatalog({
      q: filters.q || undefined,
      category: filters.category || undefined,
      condition: filters.condition || undefined,
      size: filters.size || undefined,
      maxPriceMinor: filters.maxPriceMinor,
    })
      .then((data) => {
        if (cancelled) return;
        setCatalog(data);
        setBrowseError("");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setBrowseError(
          getApiErrorMessage(err, "Could not load pre-loved listings."),
        );
      })
      .finally(() => {
        if (!cancelled) setBrowseLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [filters, browseVersion]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listMyThriftListings(), listGarmentImages()])
      .then(([listingItems, imageItems]) => {
        if (cancelled) return;
        setOwnListings(listingItems);
        setImages(imageItems);
        setImageId((current) => current || imageItems[0]?.id || "");
        setOwnError("");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setOwnError(
          getApiErrorMessage(err, "Could not load your thrift listings."),
        );
      })
      .finally(() => {
        if (!cancelled) setOwnLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [ownVersion]);

  const editingListing =
    editingId === null
      ? null
      : ownListings.find((listing) => listing.id === editingId) ?? null;

  const hasFilters = Boolean(
    filters.q ||
      filters.category ||
      filters.condition ||
      filters.size ||
      filters.maxPriceMinor !== undefined,
  );

  const categoryOptions = useMemo(() => {
    const merged = new Set<string>([
      ...catalog.facets.categories,
      ...SELLER_CATEGORIES,
    ]);
    return Array.from(merged);
  }, [catalog.facets.categories]);

  const sizeOptions = useMemo(() => {
    const merged = new Set<string>([
      ...catalog.facets.sizes,
      ...SELLER_SIZES,
    ]);
    return Array.from(merged).sort((a, b) => {
      const aNum = /^\d+$/.test(a);
      const bNum = /^\d+$/.test(b);
      if (aNum && bNum) return Number(a) - Number(b);
      return a.localeCompare(b);
    });
  }, [catalog.facets.sizes]);

  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let maxPriceMinor: number | undefined;
    const cleaned = maxPkrInput.replace(/[^\d]/g, "");
    if (cleaned) {
      const parsed = Number(cleaned);
      if (Number.isFinite(parsed) && parsed > 0) {
        maxPriceMinor = Math.round(parsed * 100);
      }
    }
    setFilters((current) => ({
      ...current,
      q: qInput.trim(),
      maxPriceMinor,
    }));
  }

  function resetFilters() {
    setFilters(EMPTY_FILTERS);
    setQInput("");
    setMaxPkrInput("");
  }

  function startNewForm() {
    setEditingId(null);
    setSize("M");
    setSelectedStyles(["Casual"]);
    setImageId(images[0]?.id ?? "");
    setFormError("");
    setFormVersion((version) => version + 1);
  }

  function startEdit(listing: ThriftListing) {
    setEditingId(listing.id);
    setSize(listing.size);
    setSelectedStyles(listing.style_tags);
    setImageId(listing.garment_image_id);
    setFormError("");
    setActionError("");
    setFormVersion((version) => version + 1);
  }

  function toggleStyle(tag: string) {
    setSelectedStyles((current) =>
      current.includes(tag)
        ? current.filter((item) => item !== tag)
        : [...current, tag],
    );
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const data = new FormData(event.currentTarget);
    const title = String(data.get("title") ?? "").trim();
    const description = String(data.get("description") ?? "").trim();
    const category = String(data.get("category") ?? "");
    const condition = String(data.get("condition") ?? "");
    const pricePkr = Number(data.get("price_pkr"));
    const priceInput = String(data.get("price_pkr") ?? "").trim();

    if (title.length < 3) {
      setFormError("Title must be at least 3 characters.");
      return;
    }
    if (!priceInput || !Number.isFinite(pricePkr) || pricePkr <= 0) {
      setFormError("Price must be greater than zero.");
      return;
    }
    if (!imageId) {
      setFormError("Select an uploaded garment image.");
      return;
    }

    const payload: ThriftListingPayload = {
      title,
      description,
      category,
      condition,
      size,
      style_tags: selectedStyles,
      price_minor: Math.round(pricePkr * 100),
      stock: 1,
      garment_image_id: imageId,
    };

    setSaving(true);
    try {
      if (editingId) {
        const saved = await updateThriftListing(editingId, payload);
        setOwnListings((current) =>
          current.map((item) => (item.id === saved.id ? saved : item)),
        );
      } else {
        const saved = await createThriftListing(payload);
        setOwnListings((current) => [saved, ...current]);
      }
      setBrowseVersion((version) => version + 1);
      startNewForm();
    } catch (err) {
      setFormError(
        getApiErrorMessage(err, "Could not save the thrift listing."),
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(listing: ThriftListing) {
    setActionError("");
    setArchivingId(listing.id);
    try {
      const archived = await archiveThriftListing(listing.id);
      setOwnListings((current) =>
        current.map((item) => (item.id === archived.id ? archived : item)),
      );
      if (editingId === archived.id) {
        startNewForm();
      }
      setBrowseVersion((version) => version + 1);
    } catch (err) {
      setActionError(
        getApiErrorMessage(err, "Could not archive the thrift listing."),
      );
    } finally {
      setArchivingId(null);
    }
  }

  const formKey = `${editingId ?? "new"}-${formVersion}`;

  return (
    <main className="min-h-screen bg-[#9CAF8820]">
      <div className="mx-auto max-w-[1400px] px-4 py-7 md:px-8">
        <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <StorefrontHeading
            eyebrow="Sustainable Fashion"
            title="Thrift Marketplace"
            subtitle="Real pre-loved listings from the MODANO community — condition, size, price and seller shown from persisted data."
          />
          <div className="flex gap-2 rounded-xl border border-[#e8e2d9] bg-white p-1">
            <button
              type="button"
              aria-pressed={tab === "browse"}
              onClick={() => setTab("browse")}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.1em] transition-colors ${
                tab === "browse"
                  ? "bg-[#3D5233] text-white"
                  : "text-[#6A6A66] hover:bg-[#F5F2EE]"
              }`}
            >
              <Recycle className="h-3.5 w-3.5" /> Browse pre-loved
            </button>
            <button
              type="button"
              aria-pressed={tab === "sell"}
              onClick={() => setTab("sell")}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.1em] transition-colors ${
                tab === "sell"
                  ? "bg-[#3D5233] text-white"
                  : "text-[#6A6A66] hover:bg-[#F5F2EE]"
              }`}
            >
              <Tag className="h-3.5 w-3.5" /> Sell &amp; manage
            </button>
          </div>
        </div>

        {tab === "browse" ? (
          <section aria-label="Browse thrift listings">
            <form
              onSubmit={applySearch}
              className="mb-6 flex flex-col gap-3 rounded-2xl border border-[#e8e2d9] bg-white px-5 py-4"
            >
              <div className="grid gap-3 md:grid-cols-[1.4fr_1fr_1fr_0.8fr_0.9fr_auto] md:items-end">
                <div>
                  <label htmlFor="thrift-search" className={labelClass}>
                    Search
                  </label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9B9690]" />
                    <input
                      id="thrift-search"
                      value={qInput}
                      onChange={(event) => setQInput(event.target.value)}
                      placeholder="Linen shirt, coat…"
                      maxLength={120}
                      className={`${inputClass} pl-8`}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="thrift-category" className={labelClass}>
                    Category
                  </label>
                  <select
                    id="thrift-category"
                    value={filters.category}
                    onChange={(event) =>
                      setFilters((current) => ({
                        ...current,
                        category: event.target.value,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="">All categories</option>
                    {categoryOptions.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="thrift-condition" className={labelClass}>
                    Condition
                  </label>
                  <select
                    id="thrift-condition"
                    value={filters.condition}
                    onChange={(event) =>
                      setFilters((current) => ({
                        ...current,
                        condition: event.target.value,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="">Any condition</option>
                    {THRIFT_CONDITIONS.map((condition) => (
                      <option key={condition.value} value={condition.value}>
                        {condition.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="thrift-size" className={labelClass}>
                    Size
                  </label>
                  <select
                    id="thrift-size"
                    value={filters.size}
                    onChange={(event) =>
                      setFilters((current) => ({
                        ...current,
                        size: event.target.value,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="">Any size</option>
                    {sizeOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="thrift-max-price" className={labelClass}>
                    Max price (PKR)
                  </label>
                  <input
                    id="thrift-max-price"
                    inputMode="numeric"
                    value={maxPkrInput}
                    onChange={(event) =>
                      setMaxPkrInput(event.target.value.replace(/[^\d]/g, ""))
                    }
                    placeholder="Any"
                    className={inputClass}
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="rounded-lg bg-[#3D5233] px-4 py-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#32452a]"
                  >
                    Apply
                  </button>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="rounded-lg border border-[#E7E3DC] bg-white px-3 py-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6A6A66] transition-colors hover:border-[#9CAF88]"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </form>

            {browseLoading ? (
              <div className="flex items-center gap-2.5 rounded-2xl border border-[#e8e2d9] bg-white px-5 py-8 text-[12.5px] text-[#9B9690]">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading pre-loved listings…
              </div>
            ) : browseError ? (
              <div
                role="alert"
                className="rounded-2xl border border-red-100 bg-red-50 px-5 py-4 text-[11.5px] text-red-600"
              >
                <p>{browseError}</p>
                <button
                  type="button"
                  onClick={() => setBrowseVersion((version) => version + 1)}
                  className="mt-2 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-red-600 hover:bg-red-50"
                >
                  Retry
                </button>
              </div>
            ) : (
              <ThriftProductGrid
                listings={catalog.items}
                total={catalog.total}
                hasFilters={hasFilters}
                onResetFilters={resetFilters}
                onBuy={setBuying}
                ownUid={ownUid}
              />
            )}
          </section>
        ) : (
          <section
            aria-label="Sell and manage thrift listings"
            className="grid gap-4 lg:grid-cols-[380px_1fr] lg:items-start"
          >
            <div className="rounded-2xl border border-[#E7E3DC] bg-white p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-[14px] font-bold text-[#000000]">
                  {editingListing ? "Edit listing" : "Sell a pre-loved piece"}
                </h2>
                {editingListing && (
                  <button
                    type="button"
                    onClick={startNewForm}
                    className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#6A6A66] hover:text-[#3D5233]"
                  >
                    Cancel edit
                  </button>
                )}
              </div>
              <p className="mb-3 rounded-xl border border-[#E7E3DC] bg-[#FDFCFA] px-3 py-2 text-[10.5px] leading-relaxed text-[#6A6A66]">
                Listings are moderated automatically before appearing publicly.
                Listing an item does not credit your wallet; sellers are paid
                only when a buyer completes a sale.
              </p>

              {images.length === 0 && !ownLoading ? (
                <div className="mb-3 rounded-xl border border-dashed border-[#E7E3DC] bg-[#FDFCFA] px-3 py-3 text-[11.5px] leading-relaxed text-[#6A6A66]">
                  Upload at least one garment image first.{" "}
                  <Link
                    href="/wardrobe"
                    className="font-bold text-[#3D5233] underline underline-offset-2"
                  >
                    Go to Wardrobe
                  </Link>
                </div>
              ) : null}

              <form key={formKey} onSubmit={handleSave} className="space-y-3">
                <div>
                  <label htmlFor="thrift-title" className={labelClass}>
                    Title
                  </label>
                  <input
                    id="thrift-title"
                    name="title"
                    required
                    minLength={3}
                    maxLength={120}
                    defaultValue={editingListing?.title ?? ""}
                    placeholder="Vintage linen over-shirt"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="thrift-description" className={labelClass}>
                    Description (optional)
                  </label>
                  <textarea
                    id="thrift-description"
                    name="description"
                    rows={2}
                    maxLength={2000}
                    defaultValue={editingListing?.description ?? ""}
                    placeholder="Fit, flaws, care notes. Do not add phone numbers or links."
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="thrift-form-category" className={labelClass}>
                      Category
                    </label>
                    <select
                      id="thrift-form-category"
                      name="category"
                      defaultValue={editingListing?.category ?? "Tops"}
                      className={inputClass}
                    >
                      {SELLER_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="thrift-form-condition" className={labelClass}>
                      Condition
                    </label>
                    <select
                      id="thrift-form-condition"
                      name="condition"
                      defaultValue={editingListing?.condition ?? "like_new"}
                      className={inputClass}
                    >
                      {THRIFT_CONDITIONS.map((condition) => (
                        <option key={condition.value} value={condition.value}>
                          {condition.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="thrift-form-size" className={labelClass}>
                      Size
                    </label>
                    <select
                      id="thrift-form-size"
                      value={size}
                      onChange={(event) => setSize(event.target.value)}
                      className={inputClass}
                    >
                      {SELLER_SIZES.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="thrift-form-price" className={labelClass}>
                      Price (PKR)
                    </label>
                    <input
                      id="thrift-form-price"
                      name="price_pkr"
                      type="number"
                      min={1}
                      step={1}
                      required
                      defaultValue={
                        editingListing
                          ? String(editingListing.price_minor / 100)
                          : ""
                      }
                      placeholder="3200"
                      className={inputClass}
                    />
                  </div>
                </div>

                <fieldset>
                  <legend className={labelClass}>Style tags</legend>
                  <div className="flex flex-wrap gap-1.5">
                    {SELLER_STYLE_TAGS.map((tag) => (
                      <StyleChip
                        key={tag}
                        label={tag}
                        active={selectedStyles.includes(tag)}
                        onToggle={() => toggleStyle(tag)}
                      />
                    ))}
                  </div>
                </fieldset>

                <div>
                  <label htmlFor="thrift-form-image" className={labelClass}>
                    Garment image
                  </label>
                  <select
                    id="thrift-form-image"
                    name="garment_image_id"
                    value={imageId}
                    onChange={(event) => setImageId(event.target.value)}
                    disabled={images.length === 0}
                    className={inputClass}
                  >
                    <option value="">Select a garment image</option>
                    {images.map((image) => (
                      <option key={image.id} value={image.id}>
                        Garment {image.id.slice(0, 8)} ({image.width} ×{" "}
                        {image.height})
                      </option>
                    ))}
                  </select>
                </div>

                {formError && (
                  <p
                    role="alert"
                    className="rounded-lg bg-red-50 px-3 py-2 text-[11px] text-red-600"
                  >
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={saving || images.length === 0}
                  className="w-full rounded-lg bg-[#3D5233] px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#32452a] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving…"
                    : editingListing
                      ? "Save changes"
                      : "Publish listing"}
                </button>
              </form>
            </div>

            <div className="rounded-2xl border border-[#E7E3DC] bg-white p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-[14px] font-bold text-[#000000]">
                  Your thrift listings
                </h2>
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9B9690]">
                  {ownListings.length} listed
                </span>
              </div>

              {actionError && (
                <p
                  role="alert"
                  className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-[11px] text-red-600"
                >
                  {actionError}
                </p>
              )}

              {ownLoading ? (
                <div className="flex items-center gap-2.5 py-6 text-[12.5px] text-[#9B9690]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading your thrift listings…
                </div>
              ) : ownError ? (
                <div
                  role="alert"
                  className="rounded-xl bg-red-50 px-4 py-3 text-[11.5px] text-red-600"
                >
                  <p>{ownError}</p>
                  <button
                    type="button"
                    onClick={() => setOwnVersion((version) => version + 1)}
                    className="mt-2 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-red-600 hover:bg-red-50"
                  >
                    Retry
                  </button>
                </div>
              ) : ownListings.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-[#E7E3DC] px-4 py-8 text-center">
                  <AlertTriangle className="h-6 w-6 text-[#B9B3AB]" />
                  <p className="text-[12.5px] font-semibold text-[#6A6A66]">
                    No thrift listings yet
                  </p>
                  <p className="max-w-xs text-[11px] leading-relaxed text-[#9B9690]">
                    Publish your first pre-loved piece with the form to see it
                    here. Approved active listings appear in the public
                    marketplace.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {ownListings.map((listing) => {
                    const archived = listing.status === "archived";
                    const sold = listing.status === "sold";
                    const locked = archived || sold;
                    const showModerationNote =
                      listing.moderation_reason &&
                      listing.moderation_status !== "approved";
                    return (
                      <li
                        key={listing.id}
                        data-testid={`thrift-own-${listing.id}`}
                        className="flex flex-col gap-3 rounded-xl border border-[#E7E3DC] bg-[#FDFCFA] p-3 sm:flex-row"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={listing.image_url}
                          alt={`Garment image for ${listing.title}`}
                          className="h-28 w-full shrink-0 rounded-lg object-cover sm:w-28"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-[13px] font-bold text-[#1a2417]">
                              {listing.title}
                            </h3>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.1em] ${
                                archived
                                  ? "bg-[#EFEAE2] text-[#9B9690]"
                                  : sold
                                    ? "bg-[#1a2417]/10 text-[#4a4a42]"
                                    : "bg-[#9CAF88]/20 text-[#3D5233]"
                              }`}
                            >
                              {archived ? "Archived" : sold ? "Sold" : "Active"}
                            </span>
                            <ModerationBadge listing={listing} />
                          </div>
                          <p className="mt-1 text-[11.5px] text-[#6A6A66]">
                            {formatPkrMinor(listing.price_minor)} · Size{" "}
                            {listing.size} · {conditionLabel(listing.condition)}{" "}
                            · {listing.category}
                          </p>
                          {showModerationNote && (
                            <p className="mt-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10.5px] leading-relaxed text-amber-800">
                              {listing.moderation_reason}
                            </p>
                          )}
                          <div className="mt-2.5 flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={locked}
                              onClick={() => startEdit(listing)}
                              className="flex items-center gap-1 rounded-lg border border-[#E7E3DC] bg-white px-2.5 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#3D5233] transition-colors hover:border-[#9CAF88] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <Pencil className="h-3 w-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={locked || archivingId === listing.id}
                              onClick={() => {
                                void handleArchive(listing);
                              }}
                              className="flex items-center gap-1 rounded-lg border border-[#E7E3DC] bg-white px-2.5 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#6A6A66] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {archivingId === listing.id ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Archive className="h-3 w-3" />
                              )}
                              {archivingId === listing.id
                                ? "Archiving…"
                                : "Archive"}
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        )}
      </div>
      {buying && (
        <BuyThriftDialog
          listing={buying}
          onClose={() => setBuying(null)}
          onBought={() => setBrowseVersion((version) => version + 1)}
        />
      )}
    </main>
  );
}
