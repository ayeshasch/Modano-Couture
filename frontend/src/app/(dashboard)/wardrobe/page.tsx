// app/(dashboard)/wardrobe/page.tsx
"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Bookmark, PencilLine, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useAddGarment } from "@/components/studio/AddGarment";
import DesignSketcher from "@/components/studio/DesignSketcher";
import Button, { IconButton } from "@/components/ui/Button";
import { linkClass } from "@/components/ui/buttonStyles";
import { Field, Input, Select } from "@/components/ui/Field";
import GarmentPicture from "@/components/ui/Garment";
import { Page, PageHeading } from "@/components/ui/Page";
import SavedAvatarNote from "@/components/studio/SavedAvatarNote";
import Segmented from "@/components/ui/Segmented";
import { Empty, ErrorNote, Loading, Problem, TileSkeletons } from "@/components/ui/States";
import { tryOnLink } from "@/lib/aiApi";
import { getApiErrorMessage } from "@/config/ApiConfig";
import {
  createDesign,
  deleteDesign,
  listDesigns,
  type DesignRecord,
} from "@/lib/designApi";
import {
  addSampleClothes,
  deleteGarmentImage,
  garmentName,
  listGarmentImages,
  renameGarment,
  restoreGarmentPhoto,
  separateGarment,
  type GarmentImage,
} from "@/lib/garmentApi";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const GRID = "grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))] sm:gap-x-5";
const CATEGORIES = [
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
];

