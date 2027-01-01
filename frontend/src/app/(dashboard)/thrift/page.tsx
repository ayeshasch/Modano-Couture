"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { AnimatePresence } from "framer-motion";
import { SHOP_GRID } from "@/components/brandsComponents/ProductGrid";
import BuyThriftDialog from "@/components/thriftComponents/BuyThriftDialog";
import OtherMarkets from "@/components/thriftComponents/OtherMarkets";
import { RatingFields } from "@/components/thriftComponents/Ratings";
import ThriftProductGrid from "@/components/thriftComponents/ThriftProductGrid";
import Button from "@/components/ui/Button";
import { linkClass } from "@/components/ui/buttonStyles";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import GarmentChoice, { NeedsPicture } from "@/components/ui/GarmentChoice";
import OwnPiece, { OWN_GRID } from "@/components/ui/OwnPiece";
import { Page, PageHeading, SectionTitle } from "@/components/ui/Page";
import Segmented, { Chip } from "@/components/ui/Segmented";
import { Empty, ErrorNote, Loading, Problem, TileSkeletons } from "@/components/ui/States";
import { getApiErrorMessage } from "@/config/ApiConfig";
import { formatPkrMinor } from "@/lib/catalogApi";
import { useAuthStore } from "@/store/auth.store";
import { garmentName, listGarmentImages, type GarmentImage } from "@/lib/garmentApi";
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
  type ThriftRatings,
} from "@/lib/thriftApi";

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

const START_RATINGS: ThriftRatings = { fabric: 4, colour: 4, stitching: 4 };

/** The shelf a piece most likely belongs on, from its name. The seller can change it. */
function likelyCategory(name: string): string {
  const shelves: [RegExp, string][] = [
    [/dress|gown|saree|lehenga|abaya/i, "Dresses"],
    [/coat|jacket|blazer/i, "Outerwear"],
    [/trouser|skirt|jeans|pants|shorts/i, "Bottoms"],
    [/knit|cardigan|sweater|hoodie/i, "Knitwear"],
    [/suit|co-ord|kameez/i, "Co-ords"],
  ];
  return shelves.find(([words]) => words.test(name))?.[1] ?? "Tops";
}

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

