// app/(dashboard)/wardrobe/page.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import {
  ImageIcon,
  Loader2,
  Palette,
  Plus,
  Shirt,
  Trash2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import DesignSketcher from "@/components/studio/DesignSketcher";
import { tryOnLink } from "@/lib/aiApi";
import { getApiErrorMessage } from "@/config/ApiConfig";
import {
  createDesign,
  deleteDesign,
  listDesigns,
  type DesignRecord,
} from "@/lib/designApi";
import {
  deleteGarmentImage,
  listGarmentImages,
  uploadGarmentImage,
  validateGarmentImageFile,
  type GarmentImage,
} from "@/lib/garmentApi";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function WardrobePage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<GarmentImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  // Saved Designs (T7.3)
  const [designs, setDesigns] = useState<DesignRecord[]>([]);
  const [designsLoading, setDesignsLoading] = useState(true);
  const [designsError, setDesignsError] = useState("");
  const [designTitle, setDesignTitle] = useState("");
  const [designCategory, setDesignCategory] = useState("Tops");
  const [designFabric, setDesignFabric] = useState("");
  const [designFit, setDesignFit] = useState("");
  const [designColours, setDesignColours] = useState("#6B705C, #FFE8D6");
  const [designNotes, setDesignNotes] = useState("");
  const [designImageId, setDesignImageId] = useState("");
  const [savingDesign, setSavingDesign] = useState(false);
  const [designActionError, setDesignActionError] = useState("");
  const [deletingDesignId, setDeletingDesignId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    listDesigns()
      .then((items) => {
        if (!cancelled) setDesigns(items);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setDesignsError(
            getApiErrorMessage(err, "Could not load your saved designs."),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setDesignsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  async function handleSaveDesign(e: React.FormEvent) {
    e.preventDefault();
    setDesignActionError("");
    const title = designTitle.trim();
    if (title.length < 3) {
      setDesignActionError("Design title must be at least 3 characters.");
      return;
    }
    const colours = designColours
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
    setSavingDesign(true);
    try {
      const saved = await createDesign({
        title,
        category: designCategory,
        colours,
        fabric: designFabric.trim(),
        fit: designFit.trim(),
        notes: designNotes.trim(),
        garment_image_id: designImageId || null,
      });
      setDesigns((current) => [saved, ...current]);
      setDesignTitle("");
      setDesignFabric("");
      setDesignFit("");
      setDesignNotes("");
      setDesignImageId("");
    } catch (err) {
      setDesignActionError(
        getApiErrorMessage(err, "Could not save design."),
      );
    } finally {
      setSavingDesign(false);
    }
  }

  async function handleDeleteDesign(id: string) {
    setDesignActionError("");
    setDeletingDesignId(id);
    try {
      await deleteDesign(id);
      setDesigns((current) => current.filter((d) => d.id !== id));
    } catch (err) {
      setDesignActionError(
        getApiErrorMessage(err, "Could not delete design."),
      );
    } finally {
      setDeletingDesignId(null);
    }
  }

  useEffect(() => {
    let cancelled = false;
    listGarmentImages()
      .then((items) => {
        if (cancelled) return;
        setImages(items);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(
          getApiErrorMessage(err, "Could not load your garment images."),
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  async function handleUpload(file: File) {
    setActionError("");
    const problem = validateGarmentImageFile(file);
    if (problem) {
      setActionError(problem);
      return;
    }
    setUploading(true);
    try {
      const saved = await uploadGarmentImage(file);
      setImages((current) => [saved, ...current]);
    } catch (err) {
      setActionError(
        getApiErrorMessage(err, "Could not upload the garment image."),
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    setActionError("");
    setDeletingId(id);
    try {
      await deleteGarmentImage(id);
      setImages((current) => current.filter((image) => image.id !== id));
    } catch (err) {
      setActionError(
        getApiErrorMessage(err, "Could not delete the garment image."),
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="mx-auto max-w-6xl min-h-screen px-4 py-5 pb-16 sm:px-8 sm:py-7">
      <div className="mx-auto max-w-5xl">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#9CAF88]/20">
            <Shirt className="h-4 w-4 text-[#5C7A4E]" />
          </div>
          <div>
            <h1 className="text-[18px] font-bold tracking-[-0.01em] text-[#000000]">
              Wardrobe
            </h1>
            <p className="text-[11.5px] text-[#9B9690]">
              Upload garment photos for listings, styling and your wardrobe.
            </p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[320px_1fr] lg:items-start">
          <section className="rounded-2xl border border-[#E7E3DC] bg-white p-5">
            <h2 className="text-[14px] font-bold text-[#000000]">
              Add garment image
            </h2>
            <p className="mb-3 mt-1 text-[11.5px] leading-relaxed text-[#9B9690]">
              JPEG or PNG up to 5 MB. Images are checked, stripped of location
              metadata and kept private to your account until attached to a listing.
            </p>

            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) {
                  void handleUpload(file);
                }
              }}
              className={
                "flex w-full flex-col items-center gap-2 rounded-xl border-[1.5px] border-dashed px-4 py-6 transition-colors disabled:cursor-wait " +
                (dragging
                  ? "border-[#9CAF88] bg-[#9CAF88]/10"
                  : "border-[#E7E3DC] hover:border-[#9CAF88] hover:bg-[#9CAF88]/5")
              }
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F7F5F1]">
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#9CAF88]" />
                ) : (
                  <Upload className="h-4 w-4 text-[#9CAF88]" />
                )}
              </div>
              <span className="text-[12.5px] font-bold text-[#000000]">
                {uploading ? "Uploading garment image…" : "Upload garment image"}
              </span>
              <span className="text-[10.5px] text-[#9B9690]">
                {uploading
                  ? "Verifying image and removing metadata…"
                  : "Click to choose a file or drop it here"}
              </span>
            </button>

            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png"
              aria-label="Upload garment image"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void handleUpload(file);
                }
                e.target.value = "";
              }}
            />

            {actionError && (
              <p
                role="alert"
                className="mt-2.5 rounded-lg bg-red-50 px-3 py-2 text-[11px] text-red-600"
              >
                {actionError}
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-[#E7E3DC] bg-white p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-[14px] font-bold text-[#000000]">
                Your garment images
              </h2>
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9B9690]">
                {images.length} saved
              </span>
            </div>

            {loading ? (
              <div className="flex items-center gap-2.5 py-6 text-[12.5px] text-[#9B9690]">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#E7E3DC] border-t-[#9CAF88]" />
                Loading your garment images…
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
            ) : images.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-[#E7E3DC] px-4 py-8 text-center">
                <ImageIcon className="h-6 w-6 text-[#B9B3AB]" />
                <p className="text-[12.5px] font-semibold text-[#6A6A66]">
                  No garment images yet
                </p>
                <p className="max-w-xs text-[11px] leading-relaxed text-[#9B9690]">
                  Upload a JPEG or PNG photo to start your wardrobe image library.
                </p>
              </div>
            ) : (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {images.map((image) => (
                  <li
                    key={image.id}
                    className="overflow-hidden rounded-xl border border-[#E7E3DC] bg-[#FDFCFA]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={image.url}
                      alt={`Garment image ${image.id}`}
                      className="h-40 w-full object-cover"
                    />
                    <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C7A4E]">
                          Private
                          <span className="text-[#C7C1B8]">·</span>
                          <span className="font-medium normal-case tracking-normal text-[#9B9690]">
                            {image.width} × {image.height} ·{" "}
                            {formatSize(image.size_bytes)}
                          </span>
                        </p>
                      </div>
                      <Link
                        href={tryOnLink("wardrobe", image.id)}
                        className="ml-auto shrink-0 rounded-lg bg-[#3D4A35] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#2f3a29]"
                      >
                        Try on
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          void handleDelete(image.id);
                        }}
                        disabled={deletingId === image.id}
                        aria-label={`Delete garment image ${image.id}`}
                        className="flex shrink-0 items-center gap-1 rounded-lg border border-[#E7E3DC] bg-white px-2.5 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#6A6A66] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
                      >
                        {deletingId === image.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Trash2 className="h-3 w-3" />
                        )}
                        {deletingId === image.id ? "Deleting…" : "Delete"}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="lg:col-span-2">
            <DesignSketcher onSaved={(saved) => setDesigns((current) => [saved, ...current])} />
          </div>

          {/* Saved Designs (T7.3) */}
          <section className="lg:col-span-2 rounded-2xl border border-[#E7E3DC] bg-white p-6 shadow-xs">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FAF8F4] text-[#8E6A4E] ring-1 ring-[#E7E3DC]">
                  <Palette className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-[14px] font-semibold text-[#1E1E1E]">
                    Saved Designs
                  </h2>
                  <p className="text-[11.5px] text-[#9B9690]">
                    Save custom outfit specs and optionally link a wardrobe garment image.
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-[#9B9690]">
                {designs.length} saved
              </span>
            </div>

            <form
              onSubmit={(e) => {
                void handleSaveDesign(e);
              }}
              className="mb-6 grid grid-cols-1 gap-3 rounded-xl border border-[#E7E3DC] bg-[#FDFCFA] p-4 sm:grid-cols-2"
            >
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6A6A66]">
                  Design Title
                </label>
                <input
                  type="text"
                  value={designTitle}
                  onChange={(e) => setDesignTitle(e.target.value)}
                  placeholder="e.g. Olive Linen Kurta"
                  className="w-full rounded-lg border border-[#E7E3DC] bg-white px-3 py-2 text-[13px] text-[#1E1E1E] outline-none focus:border-[#8E6A4E]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6A6A66]">
                  Category
                </label>
                <select
                  value={designCategory}
                  onChange={(e) => setDesignCategory(e.target.value)}
                  className="w-full rounded-lg border border-[#E7E3DC] bg-white px-3 py-2 text-[13px] text-[#1E1E1E] outline-none focus:border-[#8E6A4E]"
                >
                  {[
                    "Tops",
                    "Bottoms",
                    "Dresses",
                    "Outerwear",
                    "Formal",
                    "Menswear",
                    "Suiting",
                    "Kurta & Shalwar",
                    "Knitwear",
                    "Co-ords",
                    "Accessories",
                  ].map(
                    (cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ),
                  )}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6A6A66]">
                  Fabric
                </label>
                <input
                  type="text"
                  value={designFabric}
                  onChange={(e) => setDesignFabric(e.target.value)}
                  placeholder="e.g. Linen, Raw Silk"
                  className="w-full rounded-lg border border-[#E7E3DC] bg-white px-3 py-2 text-[13px] text-[#1E1E1E] outline-none focus:border-[#8E6A4E]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6A6A66]">
                  Fit
                </label>
                <input
                  type="text"
                  value={designFit}
                  onChange={(e) => setDesignFit(e.target.value)}
                  placeholder="e.g. Relaxed, Tailored"
                  className="w-full rounded-lg border border-[#E7E3DC] bg-white px-3 py-2 text-[13px] text-[#1E1E1E] outline-none focus:border-[#8E6A4E]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6A6A66]">
                  Colours (comma-separated hex)
                </label>
                <input
                  type="text"
                  value={designColours}
                  onChange={(e) => setDesignColours(e.target.value)}
                  placeholder="#6B705C, #FFE8D6"
                  className="w-full rounded-lg border border-[#E7E3DC] bg-white px-3 py-2 text-[13px] text-[#1E1E1E] outline-none focus:border-[#8E6A4E]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6A6A66]">
                  Linked Garment Image (optional)
                </label>
                <select
                  value={designImageId}
                  onChange={(e) => setDesignImageId(e.target.value)}
                  className="w-full rounded-lg border border-[#E7E3DC] bg-white px-3 py-2 text-[13px] text-[#1E1E1E] outline-none focus:border-[#8E6A4E]"
                >
                  <option value="">None</option>
                  {images.map((img, index) => (
                    <option key={img.id} value={img.id}>
                      Wardrobe picture {index + 1} ({img.width}×{img.height})
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6A6A66]">
                  Notes
                </label>
                <input
                  type="text"
                  value={designNotes}
                  onChange={(e) => setDesignNotes(e.target.value)}
                  placeholder="Collar, sleeve, or tailoring notes..."
                  className="w-full rounded-lg border border-[#E7E3DC] bg-white px-3 py-2 text-[13px] text-[#1E1E1E] outline-none focus:border-[#8E6A4E]"
                />
              </div>
              {designActionError && (
                <p className="sm:col-span-2 text-[12px] text-red-600">
                  {designActionError}
                </p>
              )}
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={savingDesign}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E1E1E] px-4 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#333] disabled:opacity-60"
                >
                  {savingDesign ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  {savingDesign ? "Saving…" : "Save Design"}
                </button>
              </div>
            </form>

            {designsLoading ? (
              <p className="text-[12.5px] text-[#9B9690]">Loading saved designs…</p>
            ) : designsError ? (
              <p className="text-[12.5px] text-red-600">{designsError}</p>
            ) : designs.length === 0 ? (
              <p className="text-[12.5px] text-[#9B9690]">
                No saved designs yet. Create your first outfit spec above.
              </p>
            ) : (
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {designs.map((design) => (
                  <li
                    key={design.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[#E7E3DC] bg-[#FDFCFA] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-semibold text-[#1E1E1E]">
                          {design.title}
                        </p>
                        <p className="text-[11.5px] text-[#6A6A66]">
                          {design.category}
                          {design.fabric ? ` · ${design.fabric}` : ""}
                          {design.fit ? ` · ${design.fit}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          void handleDeleteDesign(design.id);
                        }}
                        disabled={deletingDesignId === design.id}
                        className="flex shrink-0 items-center gap-1 rounded-lg border border-[#E7E3DC] bg-white px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#6A6A66] hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
                      >
                        {deletingDesignId === design.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Trash2 className="h-3 w-3" />
                        )}
                        Delete
                      </button>
                    </div>
                    {design.colours.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {design.colours.map((hex) => (
                          <span
                            key={hex}
                            className="inline-flex items-center gap-1 rounded-full border border-[#E7E3DC] bg-white px-2 py-0.5 text-[10.5px] text-[#6A6A66]"
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full border border-black/10"
                              style={{ backgroundColor: hex }}
                            />
                            {hex}
                          </span>
                        ))}
                      </div>
                    )}
                    {design.notes && (
                      <p className="text-[12px] text-[#6A6A66]">{design.notes}</p>
                    )}
                    {design.image_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={design.image_url}
                        alt={design.title}
                        className="h-32 w-full rounded-lg object-cover"
                      />
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
