"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Archive, Loader2, Pencil, Store, Trash } from "lucide-react";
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

const inputClass =
  "w-full rounded-lg border border-[#E7E3DC] bg-[#FDFCFA] px-3 py-2 text-[12px] text-[#1a2417] outline-none transition-colors placeholder:text-[#B9B3AB] focus:border-[#9CAF88]";
const labelClass = "mb-1 block text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#6A6A66]";

function ToggleChip({
  label,
  active,
  onToggle,
  ariaLabel,
}: {
  label: string;
  active: boolean;
  onToggle: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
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

export default function SellerStudioPage() {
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
    <main className="min-h-screen flex-1 rounded-md bg-[#9CAF8820] px-4 py-5 pb-16 sm:px-8 sm:py-7">
      <div className="mx-auto max-w-6xl">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#9CAF88]/20">
            <Store className="h-4 w-4 text-[#5C7A4E]" />
          </div>
          <div>
            <h1 className="text-[18px] font-bold tracking-[-0.01em] text-[#000000]">
              Seller Studio
            </h1>
            <p className="text-[11.5px] text-[#9B9690]">
              Publish and manage your own clothing listings using uploaded
              garment images.
            </p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[370px_1fr] lg:items-start">
          <section className="rounded-2xl border border-[#E7E3DC] bg-white p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-[14px] font-bold text-[#000000]">
                {editingProduct ? "Edit product" : "Add a garment"}
              </h2>
              {editingProduct && (
                <button
                  type="button"
                  onClick={startNewForm}
                  className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#6A6A66] hover:text-[#3D5233]"
                >
                  Cancel edit
                </button>
              )}
            </div>

            {images.length === 0 && !loading ? (
              <div className="mb-3 rounded-xl border border-dashed border-[#E7E3DC] bg-[#FDFCFA] px-3 py-3 text-[11.5px] leading-relaxed text-[#6A6A66]">
                Upload at least one garment image before publishing a product.{" "}
                <Link
                  href="/wardrobe"
                  className="font-bold text-[#3D5233] underline underline-offset-2"
                >
                  Go to Wardrobe
                </Link>
              </div>
            ) : null}

            <form key={formKey} onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label htmlFor="seller-name" className={labelClass}>
                  Product name
                </label>
                <input
                  id="seller-name"
                  name="name"
                  required
                  maxLength={120}
                  defaultValue={editingProduct?.name ?? ""}
                  placeholder="Linen wrap dress"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="seller-description" className={labelClass}>
                  Description (optional)
                </label>
                <textarea
                  id="seller-description"
                  name="description"
                  rows={2}
                  maxLength={2000}
                  defaultValue={editingProduct?.description ?? ""}
                  placeholder="Fabric, fit and care notes"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="seller-category" className={labelClass}>
                    Category
                  </label>
                  <select
                    id="seller-category"
                    name="category"
                    defaultValue={editingProduct?.category ?? "Dresses"}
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
                  <label htmlFor="seller-price" className={labelClass}>
                    Price (PKR)
                  </label>
                  <input
                    id="seller-price"
                    name="price_pkr"
                    type="number"
                    min={1}
                    step={1}
                    required
                    defaultValue={
                      editingProduct ? String(editingProduct.price_minor / 100) : ""
                    }
                    placeholder="6500"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="seller-stock" className={labelClass}>
                    Stock
                  </label>
                  <input
                    id="seller-stock"
                    name="stock"
                    type="number"
                    min={0}
                    max={9999}
                    step={1}
                    required
                    defaultValue={editingProduct ? String(editingProduct.stock) : "1"}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="seller-outlet" className={labelClass}>
                    Outlet
                  </label>
                  <input
                    id="seller-outlet"
                    name="outlet"
                    maxLength={120}
                    defaultValue={editingProduct?.outlet ?? "Seller listing"}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="seller-location" className={labelClass}>
                  Location
                </label>
                <input
                  id="seller-location"
                  name="location"
                  maxLength={120}
                  defaultValue={editingProduct?.location ?? "Not specified"}
                  className={inputClass}
                />
              </div>

              <fieldset>
                <legend className={labelClass}>Sizes</legend>
                <div className="flex flex-wrap gap-1.5">
                  {SELLER_SIZES.map((size) => (
                    <ToggleChip
                      key={size}
                      label={size}
                      ariaLabel={`Size ${size}`}
                      active={selectedSizes.includes(size)}
                      onToggle={() =>
                        toggleValue(selectedSizes, size, setSelectedSizes)
                      }
                    />
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className={labelClass}>Style tags</legend>
                <div className="flex flex-wrap gap-1.5">
                  {SELLER_STYLE_TAGS.map((tag) => (
                    <ToggleChip
                      key={tag}
                      label={tag}
                      ariaLabel={`Style ${tag}`}
                      active={selectedStyles.includes(tag)}
                      onToggle={() =>
                        toggleValue(selectedStyles, tag, setSelectedStyles)
                      }
                    />
                  ))}
                </div>
              </fieldset>

              <div className="grid grid-cols-[1fr_auto] gap-3">
                <div>
                  <label htmlFor="seller-colour-name" className={labelClass}>
                    Colour name (optional)
                  </label>
                  <input
                    id="seller-colour-name"
                    name="colour_name"
                    maxLength={40}
                    defaultValue={formColour?.name ?? ""}
                    placeholder="Sage"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="seller-colour-hex" className={labelClass}>
                    Swatch
                  </label>
                  <input
                    id="seller-colour-hex"
                    name="colour_hex"
                    type="color"
                    defaultValue={formColour?.hex ?? "#9CAF88"}
                    className="h-[36px] w-[46px] cursor-pointer rounded-lg border border-[#E7E3DC] bg-[#FDFCFA] p-1"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="seller-image" className={labelClass}>
                  Garment image
                </label>
                <select
                  id="seller-image"
                  name="garment_image_id"
                  value={imageId}
                  onChange={(event) => setImageId(event.target.value)}
                  disabled={images.length === 0}
                  className={inputClass}
                >
                  <option value="">Select a garment image</option>
                  {images.map((image) => (
                    <option key={image.id} value={image.id}>
                      Garment {image.id.slice(0, 8)} ({image.width} × {image.height})
                    </option>
                  ))}
                </select>
                {images.length > 0 && (
                  <p className="mt-1 text-[10.5px] text-[#9B9690]">
                    Images come from your{" "}
                    <Link
                      href="/wardrobe"
                      className="font-semibold text-[#3D5233] underline underline-offset-2"
                    >
                      Wardrobe
                    </Link>{" "}
                    library.
                  </p>
                )}
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 px-3 py-2 text-[11px] text-red-600"
                >
                  {formError}
                </p>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={saving || images.length === 0}
                  className="flex-1 rounded-lg bg-[#3D5233] px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#32452a] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving…"
                    : editingProduct
                      ? "Save changes"
                      : "Publish product"}
                </button>
              </div>
            </form>
          </section>

          <section className="rounded-2xl border border-[#E7E3DC] bg-white p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-[14px] font-bold text-[#000000]">
                Your products
              </h2>
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9B9690]">
                {products.length} listed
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

            {loading ? (
              <div className="flex items-center gap-2.5 py-6 text-[12.5px] text-[#9B9690]">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#E7E3DC] border-t-[#9CAF88]" />
                Loading your products…
              </div>
            ) : loadError ? (
              <div
                role="alert"
                className="rounded-xl bg-red-50 px-4 py-3 text-[11.5px] text-red-600"
              >
                <p>{loadError}</p>
                <button
                  type="button"
                  onClick={() => {
                    setLoadError("");
                    setLoading(true);
                    setReloadKey((key) => key + 1);
                  }}
                  className="mt-2 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-red-600 hover:bg-red-50"
                >
                  Retry
                </button>
              </div>
            ) : products.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-[#E7E3DC] px-4 py-8 text-center">
                <Trash className="h-6 w-6 text-[#B9B3AB]" />
                <p className="text-[12.5px] font-semibold text-[#6A6A66]">
                  No products yet
                </p>
                <p className="max-w-xs text-[11px] leading-relaxed text-[#9B9690]">
                  Publish your first garment with the form to see it here and in
                  the public catalog.
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {products.map((product) => {
                  const archived = product.status === "archived";
                  return (
                    <li
                      key={product.id}
                      data-testid={`seller-product-${product.id}`}
                      className="flex flex-col gap-3 rounded-xl border border-[#E7E3DC] bg-[#FDFCFA] p-3 sm:flex-row"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={product.image_url}
                        alt={`Garment image for ${product.name}`}
                        className="h-28 w-full shrink-0 rounded-lg object-cover sm:w-28"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-[13px] font-bold text-[#1a2417]">
                            {product.name}
                          </h3>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.1em] ${
                              archived
                                ? "bg-[#EFEAE2] text-[#9B9690]"
                                : "bg-[#9CAF88]/20 text-[#3D5233]"
                            }`}
                          >
                            {archived ? "Archived" : "Active"}
                          </span>
                        </div>
                        <p className="mt-1 text-[11.5px] text-[#6A6A66]">
                          {formatPkrMinor(product.price_minor)} · Stock:{" "}
                          {product.stock} · {product.category} · Sizes:{" "}
                          {product.sizes.join(", ")}
                        </p>
                        <p className="mt-0.5 text-[10.5px] text-[#9B9690]">
                          {product.outlet} · {product.location}
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={archived}
                            onClick={() => startEdit(product)}
                            className="flex items-center gap-1 rounded-lg border border-[#E7E3DC] bg-white px-2.5 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#3D5233] transition-colors hover:border-[#9CAF88] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={archived || archivingId === product.id}
                            onClick={() => {
                              void handleArchive(product);
                            }}
                            className="flex items-center gap-1 rounded-lg border border-[#E7E3DC] bg-white px-2.5 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#6A6A66] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {archivingId === product.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Archive className="h-3 w-3" />
                            )}
                            {archivingId === product.id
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
          </section>
        </div>
      </div>
    </main>
  );
}