/** A wide way in to another part of the wardrobe. */
function Band({ icon, title, text, ground, onClick }: { icon: React.ReactNode; title: string; text: string; ground: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex min-h-[104px] cursor-pointer items-center gap-6 rounded-[20px] px-7 text-left text-ink transition-[background-color,filter] duration-300 ${ground}`}
    >
      {icon}
      <span className="flex-1">
        <span className="block font-serif text-[25px] italic leading-tight">{title}</span>
        <span className="mt-1 block text-[15px] text-ink-2">{text}</span>
      </span>
      <ArrowRight className="h-5 w-5 transition-transform duration-500 ease-settle group-hover:translate-x-1" strokeWidth={1.4} aria-hidden />
    </button>
  );
}

export default function WardrobePage() {
  const [view, setView] = useState<"pieces" | "designs" | "sketch">("pieces");
  const [images, setImages] = useState<GarmentImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [addingSamples, setAddingSamples] = useState(false);
  const [actionError, setActionError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteProblem, setDeleteProblem] = useState<{ id: string; text: string } | null>(null);
  const [changingId, setChangingId] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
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
      setFormOpen(false);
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

  /** Separates the clothes from their photo, or goes back to that photo. */
  async function handleSeparate(image: GarmentImage) {
    setActionError("");
    setChangingId(image.id);
    try {
      const saved = await (image.is_separated ? restoreGarmentPhoto(image.id) : separateGarment(image.id));
      setImages((current) => current.map((item) => (item.id === saved.id ? saved : item)));
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Could not change this picture."));
    } finally {
      setChangingId(null);
    }
  }

  async function handleSamples() {
    setActionError("");
    setAddingSamples(true);
    try {
      setImages(await addSampleClothes());
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Could not add the sample clothes."));
    } finally {
      setAddingSamples(false);
    }
  }

  async function handleRename(image: GarmentImage, title: string) {
    if (title === image.title) return;
    setActionError("");
    try {
      const saved = await renameGarment(image.id, title);
      setImages((current) => current.map((item) => (item.id === saved.id ? saved : item)));
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Could not save the name."));
    }
  }

  async function handleDelete(id: string) {
    setActionError("");
    setDeleteProblem(null);
    setDeletingId(id);
    try {
      await deleteGarmentImage(id);
      setImages((current) => current.filter((image) => image.id !== id));
    } catch (err) {
      // Said beside the piece: the top of the page may be out of sight.
      setDeleteProblem({ id, text: getApiErrorMessage(err, "Could not delete this piece. Try again.") });
    } finally {
      setDeletingId(null);
    }
  }

  const adder = useAddGarment({
    action: "Add to my wardrobe",
    onSaved: (piece, note) => {
      setImages((current) => [piece, ...current]);
      setActionError(note);
    },
  });
  const uploading = adder.busy;

  const samples = (
    <Button
      look="outline"
      busy={addingSamples}
      disabled={addingSamples || uploading}
      onClick={() => {
        void handleSamples();
      }}
    >
      {addingSamples ? "Adding…" : "Add sample clothes"}
    </Button>
  );
  const word = search.trim().toLowerCase();
  const found = designs.filter(
    (design) =>
      (!category || design.category === category) &&
      (!word || [design.title, design.fabric, design.fit, design.notes].join(" ").toLowerCase().includes(word)),
  );
  const designCategories = [...new Set(designs.map((design) => design.category))];
  const retry = () => {
    setLoadError("");
    setDesignsError("");
    setLoading(true);
    setDesignsLoading(true);
    setReloadKey((key) => key + 1);
  };

  return (
    <Page>
      <PageHeading
        sweep
        label="Your personal collection"
        title="Wardrobe"
        intro="Store your clothing pieces, try them on and keep your design ideas."
      />

      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <Segmented
          label="Wardrobe sections"
          options={[
            { id: "pieces", label: "All pieces" },
            { id: "designs", label: "Saved designs" },
            { id: "sketch", label: "Sketch an idea" },
          ]}
          value={view}
          onChange={setView}
        />
        {view === "pieces" && (
          <div className="flex items-center gap-5">
            {!loading && !loadError && <span className="text-[14.5px] text-ink-2">{images.length} saved</span>}
            <Button
              busy={uploading}
              disabled={uploading}
              icon={<Plus className="h-4 w-4" strokeWidth={1.8} aria-hidden />}
              onClick={adder.open}
            >
              {uploading ? "Adding…" : "Add garment"}
            </Button>
          </div>
        )}
        {view === "designs" && !designsLoading && !designsError && (
          <div className="flex items-center gap-5">
            <span className="text-[14.5px] text-ink-2">{designs.length} saved</span>
            <Button
              aria-expanded={formOpen}
              look={formOpen ? "outline" : "primary"}
              onClick={() => setFormOpen((open) => !open)}
              icon={!formOpen && <Plus className="h-4 w-4" strokeWidth={1.8} aria-hidden />}
            >
              {formOpen ? "Close" : "New design"}
            </Button>
          </div>
        )}
      </div>
      {view === "pieces" && (
        <section aria-label="Your garments" {...adder.drop} className={`rounded-2xl transition-shadow duration-300 ${adder.over ? "bg-wash shadow-[0_0_0_10px_var(--wash)]" : ""}`}>
          {adder.panel}
          {actionError && <ErrorNote className="mb-5">{actionError}</ErrorNote>}
          {images.length > 0 && <SavedAvatarNote />}
          {loading ? (
            <>
              <p role="status" className="sr-only">Loading your garment images…</p>
              <TileSkeletons count={5} className={GRID} />
            </>
          ) : loadError ? (
            <Problem onRetry={retry}>{loadError}</Problem>
          ) : images.length === 0 ? (
            <Empty
              title="No garment images yet"
              action={
                <div className="flex flex-wrap gap-3">
                  <Button look="key" onClick={adder.open} disabled={uploading}>
                    Add your first garment
                  </Button>
                  {samples}
                </div>
              }
            >
              Add a picture of a piece, even if someone is wearing it. You can then see it on yourself, or list it for sale.
            </Empty>
          ) : (
            <ul className={GRID}>
              {images.map((image, index) => (
                <li key={image.id} className="reveal">
                  <GarmentPicture src={image.url} alt={`Garment image ${image.id}`} cover />
                  <input
                    key={image.title}
                    aria-label={`Name of ${garmentName(images, index)}`}
                    defaultValue={image.title}
                    placeholder={garmentName(images, index)}
                    maxLength={80}
                    title="Name this piece"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur();
                    }}
                    onBlur={(e) => {
                      void handleRename(image, e.target.value.trim());
                    }}
                    className="-mx-2 mt-2 w-[calc(100%+1rem)] truncate rounded-lg bg-transparent px-2 py-1 text-[15.5px] text-ink outline-none transition-colors placeholder:text-ink-3 hover:bg-wash focus:bg-wash"
                  />
                  <p className="mt-0.5 text-[14px] text-ink-2" title={`${image.width} × ${image.height}, ${formatSize(image.size_bytes)}`}>
                    Added {new Date(image.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · {image.is_separated ? "Separated by AI" : image.is_sample ? "Sample" : "Private"}
                  </p>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="flex gap-4">
                      <Link href={tryOnLink("wardrobe", image.id)} className={`inline-flex min-h-10 items-center text-[14.5px] ${linkClass}`}>
                        Try on
                      </Link>
                      <Link href={`/thrift?sell=${encodeURIComponent(image.id)}`} className={`inline-flex min-h-10 items-center text-[14.5px] ${linkClass}`}>
                        Sell
                      </Link>
                      {(adder.live || image.is_separated) && (
                        <button
                          type="button"
                          disabled={changingId !== null}
                          onClick={() => {
                            void handleSeparate(image);
                          }}
                          className={`min-h-10 cursor-pointer text-[14.5px] disabled:cursor-wait disabled:opacity-60 ${linkClass}`}
                        >
                          {changingId === image.id ? "Working…" : image.is_separated ? "Use my photo" : "Clothes only"}
                        </button>
                      )}
                    </span>
                    <IconButton
                      label={`Delete garment image ${image.id}`}
                      title="Delete"
                      look="remove"
                      className="-mr-2"
                      busy={deletingId === image.id}
                      disabled={deletingId === image.id}
                      onClick={() => {
                        void handleDelete(image.id);
                      }}
                    >
                      <Trash2 className="h-[17px] w-[17px]" strokeWidth={1.5} />
                    </IconButton>
                  </div>
                  {deleteProblem?.id === image.id && (
                    <p role="alert" className="mt-1 text-[14px] leading-snug text-danger">
                      {deleteProblem.text}{" "}
                      {/for sale/.test(deleteProblem.text) && (
                        <Link href="/thrift?sell=manage" className={linkClass}>
                          Sell & manage
                        </Link>
                      )}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
          {images.length > 0 && !images.some((image) => image.is_sample) && <div className="mt-8">{samples}</div>}
          <p className="mt-8 max-w-[90ch] text-[14px] leading-relaxed text-ink-2">
            Name your pieces, such as “Navy kurta”, so the stylist can use them. JPEG, PNG or WebP up to 5 MB. You can also drop a picture here. Images are checked, stripped of location metadata and
            kept private to your account until you attach them to a listing.
          </p>

          <div className="mt-9 grid gap-4 border-t border-line pt-9 md:grid-cols-2">
            <Band
              icon={<PencilLine className="h-7 w-7" strokeWidth={1.2} aria-hidden />}
              title="Sketch an idea"
              text="Describe a garment and see it drawn."
              ground="bg-wash hover:bg-sage/30"
              onClick={() => setView("sketch")}
            />
            <Band
              icon={<Bookmark className="h-7 w-7" strokeWidth={1.2} aria-hidden />}
              title="Saved designs"
              text="View and manage your own designs."
              ground="bg-blush hover:brightness-[0.97] dark:hover:brightness-110"
              onClick={() => setView("designs")}
            />
          </div>
        </section>
      )}

      {/* Kept in the page so a sketch is still there after looking at another section. */}
      <div className={view === "sketch" ? "page-in" : "hidden"}>
        <DesignSketcher onSaved={(saved) => setDesigns((current) => [saved, ...current])} />
      </div>

      {view === "designs" && (
        <section aria-label="Your designs" className="page-in">
          {formOpen && (
            <form
              onSubmit={(e) => {
                void handleSaveDesign(e);
              }}
              className="reveal mb-10 grid grid-cols-1 gap-x-6 gap-y-4 border-y border-line py-7 sm:grid-cols-2 xl:grid-cols-3"
            >
              <Field label="Design title">
                <Input value={designTitle} onChange={(e) => setDesignTitle(e.target.value)} placeholder="Olive linen kurta" />
              </Field>
              <Field label="Category">
                <Select value={designCategory} onChange={(e) => setDesignCategory(e.target.value)}>
                  {CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Fabric">
                <Input value={designFabric} onChange={(e) => setDesignFabric(e.target.value)} placeholder="Linen, raw silk" />
              </Field>
              <Field label="Fit">
                <Input value={designFit} onChange={(e) => setDesignFit(e.target.value)} placeholder="Relaxed, tailored" />
              </Field>
              <Field label="Colours (codes, separated by commas)">
                <Input value={designColours} onChange={(e) => setDesignColours(e.target.value)} placeholder="#6B705C, #FFE8D6" />
              </Field>
              <Field label="Wardrobe picture (optional)">
                <Select value={designImageId} onChange={(e) => setDesignImageId(e.target.value)}>
                  <option value="">None</option>
                  {images.map((img, index) => (
                    <option key={img.id} value={img.id}>
                      {garmentName(images, index)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Notes" className="sm:col-span-2 xl:col-span-3">
                <Input
                  value={designNotes}
                  onChange={(e) => setDesignNotes(e.target.value)}
                  placeholder="Collar, sleeve or tailoring notes"
                />
              </Field>
              <div className="flex flex-wrap items-center gap-4 sm:col-span-2 xl:col-span-3">
                <Button type="submit" look="key" busy={savingDesign} disabled={savingDesign}>
                  {savingDesign ? "Saving…" : "Save design"}
                </Button>
              </div>
            </form>
          )}
          {designActionError && <ErrorNote className="mb-6">{designActionError}</ErrorNote>}

          {designsLoading ? (
            <Loading>Loading saved designs…</Loading>
          ) : designsError ? (
            <Problem onRetry={retry}>{designsError}</Problem>
          ) : designs.length === 0 ? (
            <Empty
              title="No saved designs yet"
              action={
                <Button look="key" onClick={() => setView("sketch")}>
                  Sketch an idea
                </Button>
              }
            >
              Sketch something, or write down a design yourself, and it will be kept here.
            </Empty>
          ) : (
            <>
              {designs.length > 3 && (
                <div className="mb-7 flex flex-wrap gap-3">
                  <Input
                    type="search"
                    aria-label="Search your designs"
                    placeholder="Search your designs"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="sm:max-w-[320px]"
                  />
                  <Select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)} className="w-52">
                    <option value="">All categories</option>
                    {designCategories.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
              {found.length === 0 && <p className="py-6 text-[15px] text-ink-2">No design matches that search.</p>}
              <ul className="grid gap-x-14 border-t border-line lg:grid-cols-2">
                {found.map((design) => (
                  <li key={design.id} className="reveal flex gap-5 border-b border-line py-6">
                    {design.image_url && (
                      <GarmentPicture src={design.image_url} alt={design.title} cover className="w-24 shrink-0 self-start !rounded-xl" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-[17px] text-ink">{design.title}</p>
                      <p className="mt-0.5 text-[14.5px] text-ink-2">
                        {[design.category, design.fabric, design.fit].filter(Boolean).join(" · ")}
                      </p>
                      {design.colours.length > 0 && (
                        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
                          {design.colours.map((hex) => (
                            <li key={hex} className="flex items-center gap-2 text-[13.5px] tabular-nums text-ink-2">
                              <span className="h-5 w-5 rounded-md ring-1 ring-inset ring-black/10" style={{ backgroundColor: hex }} />
                              {hex}
                            </li>
                          ))}
                        </ul>
                      )}
                      {design.notes && <p className="mt-3 max-w-[60ch] text-[14.5px] leading-relaxed text-ink-2">{design.notes}</p>}
                    </div>
                    <IconButton
                      label={`Delete ${design.title}`}
                      look="remove"
                      busy={deletingDesignId === design.id}
                      disabled={deletingDesignId === design.id}
                      onClick={() => {
                        void handleDeleteDesign(design.id);
                      }}
                    >
                      <Trash2 className="h-[17px] w-[17px]" strokeWidth={1.5} />
                    </IconButton>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
    </Page>
  );
}
