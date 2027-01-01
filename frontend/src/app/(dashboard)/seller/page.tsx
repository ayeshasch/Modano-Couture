"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Button from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import GarmentChoice, { NeedsPicture } from "@/components/ui/GarmentChoice";
import OwnPiece, { OWN_GRID } from "@/components/ui/OwnPiece";
import { Page, PageHeading, SectionTitle } from "@/components/ui/Page";
import { Chip } from "@/components/ui/Segmented";
import { Empty, ErrorNote, Loading, Problem } from "@/components/ui/States";
import Sales from "@/components/ui/Sales";
import { getApiErrorMessage } from "@/config/ApiConfig";
import { formatPkrMinor } from "@/lib/catalogApi";
import { listGarmentImages, type GarmentImage } from "@/lib/garmentApi";
import {
  SELLER_CATEGORIES,
  SELLER_SIZES,
  SELLER_STYLE_TAGS,
  archiveSellerProduct,
  createSellerProduct,
  listSellerProducts,
  updateSellerProduct,
  type SellerProduct,
  type SellerProductPayload,
} from "@/lib/sellerApi";

/** The same colour names and values the shop uses to match people's palettes. */
const COLOUR_HEX: Record<string, string> = {
  Lilac: "#C8A2C8", Plum: "#6B3F5E", Blush: "#E8C4C0", Rose: "#C96A7B", Burgundy: "#7A1F2B", Red: "#B3262E",
  Rust: "#A64B2A", Terracotta: "#B85C38", Mustard: "#C99A2E", Saffron: "#E3A21A", Olive: "#6B7A4A", Sage: "#9CAF88",
  Forest: "#2F4F3A", Teal: "#2A6F77", "Sky blue": "#8DB4D6", Navy: "#24364B", Ivory: "#F2EDE4", Beige: "#D8C3A5",
  Brown: "#5C4033", White: "#FFFFFF", Grey: "#8A8A88", Charcoal: "#3A3A38", Black: "#1F1F1D",
};

