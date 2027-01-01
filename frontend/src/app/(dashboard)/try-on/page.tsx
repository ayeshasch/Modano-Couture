"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Expand, ImagePlus, Loader2, RefreshCw, Trash2, WandSparkles } from "lucide-react";
import { useAddGarment } from "@/components/studio/AddGarment";
import AdultCheck from "@/components/studio/AdultCheck";
import PhotoConsentNotice from "@/components/studio/PhotoConsentNotice";
import Button, { IconButton } from "@/components/ui/Button";
import { buttonClass, linkClass } from "@/components/ui/buttonStyles";
import GarmentPicture, { pictureLabel } from "@/components/ui/Garment";
import { Page, PageHeading, SectionTitle } from "@/components/ui/Page";
import Segmented from "@/components/ui/Segmented";
import { ErrorNote, Loading, Problem } from "@/components/ui/States";
import { useFilePicker } from "@/components/ui/Upload";
import { getApiErrorMessage } from "@/config/ApiConfig";
import {
  createTryOn,
  deleteAiImage,
  getAiStatus,
  listAiImages,
  savedAvatar,
  type AiImage,
  type GarmentSource,
} from "@/lib/aiApi";
import { formatPkrMinor, listCatalog } from "@/lib/catalogApi";
import { garmentName, listGarmentImages } from "@/lib/garmentApi";
import { listPhotos, uploadPhoto, validatePhotoFile, type PhotoResponse } from "@/lib/photoApi";
import { fetchProfile, type ProfileResponse } from "@/lib/profileApi";
import { listThriftCatalog } from "@/lib/thriftApi";

interface Garment {
  source: GarmentSource;
  id: string;
  title: string;
  image: string;
  price?: number;
  merch?: boolean;
}

type Tab = "merch" | "shop" | "thrift" | "wardrobe";
const TABS: { id: Tab; label: string }[] = [
  { id: "merch", label: "Modano prints" },
  { id: "shop", label: "Shop" },
  { id: "thrift", label: "Thrift" },
  { id: "wardrobe", label: "My wardrobe" },
];
const TAB_FILTER: Record<Tab, (g: Garment) => boolean> = {
  merch: (g) => Boolean(g.merch),
  shop: (g) => g.source === "product" && !g.merch,
  thrift: (g) => g.source === "thrift",
  wardrobe: (g) => g.source === "wardrobe",
};

type Person = { type: "photo" | "avatar"; id: string; url: string };

const HEADING = (
  <PageHeading label="The digital fitting room" title="Virtual Try-On" intro="See a piece on you before you buy it." />
);

/** Pieces shown before "See all". */
const SHOWN = 8;
const CHOSEN = "ring-2 ring-moss ring-offset-[3px] ring-offset-canvas";

function Tick() {
  return (
    <span className="reveal absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#5C6B52] text-white">
      <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
    </span>
  );
}

function Step({ number, title, text }: { number: number; title: string; text: string }) {
  return (
    <div className="mb-5 flex items-start gap-4">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-key text-[14px] text-on-key" aria-hidden>
        {number}
      </span>
      <div>
        <h2 className="text-[18px] font-medium leading-snug text-ink">{title}</h2>
        <p className="mt-0.5 text-[14.5px] text-ink-2">{text}</p>
      </div>
    </div>
  );
}