export default function ThriftPage() {
  const formTop = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<"browse" | "sell" | "others">("browse");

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
  const [prefill, setPrefill] = useState("");
  const [ratings, setRatings] = useState<ThriftRatings>(START_RATINGS);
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
        // "Sell" in the wardrobe opens this page with that piece already chosen.
        const sell = new URLSearchParams(window.location.search).get("sell");
        const wanted = imageItems.find((item) => item.id === sell);
        if (sell) setTab("sell");
        if (wanted) {
          setImageId(wanted.id);
          setPrefill(wanted.title);
          setFormVersion((version) => version + 1);
        }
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
    setPrefill("");
    setRatings(START_RATINGS);
    setFormError("");
    setFormVersion((version) => version + 1);
  }

  function startEdit(listing: ThriftListing) {
    setEditingId(listing.id);
    setSize(listing.size);
    setSelectedStyles(listing.style_tags);
    setImageId(listing.garment_image_id);
    setRatings(listing.ratings ?? START_RATINGS);
    setFormError("");
    setActionError("");
    setFormVersion((version) => version + 1);
  }

  function sellPiece(image: GarmentImage) {
    startNewForm();
    setImageId(image.id);
    setPrefill(image.title);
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
      ratings,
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

  const set = (key: "category" | "condition" | "size") => (event: ChangeEvent<HTMLSelectElement>) =>
    setFilters((current) => ({ ...current, [key]: event.target.value }));

  return (
    <Page>
      <PageHeading
        label="Sustainable fashion"
        title="Thrift Marketplace"
        intro="Buy pre-loved pieces, sell the clothes you no longer wear, or look in other second-hand shops."
      >
        <Segmented
          label="Browse or sell"
          options={[
            { id: "browse", label: "Browse pre-loved" },
            { id: "sell", label: "Sell & manage" },
            { id: "others", label: "Other thrift shops" },
          ]}
          value={tab}
          onChange={setTab}
        />
      </PageHeading>

      {tab === "browse" ? (
        <section aria-label="Browse thrift listings" className="page-in">
          <form
            onSubmit={applySearch}
            className="mb-8 grid grid-cols-2 gap-3 border-b border-line pb-7 md:grid-cols-3 xl:grid-cols-[1.7fr_1fr_1fr_0.8fr_0.9fr_auto]"
          >
            <Input
              id="thrift-search"
              type="search"
              aria-label="Search pre-loved pieces"
              value={qInput}
              onChange={(event) => setQInput(event.target.value)}
              placeholder="Linen shirt, coat"
              maxLength={120}
              className="col-span-2 md:col-span-1"
            />
            <Select aria-label="Category" value={filters.category} onChange={set("category")}>
              <option value="">All categories</option>
              {categoryOptions.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
            <Select aria-label="Condition" value={filters.condition} onChange={set("condition")}>
              <option value="">Any condition</option>
              {THRIFT_CONDITIONS.map((condition) => (
                <option key={condition.value} value={condition.value}>
                  {condition.label}
                </option>
              ))}
            </Select>
            <Select aria-label="Size" value={filters.size} onChange={set("size")}>
              <option value="">Any size</option>
              {sizeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </Select>
            <Input
              aria-label="Highest price in PKR"
              inputMode="numeric"
              value={maxPkrInput}
              onChange={(event) => setMaxPkrInput(event.target.value.replace(/[^\d]/g, ""))}
              placeholder="Up to PKR"
            />
            <div className="col-span-2 flex gap-2 md:col-span-1">
              <Button type="submit">Apply</Button>
              {(hasFilters || qInput || maxPkrInput) && (
                <Button look="quiet" onClick={resetFilters}>
                  Reset
                </Button>
              )}
            </div>
          </form>

          {browseLoading ? (
            <>
              <p role="status" className="sr-only">
                Loading pre-loved listings…
              </p>
              <TileSkeletons count={8} className={SHOP_GRID} />
            </>
          ) : browseError ? (
            <Problem onRetry={() => setBrowseVersion((version) => version + 1)}>{browseError}</Problem>
          ) : (
            <>
            <ThriftProductGrid
              listings={catalog.items}
              total={catalog.total}
              hasFilters={hasFilters}
              onResetFilters={resetFilters}
              onBuy={setBuying}
              ownUid={ownUid}
            />
            {filters.q && (
              <p className="mt-10 border-t border-line pt-6 text-[15px] text-ink-2">
                Still looking?{" "}
                <button type="button" className={`cursor-pointer ${linkClass}`} onClick={() => setTab("others")}>
                  Take this search to other thrift shops
                </button>
              </p>
            )}
            </>
          )}
        </section>
      ) : tab === "others" ? (
        <OtherMarkets initial={filters.q} />
      ) : (
        <section
          aria-label="Sell and manage thrift listings"
          className="page-in grid gap-x-16 gap-y-14 lg:grid-cols-[minmax(340px,420px)_minmax(0,1fr)] lg:items-start"
        >
          <div ref={formTop} className="scroll-mt-24">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 className="font-serif text-[26px] italic leading-tight text-ink">
                {editingListing ? "Edit listing" : "Sell a pre-loved piece"}
              </h2>
              {editingListing && (
                <Button look="quiet" size="sm" onClick={startNewForm}>
                  Cancel edit
                </Button>
              )}
            </div>
            <p className="mb-6 text-[14.5px] leading-relaxed text-ink-2">
              Listings are checked automatically before they appear publicly. You are paid into your wallet only when a
              buyer completes a sale.
            </p>
            {images.length === 0 && !ownLoading && <NeedsPicture />}

            {!editingListing && images.length > 0 && (
              <div className="mb-6">
                <p className="mb-2 text-[14px] text-ink-2">Pick a piece from your wardrobe</p>
                <ul aria-label="Your wardrobe" className="flex gap-2.5 overflow-x-auto p-1">
                  {images.map((image, index) => (
                    <li key={image.id} className="shrink-0">
                      <button
                        type="button"
                        aria-label={`Sell ${garmentName(images, index)}`}
                        aria-pressed={imageId === image.id}
                        onClick={() => sellPiece(image)}
                        className={`block cursor-pointer overflow-hidden rounded-xl ring-offset-2 ring-offset-canvas ${imageId === image.id ? "ring-2 ring-moss" : ""}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={image.url} alt="" className="h-24 w-[76px] bg-paper object-cover" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <form key={formKey} onSubmit={handleSave} className="space-y-5">
              <GarmentChoice id="thrift-form-image" images={images} value={imageId} onChange={setImageId} />
              <Field label="Title" htmlFor="thrift-title">
                <Input
                  id="thrift-title"
                  name="title"
                  required
                  minLength={3}
                  maxLength={120}
                  defaultValue={editingListing?.title ?? prefill}
                  placeholder="Vintage linen over-shirt"
                />
              </Field>
              <Field label="Description (optional)" htmlFor="thrift-description">
                <Textarea
                  id="thrift-description"
                  name="description"
                  rows={3}
                  maxLength={2000}
                  defaultValue={editingListing?.description ?? ""}
                  placeholder="Fit, flaws and care. Please leave out phone numbers and links."
                />
              </Field>
              <div className="grid grid-cols-2 gap-x-4 gap-y-5">
                <Field label="Category" htmlFor="thrift-form-category">
                  <Select id="thrift-form-category" name="category" defaultValue={editingListing?.category ?? likelyCategory(prefill)}>
                    {SELLER_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Condition" htmlFor="thrift-form-condition">
                  <Select id="thrift-form-condition" name="condition" defaultValue={editingListing?.condition ?? "like_new"}>
                    {THRIFT_CONDITIONS.map((condition) => (
                      <option key={condition.value} value={condition.value}>
                        {condition.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Size" htmlFor="thrift-form-size">
                  <Select id="thrift-form-size" value={size} onChange={(event) => setSize(event.target.value)}>
                    {SELLER_SIZES.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Price (PKR)" htmlFor="thrift-form-price">
                  <Input
                    id="thrift-form-price"
                    name="price_pkr"
                    type="number"
                    min={1}
                    step={1}
                    required
                    defaultValue={editingListing ? String(editingListing.price_minor / 100) : ""}
                    placeholder="3200"
                  />
                </Field>
              </div>
              <RatingFields value={ratings} onChange={setRatings} />
              <fieldset>
                <legend className="mb-2 text-[14px] text-ink-2">Style</legend>
                <div className="flex flex-wrap gap-2">
                  {SELLER_STYLE_TAGS.map((tag) => (
                    <Chip key={tag} aria-label={`Style ${tag}`} active={selectedStyles.includes(tag)} onClick={() => toggleStyle(tag)}>
                      {tag}
                    </Chip>
                  ))}
                </div>
              </fieldset>
              {formError && <ErrorNote>{formError}</ErrorNote>}
              <Button type="submit" look="key" size="lg" className="w-full" busy={saving} disabled={saving || images.length === 0}>
                {saving ? "Saving…" : editingListing ? "Save changes" : "Publish listing"}
              </Button>
            </form>
          </div>

          <div>
            <SectionTitle note={!ownLoading && !ownError && `${ownListings.length} listed`}>Your thrift listings</SectionTitle>
            {actionError && <ErrorNote className="mb-5">{actionError}</ErrorNote>}
            {ownLoading ? (
              <Loading>Loading your thrift listings…</Loading>
            ) : ownError ? (
              <Problem onRetry={() => setOwnVersion((version) => version + 1)}>{ownError}</Problem>
            ) : ownListings.length === 0 ? (
              <Empty title="No thrift listings yet">
                Publish your first pre-loved piece with the form. Approved pieces appear in the marketplace for everyone.
              </Empty>
            ) : (
              <ul className={OWN_GRID}>
                {ownListings.map((listing) => {
                  const archived = listing.status === "archived";
                  const sold = listing.status === "sold";
                  const moderation = listing.moderation_status;
                  return (
                    <OwnPiece
                      key={listing.id}
                      testId={`thrift-own-${listing.id}`}
                      image={listing.image_url}
                      name={listing.title}
                      state={archived ? "Archived" : sold ? "Sold" : "Active"}
                      price={formatPkrMinor(listing.price_minor)}
                      lines={[
                        `${listing.category} · Size ${listing.size} · ${conditionLabel(listing.condition)}`,
                        <span
                          key="check"
                          className={moderation === "rejected" ? "text-danger" : moderation === "pending" ? "text-notice" : "text-moss"}
                        >
                          {moderation === "rejected" ? "Rejected" : moderation === "pending" ? "Pending review" : "Approved"}
                        </span>,
                      ]}
                      note={
                        listing.moderation_reason && moderation !== "approved" ? (
                          <p className="mt-2 rounded-xl bg-notice-wash px-3.5 py-2.5 text-[14px] leading-relaxed text-notice">
                            {listing.moderation_reason}
                          </p>
                        ) : null
                      }
                      locked={archived || sold}
                      editing={editingId === listing.id}
                      archiving={archivingId === listing.id}
                      onEdit={() => {
                        startEdit(listing);
                        formTop.current?.scrollIntoView({ block: "start" });
                      }}
                      onArchive={() => {
                        void handleArchive(listing);
                      }}
                    />
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      )}

      <AnimatePresence>
        {buying && (
          <BuyThriftDialog
            listing={buying}
            onClose={() => setBuying(null)}
            onBought={() => setBrowseVersion((version) => version + 1)}
          />
        )}
      </AnimatePresence>
    </Page>
  );
}