export default function SellerStudioPage() {
  const formTop = useRef<HTMLElement>(null);
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [images, setImages] = useState<GarmentImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formVersion, setFormVersion] = useState(0);
  const [imageId, setImageId] = useState("");
  const [selectedSizes, setSelectedSizes] = useState<string[]>(["M"]);
  const [selectedStyles, setSelectedStyles] = useState<string[]>(["Casual"]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([listSellerProducts(), listGarmentImages()])
      .then(([productItems, imageItems]) => {
        if (cancelled) return;
        setProducts(productItems);
        setImages(imageItems);
        setImageId((current) => current || imageItems[0]?.id || "");
        setLoadError("");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(
          getApiErrorMessage(err, "Could not load your seller studio."),
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const editingProduct =
    editingId === null
      ? null
      : products.find((product) => product.id === editingId) ?? null;

  function startNewForm() {
    setEditingId(null);
    setSelectedSizes(["M"]);
    setSelectedStyles(["Casual"]);
    setImageId(images[0]?.id ?? "");
    setFormError("");
    setFormVersion((version) => version + 1);
  }

  function startEdit(product: SellerProduct) {
    setEditingId(product.id);
    setSelectedSizes(product.sizes);
    setSelectedStyles(product.style_tags);
    setImageId(product.garment_image_id);
    setFormError("");
    setFormVersion((version) => version + 1);
  }

  function toggleValue(
    values: string[],
    value: string,
    setter: (next: string[]) => void,
  ) {
    setter(
      values.includes(value)
        ? values.filter((item) => item !== value)
        : [...values, value],
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const description = String(data.get("description") ?? "").trim();
    const category = String(data.get("category") ?? "");
    const pricePkr = Number(data.get("price_pkr"));
    const stock = Number(data.get("stock"));
    const outlet = String(data.get("outlet") ?? "").trim() || "Seller listing";
    const location = String(data.get("location") ?? "").trim() || "Not specified";
    const colourName = String(data.get("colour_name") ?? "").trim();
    const colourHex = String(data.get("colour_hex") ?? "#9CAF88");

    if (!name) {
      setFormError("Product name is required.");
      return;
    }
    if (!Number.isFinite(pricePkr) || pricePkr <= 0) {
      setFormError("Price must be greater than zero.");
      return;
    }
    if (!Number.isInteger(stock) || stock < 0) {
      setFormError("Stock must be a whole number of zero or more.");
      return;
    }
    if (selectedSizes.length === 0) {
      setFormError("Select at least one size.");
      return;
    }
    if (!imageId) {
      setFormError("Select an uploaded garment image.");
      return;
    }

    const payload: SellerProductPayload = {
      name,
      description,
      category,
      style_tags: selectedStyles,
      colours: colourName ? [{ name: colourName, hex: colourHex }] : [],
      sizes: selectedSizes,
      price_minor: Math.round(pricePkr * 100),
      stock,
      garment_image_id: imageId,
      outlet,
      location,
    };

    setSaving(true);
    try {
      if (editingId) {
        const saved = await updateSellerProduct(editingId, payload);
        setProducts((current) =>
          current.map((product) => (product.id === saved.id ? saved : product)),
        );
      } else {
        const saved = await createSellerProduct(payload);
        setProducts((current) => [saved, ...current]);
      }
      startNewForm();
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Could not save the product."));
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(product: SellerProduct) {
    setActionError("");
    setArchivingId(product.id);
    try {
      const archived = await archiveSellerProduct(product.id);
      setProducts((current) =>
        current.map((item) => (item.id === archived.id ? archived : item)),
      );
      if (editingId === archived.id) {
        startNewForm();
      }
    } catch (err) {
      setActionError(
        getApiErrorMessage(err, "Could not archive the product."),
      );
    } finally {
      setArchivingId(null);
    }
  }

  const formKey = `${editingId ?? "new"}-${formVersion}`;
  const formColour = editingProduct?.colours[0];

  return (
    <div className="relative">
      {/* The tailoring header reaches up behind the top bar. */}
      <div aria-hidden className="absolute inset-x-0 -top-16 h-[23rem] overflow-hidden bg-hero sm:h-[18.5rem]">
        <div className="hero-side absolute inset-x-0 bottom-0 h-40 sm:inset-y-0 sm:left-auto sm:right-0 sm:h-auto sm:w-1/2">
          <Image
            src="/img/scene-tailor.jpg"
            alt=""
            fill
            priority
            sizes="(min-width:640px) 110vw, 160vw"
            className="origin-[59%_18%] scale-[1.55] object-cover object-[60%_24%] dark:brightness-[0.62]"
          />
        </div>
        {/* Keeps the cart and account readable over the picture. */}
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-hero via-hero/75 to-transparent" />
      </div>

      <Page>
        <PageHeading label="The merchandising atelier" title="Seller Studio" intro="Publish your own clothes. Everyone sees them in the shop straight away." />

        <div className="mt-[14.5rem] grid gap-x-16 gap-y-14 sm:mt-36 lg:grid-cols-[minmax(340px,420px)_minmax(0,1fr)] lg:items-start">
          <section ref={formTop} aria-label="Garment details" className="scroll-mt-24">
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2 className="font-serif text-[26px] italic leading-tight text-ink">
                {editingProduct ? "Edit product" : "Add a garment"}
              </h2>
              {editingProduct && (
                <Button look="quiet" size="sm" onClick={startNewForm}>
                  Cancel edit
                </Button>
              )}
            </div>
            {images.length === 0 && !loading && !loadError && <NeedsPicture />}

            <form key={formKey} onSubmit={handleSubmit} className="space-y-5">
              <GarmentChoice id="seller-image" images={images} value={imageId} onChange={setImageId} />
              <Field label="Product name" htmlFor="seller-name">
                <Input
                  id="seller-name"
                  name="name"
                  required
                  maxLength={120}
                  defaultValue={editingProduct?.name ?? ""}
                  placeholder="Linen wrap dress"
                />
              </Field>
              <Field label="Description (optional)" htmlFor="seller-description">
                <Textarea
                  id="seller-description"
                  name="description"
                  rows={3}
                  maxLength={2000}
                  defaultValue={editingProduct?.description ?? ""}
                  placeholder="Fabric, fit and care"
                />
              </Field>
              <div className="grid grid-cols-2 gap-x-4 gap-y-5">
                <Field label="Category" htmlFor="seller-category">
                  <Select id="seller-category" name="category" defaultValue={editingProduct?.category ?? "Dresses"}>
                    {SELLER_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Price (PKR)" htmlFor="seller-price">
                  <Input
                    id="seller-price"
                    name="price_pkr"
                    type="number"
                    min={1}
                    step={1}
                    required
                    defaultValue={editingProduct ? String(editingProduct.price_minor / 100) : ""}
                    placeholder="6500"
                  />
                </Field>
                <Field label="Stock" htmlFor="seller-stock">
                  <Input
                    id="seller-stock"
                    name="stock"
                    type="number"
                    min={0}
                    max={9999}
                    step={1}
                    required
                    defaultValue={editingProduct ? String(editingProduct.stock) : "1"}
                  />
                </Field>
                <Field label="Outlet" htmlFor="seller-outlet">
                  <Input id="seller-outlet" name="outlet" maxLength={120} defaultValue={editingProduct?.outlet ?? "Seller listing"} />
                </Field>
              </div>
              <Field label="Location" htmlFor="seller-location">
                <Input id="seller-location" name="location" maxLength={120} defaultValue={editingProduct?.location ?? "Not specified"} />
              </Field>
              <fieldset>
                <legend className="mb-2 text-[14px] text-ink-2">Sizes</legend>
                <div className="flex flex-wrap gap-2">
                  {SELLER_SIZES.map((size) => (
                    <Chip
                      key={size}
                      aria-label={`Size ${size}`}
                      active={selectedSizes.includes(size)}
                      onClick={() => toggleValue(selectedSizes, size, setSelectedSizes)}
                    >
                      {size}
                    </Chip>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-[14px] text-ink-2">Style</legend>
                <div className="flex flex-wrap gap-2">
                  {SELLER_STYLE_TAGS.map((tag) => (
                    <Chip
                      key={tag}
                      aria-label={`Style ${tag}`}
                      active={selectedStyles.includes(tag)}
                      onClick={() => toggleValue(selectedStyles, tag, setSelectedStyles)}
                    >
                      {tag}
                    </Chip>
                  ))}
                </div>
              </fieldset>
              <div className="grid grid-cols-[1fr_auto] gap-4">
                <Field label="Main colour" htmlFor="seller-colour-name">
                  <Input
                    id="seller-colour-name"
                    name="colour_name"
                    list="seller-colours"
                    required
                    autoComplete="off"
                    maxLength={40}
                    defaultValue={formColour?.name ?? ""}
                    onChange={(event) => {
                      // A colour we know also sets the swatch, which is what the shop matches on.
                      const typed = event.target.value.trim().toLowerCase();
                      const known = Object.entries(COLOUR_HEX).find(([name]) => name.toLowerCase() === typed);
                      const swatch = document.getElementById("seller-colour-hex") as HTMLInputElement | null;
                      if (known && swatch) swatch.value = known[1];
                    }}
                    placeholder="Sage"
                  />
                </Field>
                <datalist id="seller-colours">
                  {Object.keys(COLOUR_HEX).map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
                <Field label="Swatch" htmlFor="seller-colour-hex">
                  <input
                    id="seller-colour-hex"
                    name="colour_hex"
                    type="color"
                    defaultValue={formColour?.hex ?? "#9CAF88"}
                    className="h-11 w-16 cursor-pointer rounded-xl border border-line bg-surface p-1.5"
                  />
                </Field>
              </div>
              {formError && <ErrorNote>{formError}</ErrorNote>}
              <Button type="submit" look="key" size="lg" className="w-full" busy={saving} disabled={saving || images.length === 0}>
                {saving ? "Saving…" : editingProduct ? "Save changes" : "Publish product"}
              </Button>
            </form>
          </section>

          <div>
          <Sales />
          <section aria-label="Your products">
            <SectionTitle note={!loading && !loadError && `${products.length} listed`}>Your products</SectionTitle>
            {actionError && <ErrorNote className="mb-5">{actionError}</ErrorNote>}
            {loading ? (
              <Loading>Loading your products…</Loading>
            ) : loadError ? (
              <Problem
                onRetry={() => {
                  setLoadError("");
                  setLoading(true);
                  setReloadKey((key) => key + 1);
                }}
              >
                {loadError}
              </Problem>
            ) : products.length === 0 ? (
              <Empty title="No products yet">Publish your first garment with the form. It will appear here and in the shop.</Empty>
            ) : (
              <ul className={OWN_GRID}>
                {products.map((product) => {
                  const archived = product.status === "archived";
                  return (
                    <OwnPiece
                      key={product.id}
                      testId={`seller-product-${product.id}`}
                      image={product.image_url}
                      name={product.name}
                      state={archived ? "Archived" : "Active"}
                      price={formatPkrMinor(product.price_minor)}
                      lines={[
                        `Stock: ${product.stock} · ${product.category}`,
                        `Sizes: ${product.sizes.join(", ")}`,
                        `${product.outlet} · ${product.location}`,
                      ]}
                      locked={archived}
                      editing={editingId === product.id}
                      archiving={archivingId === product.id}
                      onEdit={() => {
                        startEdit(product);
                        formTop.current?.scrollIntoView({ block: "start" });
                      }}
                      onArchive={() => {
                        void handleArchive(product);
                      }}
                    />
                  );
                })}
              </ul>
            )}
          </section>
          </div>
        </div>
      </Page>
    </div>
  );
}