function Studio() {
  const params = useSearchParams();
  const wantedSource = params.get("source");
  const wantedId = params.get("id");

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [live, setLive] = useState(false);
  const [photos, setPhotos] = useState<PhotoResponse[]>([]);
  const [avatars, setAvatars] = useState<AiImage[]>([]);
  const [history, setHistory] = useState<AiImage[]>([]);
  const [garments, setGarments] = useState<Garment[]>([]);

  const [person, setPerson] = useState<Person | null>(null);
  const [garment, setGarment] = useState<Garment | null>(null);
  const [tab, setTab] = useState<Tab>("merch");
  const [showAll, setShowAll] = useState(false);
  const [adult, setAdult] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<AiImage | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchProfile(),
      getAiStatus(),
      listPhotos(),
      listAiImages(),
      listCatalog(),
      listThriftCatalog({}),
      listGarmentImages(),
    ])
      .then(([prof, status, myPhotos, images, catalog, thrift, wardrobe]) => {
        if (cancelled) return;
        const all: Garment[] = [
          ...catalog.items.map((p) => ({
            source: "product" as const,
            id: p.id,
            title: p.name,
            image: p.image_url,
            price: p.price_minor,
            merch: p.is_exclusive,
          })),
          ...thrift.items.map((t) => ({
            source: "thrift" as const,
            id: t.id,
            title: t.title,
            image: t.image_url,
            price: t.price_minor,
          })),
          ...wardrobe.map((g, index) => ({
            source: "wardrobe" as const,
            id: g.id,
            title: garmentName(wardrobe, index),
            image: g.url,
          })),
        ];
        const usable = images.filter((i) => i.kind === "avatar" && !(status.tryon_live && i.is_sample));
        const mine = savedAvatar(images, status.tryon_live);
        setProfile(prof);
        setLive(status.tryon_live);
        setPhotos(myPhotos);
        setAvatars(mine ? [mine, ...usable.filter((i) => i.id !== mine.id)] : []);
        setHistory(images.filter((i) => i.kind === "tryon"));
        setGarments(all);
        setLoadError("");
        setPerson(
          (current) =>
            current ??
            (mine
              ? { type: "avatar", id: mine.id, url: mine.url }
              : myPhotos[0]
                ? { type: "photo", id: myPhotos[0].id, url: myPhotos[0].url }
                : null),
        );
        const wanted = all.find((g) => g.source === wantedSource && g.id === wantedId);
        if (wanted) {
          setGarment(wanted);
          setTab(TABS.find((t) => TAB_FILTER[t.id](wanted))?.id ?? "shop");
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(getApiErrorMessage(err, "Could not open the fitting room."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey, wantedSource, wantedId]);

  async function handleUpload(file: File) {
    const problem = validatePhotoFile(file);
    setError(problem ?? "");
    if (problem) return;
    setUploading(true);
    try {
      const saved = await uploadPhoto(file);
      setPhotos((current) => [saved, ...current]);
      setPerson({ type: "photo", id: saved.id, url: saved.url });
      // A different person may be in the new photo, so ask again.
      setAdult(false);
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not upload your photo."));
    } finally {
      setUploading(false);
    }
  }

  const picker = useFilePicker((file) => {
    void handleUpload(file);
  }, uploading);

  const adder = useAddGarment({
    action: "Use this piece",
    onSaved: (piece, note) => {
      const added: Garment = { source: "wardrobe", id: piece.id, title: piece.title || "My new piece", image: piece.url };
      // Newest first, like the wardrobe itself.
      setGarments((current) => [added, ...current]);
      setGarment(added);
      setTab("wardrobe");
      setResult(null);
      setError(note);
    },
  });

  async function handleTryOn(regenerate = false) {
    if (!person || !garment || working) return;
    setWorking(true);
    setError("");
    try {
      const made = await createTryOn({
        [person.type === "photo" ? "photo_id" : "avatar_id"]: person.id,
        garment_source: garment.source,
        garment_id: garment.id,
        adult_confirmed: adult,
        regenerate,
      });
      setResult(made);
      setHistory((current) => [made, ...current.filter((item) => item.id !== made.id)]);
    } catch (err) {
      setError(getApiErrorMessage(err, "The try-on did not work. Please try again."));
    } finally {
      setWorking(false);
    }
  }

  async function handleDelete(id: string) {
    setError("");
    try {
      await deleteAiImage(id);
      setHistory((current) => current.filter((item) => item.id !== id));
      setResult((current) => (current?.id === id ? null : current));
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not delete that picture."));
    }
  }

  if (loading) {
    return (
      <>
        {HEADING}
        <Loading>Opening the fitting room…</Loading>
      </>
    );
  }
  if (loadError || !profile) {
    return (
      <>
        {HEADING}
        <Problem
          onRetry={() => {
            setLoading(true);
            setReloadKey((key) => key + 1);
          }}
        >
          {loadError || "Could not open the fitting room."}
        </Problem>
      </>
    );
  }

  const consent = profile.consent_photo_processing;
  const people: Person[] = [
    ...avatars.map((a) => ({ type: "avatar" as const, id: a.id, url: a.url })),
    ...photos.map((p) => ({ type: "photo" as const, id: p.id, url: p.url })),
  ];
  const inTab = garments.filter(TAB_FILTER[tab]);
  // The chosen piece stays in sight, even when it is far down a long list.
  const first = inTab.slice(0, SHOWN);
  const shown = showAll
    ? inTab
    : garment && TAB_FILTER[tab](garment) && !first.some((g) => g.id === garment.id)
      ? [garment, ...first.slice(0, SHOWN - 1)]
      : first;
  const missing = !consent
    ? "Allow photo processing first"
    : !person
      ? "Add your photo first"
      : !garment
        ? "Choose something to try on"
        : !adult
          ? "Tick the box above to continue"
          : "";

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.72fr)] lg:items-start xl:gap-x-20">
      <div className="space-y-9">
        {HEADING}
        <section aria-label="Your photo">
          <Step number={1} title={avatars.length ? "Your avatar" : "Your photo"} text={avatars.length ? "Your saved avatar is ready. You can also use a photo." : "Stand facing the camera in good light, from head to shoes."} />
          {!consent ? (
            <PhotoConsentNotice profile={profile} onAllowed={setProfile} />
          ) : (
            <div className="-m-1 flex gap-3 overflow-x-auto p-1">
              <button
                type="button"
                onClick={picker.open}
                disabled={uploading}
                {...picker.drop}
                className={`flex h-32 w-[104px] shrink-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed text-[14px] text-ink transition-colors duration-300 disabled:cursor-wait ${
                  picker.over ? "border-moss bg-wash" : "border-sage/70 hover:border-moss hover:bg-wash/60"
                }`}
              >
                {uploading ? (
                  <Loader2 className="h-5 w-5 animate-spin text-moss" aria-hidden />
                ) : (
                  <ImagePlus className="h-5 w-5 text-moss" strokeWidth={1.5} aria-hidden />
                )}
                {uploading ? "Uploading…" : "Add photo"}
              </button>
              {people.map((p, index) => {
                const active = person?.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={active}
                    aria-label={`Use ${p.type} ${index + 1}`}
                    onClick={() => {
                      setPerson(p);
                      setResult(null);
                      setAdult(false);
                    }}
                    className={`relative h-32 w-[104px] shrink-0 cursor-pointer overflow-hidden rounded-2xl bg-sunken transition-[opacity,box-shadow] duration-300 ${active ? CHOSEN : "opacity-75 hover:opacity-100"}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt="" className="h-full w-full object-contain" />
                    {p.type === "avatar" && <span className={`absolute bottom-1.5 left-1.5 ${pictureLabel}`}>Avatar</span>}
                    {active && <Tick />}
                  </button>
                );
              })}
            </div>
          )}
          {picker.input("Upload your photo")}
        </section>

        <section aria-label="Choose a piece" className="border-t border-line pt-8">
          <Step number={2} title="Choose a piece" text="From the shop, the thrift archive or your own wardrobe." />
          <Segmented
            small
            label="Where the piece comes from"
            options={TABS}
            value={tab}
            onChange={(next) => {
              setTab(next);
              setShowAll(false);
            }}
          />
          <div className="mt-5">
            <button type="button" onClick={adder.open} disabled={adder.busy} className={`min-h-10 cursor-pointer text-[15px] ${linkClass}`}>
              Use a photo of clothes, even worn by someone else
            </button>
            {adder.panel}
          </div>
          {inTab.length === 0 ? (
            <p className="py-10 text-[15px] text-ink-2">
              {tab === "wardrobe" ? (
                <>
                  Your wardrobe is empty.{" "}
                  <Link href="/wardrobe" className={linkClass}>
                    Add a garment picture
                  </Link>
                </>
              ) : (
                "Nothing here yet."
              )}
            </p>
          ) : (
            <>
              <div key={tab} className="reveal mt-3 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
                {shown.map((g) => {
                  const active = garment?.id === g.id;
                  return (
                    <button
                      key={`${g.source}-${g.id}`}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setGarment(g);
                        setResult(null);
                      }}
                      className="flex cursor-pointer flex-col items-stretch text-left"
                    >
                      <GarmentPicture
                        src={g.image}
                        alt=""
                        cover={g.source === "wardrobe"}
                        className={`transition-shadow duration-300 ${active ? CHOSEN : ""}`}
                      >
                        {active && <Tick />}
                      </GarmentPicture>
                      <span className="mt-2.5 line-clamp-2 block text-[14.5px] leading-snug text-ink">{g.title}</span>
                      {g.price !== undefined && (
                        <span className="mt-0.5 block text-[14px] text-ink-2">{formatPkrMinor(g.price)}</span>
                      )}
                    </button>
                  );
                })}
              </div>
              {inTab.length > SHOWN && (
                <Button look="outline" size="sm" className="mt-6" onClick={() => setShowAll((all) => !all)}>
                  {showAll ? "Show fewer" : `See all ${inTab.length} pieces`}
                </Button>
              )}
            </>
          )}
        </section>
      </div>

      <div className="lg:sticky lg:top-20">
        <section aria-label="Preview">
          <div className="relative flex h-[clamp(380px,66svh,760px)] items-center justify-center overflow-hidden rounded-[28px] bg-sunken">
            {result ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                key={result.id}
                src={result.url}
                alt={result.is_sample ? `Sample preview for ${result.title}` : `You wearing ${result.title}`}
                className="reveal h-full w-full object-contain"
              />
            ) : person ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img key={person.id} src={person.url} alt="Chosen person" className="reveal h-full w-full object-contain" />
            ) : (
              <p className="max-w-[24ch] text-center font-serif text-[24px] italic leading-snug text-ink-2">
                Your look will appear here.
              </p>
            )}
            {!result && garment && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                key={garment.id}
                src={garment.image}
                alt={garment.title}
                className="reveal absolute bottom-4 right-4 h-32 w-[104px] rounded-2xl border-[3px] border-surface bg-paper object-contain"
              />
            )}
            {working && (
              <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-canvas/85 px-6 text-center text-ink">
                <span className="h-9 w-9 animate-spin rounded-full border-2 border-line border-t-moss" />
                <p className="text-[16px]">Fitting {garment?.title}…</p>
                {live && <p className="text-[14px] text-ink-2">This can take up to a minute.</p>}
              </div>
            )}
            {/* Samples already carry their label inside the picture. */}
            {result && !result.is_sample && (
              <span className={`absolute left-4 top-4 ${pictureLabel}`}>Made with AI</span>
            )}
          </div>

          <div className="mt-5 space-y-4">
            {!result && person?.type === "avatar" && (
              <p className="text-[14.5px] leading-relaxed text-ink-2">
                The fit uses the measurements in this avatar.{" "}
                <Link href="/avatar" className={linkClass}>
                  Change your avatar
                </Link>
              </p>
            )}
            {!result && person?.type === "photo" && (
              <p className="text-[14.5px] leading-relaxed text-ink-2">
                {profile.height_cm && profile.waist_cm
                  ? `The fit uses your saved measurements: ${Math.round(profile.height_cm)} cm tall, waist ${Math.round(profile.waist_cm)} cm. `
                  : "Add your measurements for a better idea of the fit. "}
                <Link href="/avatar" className={linkClass}>
                  {profile.height_cm && profile.waist_cm ? "Change them" : "Add them"}
                </Link>
              </p>
            )}
            {!result && person && <AdultCheck checked={adult} onChange={setAdult} />}
            {error && <ErrorNote>{error}</ErrorNote>}
            {result ? (
              <div className="flex flex-wrap gap-2.5">
                <Button look="key" size="lg" className="w-full" onClick={() => setResult(null)}>
                  Try another piece
                </Button>
                <a href={result.url} target="_blank" rel="noreferrer" className={buttonClass("outline", "md", "flex-1")}>
                  <Expand className="h-4 w-4" strokeWidth={1.6} aria-hidden /> Open full size
                </a>
                <Button
                  look="outline"
                  className="flex-1"
                  icon={<RefreshCw className="h-4 w-4" strokeWidth={1.6} aria-hidden />}
                  onClick={() => {
                    void handleTryOn(true);
                  }}
                  disabled={working || !garment || !adult}
                >
                  Try again
                </Button>
              </div>
            ) : (
              <Button
                look="key"
                size="lg"
                className="w-full"
                icon={!missing && <WandSparkles className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden />}
                onClick={() => {
                  void handleTryOn();
                }}
                disabled={Boolean(missing) || working}
              >
                {missing || "Try it on"}
              </Button>
            )}
            {!live && (
              <p className="text-[14px] leading-relaxed text-ink-2">
                Live AI is switched off, so you will see a labelled sample with the piece beside your picture.
              </p>
            )}
          </div>
        </section>

        {history.length > 0 && (
          <section className="mt-9 border-t border-line pt-6">
            <SectionTitle>Your looks</SectionTitle>
            <ul className="grid grid-cols-4 gap-3">
              {history.slice(0, 8).map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setResult(item)}
                    aria-label={`Show ${item.title}`}
                    className={`block w-full cursor-pointer overflow-hidden rounded-xl bg-sunken transition-opacity duration-300 ${result?.id === item.id ? CHOSEN : "hover:opacity-80"}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.url} alt="" className="aspect-[3/4] w-full object-contain" />
                  </button>
                  <IconButton
                    label={`Delete look ${item.title}`}
                    look="remove"
                    className="mx-auto mt-0.5 !flex"
                    onClick={() => {
                      void handleDelete(item.id);
                    }}
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                  </IconButton>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

export default function TryOnPage() {
  return (
    <Page>
      <Suspense fallback={HEADING}>
        <Studio />
      </Suspense>
    </Page>
  );
}
