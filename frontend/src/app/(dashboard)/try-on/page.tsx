"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Download, Loader2, RefreshCw, Shirt, Sparkles, Trash2, Upload } from "lucide-react";
import AdultCheck from "@/components/studio/AdultCheck";
import PhotoConsentNotice from "@/components/studio/PhotoConsentNotice";
import { getApiErrorMessage } from "@/config/ApiConfig";
import {
  createTryOn,
  deleteAiImage,
  getAiStatus,
  listAiImages,
  type AiImage,
  type GarmentSource,
} from "@/lib/aiApi";
import { formatPkrMinor, listCatalog } from "@/lib/catalogApi";
import { listGarmentImages } from "@/lib/garmentApi";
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

function Studio() {
  const params = useSearchParams();
  const wantedSource = params.get("source");
  const wantedId = params.get("id");
  const fileRef = useRef<HTMLInputElement>(null);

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
            title: `Wardrobe piece ${wardrobe.length - index}`,
            image: g.url,
          })),
        ];
        const realAvatars = images.filter((i) => i.kind === "avatar" && !i.is_sample);
        setProfile(prof);
        setLive(status.tryon_live);
        setPhotos(myPhotos);
        setAvatars(realAvatars);
        setHistory(images.filter((i) => i.kind === "tryon"));
        setGarments(all);
        setLoadError("");
        setPerson(
          (current) =>
            current ??
            (myPhotos[0]
              ? { type: "photo", id: myPhotos[0].id, url: myPhotos[0].url }
              : realAvatars[0]
                ? { type: "avatar", id: realAvatars[0].id, url: realAvatars[0].url }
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
      <p className="flex items-center gap-2.5 py-16 text-[13px] text-[#5F605B]">
        <Loader2 className="h-4 w-4 animate-spin" /> Opening the fitting room…
      </p>
    );
  }
  if (loadError || !profile) {
    return (
      <div role="alert" className="rounded-2xl border border-red-100 bg-red-50 p-6 text-[13px] text-red-700">
        <p>{loadError || "Could not open the fitting room."}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setReloadKey((key) => key + 1);
          }}
          className="mt-3 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-[12px] font-semibold"
        >
          Try again
        </button>
      </div>
    );
  }

  const consent = profile.consent_photo_processing;
  const people: Person[] = [
    ...photos.map((p) => ({ type: "photo" as const, id: p.id, url: p.url })),
    ...avatars.map((a) => ({ type: "avatar" as const, id: a.id, url: a.url })),
  ];
  const shown = garments.filter(TAB_FILTER[tab]);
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
    <div className="grid gap-5 lg:grid-cols-[1fr_400px] lg:items-start">
      <div className="space-y-5">
        <section className="rounded-2xl border border-[#E2DED4] bg-white p-5">
          <h2 className="font-serif text-[19px] font-medium text-[#181917]">Your photo</h2>
          <p className="mb-4 mt-0.5 text-[12px] text-[#5F605B]">
            Stand facing the camera in good light. Head to knees works best.
          </p>
          {!consent ? (
            <PhotoConsentNotice profile={profile} onAllowed={setProfile} />
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="flex h-36 w-28 shrink-0 flex-col items-center justify-center gap-2 rounded-xl border-[1.5px] border-dashed border-[#8E9E7F] bg-[#8E9E7F]/5 text-[11.5px] font-semibold text-[#5C6B52] hover:bg-[#8E9E7F]/15 disabled:cursor-wait"
              >
                {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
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
                    className={`relative h-36 w-28 shrink-0 overflow-hidden rounded-xl border-2 ${
                      active ? "border-[#181917]" : "border-transparent"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt="" className="h-full w-full object-cover" />
                    {p.type === "avatar" && (
                      <span className="absolute bottom-1.5 left-1.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-[#181917]">
                        Avatar
                      </span>
                    )}
                    {active && (
                      <span className="absolute right-1.5 top-1.5 rounded-full bg-[#181917] p-1 text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png"
            aria-label="Upload your photo"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleUpload(file);
              event.target.value = "";
            }}
          />
        </section>

        <section className="rounded-2xl border border-[#E2DED4] bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-[19px] font-medium text-[#181917]">Choose a piece</h2>
            <div className="flex flex-wrap gap-1 rounded-xl bg-[#F7F5F0] p-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold ${
                    tab === t.id ? "bg-white text-[#181917] shadow-sm" : "text-[#5F605B] hover:text-[#181917]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          {shown.length === 0 ? (
            <p className="py-8 text-center text-[12.5px] text-[#5F605B]">
              {tab === "wardrobe" ? (
                <>
                  Your wardrobe is empty.{" "}
                  <Link href="/wardrobe" className="font-semibold text-[#181917] underline">
                    Add a garment picture
                  </Link>
                </>
              ) : (
                "Nothing here yet."
              )}
            </p>
          ) : (
            <div className="grid max-h-[430px] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-4">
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
                    className={`overflow-hidden rounded-xl border-2 text-left transition-colors ${
                      active ? "border-[#181917]" : "border-[#EFEBE4] hover:border-[#8E9E7F]"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={g.image} alt="" className="h-32 w-full bg-[#F1EEE6] object-contain" />
                    <span className="block px-2.5 py-2">
                      <span className="line-clamp-2 text-[12px] font-semibold text-[#181917]">{g.title}</span>
                      {g.price !== undefined && (
                        <span className="text-[11px] text-[#5F605B]">{formatPkrMinor(g.price)}</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <div className="space-y-5 lg:sticky lg:top-20">
        <section className="rounded-2xl border border-[#E2DED4] bg-white p-5">
          <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl bg-[#F1EEE6]">
            {result ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={result.url}
                alt={result.is_sample ? `Sample preview for ${result.title}` : `You wearing ${result.title}`}
                className="h-full w-full object-contain"
              />
            ) : person ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={person.url} alt="Chosen person" className="h-full w-full object-contain" />
            ) : (
              <Shirt className="h-12 w-12 text-[#C7C1B8]" />
            )}
            {!result && garment && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={garment.image}
                alt={garment.title}
                className="absolute bottom-3 right-3 h-28 w-24 rounded-lg border-2 border-white object-cover shadow-md"
              />
            )}
            {working && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/85 text-center text-[#181917]">
                <Loader2 className="h-7 w-7 animate-spin" />
                <p className="text-[13px] font-semibold">Fitting {garment?.title}…</p>
                {live && <p className="text-[11.5px] text-[#5F605B]">This can take up to a minute.</p>}
              </div>
            )}
            {result && (
              <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10.5px] font-semibold text-[#181917] shadow-sm">
                {result.is_sample ? "Sample, not AI" : "Made with AI"}
              </span>
            )}
          </div>

          <div className="mt-4 space-y-3">
            {!result && person?.type === "photo" && (
              <p className="text-[11.5px] leading-relaxed text-[#5F605B]">
                {profile.height_cm && profile.waist_cm
                  ? `The fit uses your saved measurements: ${Math.round(profile.height_cm)} cm tall, waist ${Math.round(profile.waist_cm)} cm. `
                  : "Add your measurements for a better idea of the fit. "}
                <Link href="/avatar" className="font-semibold text-[#181917] underline">
                  {profile.height_cm && profile.waist_cm ? "Change them" : "Add them"}
                </Link>
              </p>
            )}
            {!result && person && <AdultCheck checked={adult} onChange={setAdult} />}
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">
                {error}
              </p>
            )}
            {result ? (
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={result.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2DED4] py-2.5 text-[12px] font-semibold text-[#181917] hover:bg-[#F7F5F0]"
                >
                  <Download className="h-3.5 w-3.5" /> Open full size
                </a>
                <button
                  type="button"
                  onClick={() => {
                    void handleTryOn(true);
                  }}
                  disabled={working || !garment || !adult}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2DED4] py-2.5 text-[12px] font-semibold text-[#181917] hover:bg-[#F7F5F0] disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Try again
                </button>
                <button
                  type="button"
                  onClick={() => setResult(null)}
                  className="col-span-2 rounded-full bg-[#181917] py-3 text-[13px] font-semibold text-white hover:bg-[#2F312C]"
                >
                  Try another piece
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  void handleTryOn();
                }}
                disabled={Boolean(missing) || working}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#181917] py-3.5 text-[13.5px] font-semibold text-white hover:bg-[#2F312C] disabled:cursor-not-allowed disabled:bg-[#B9BFB0]"
              >
                <Sparkles className="h-4 w-4" /> {missing || "Try it on"}
              </button>
            )}
            {!live && (
              <p className="text-[11.5px] leading-relaxed text-[#5F605B]">
                Live AI is switched off, so you will see a labelled sample with your photo beside the piece.
              </p>
            )}
          </div>
        </section>

        {history.length > 0 && (
          <section className="rounded-2xl border border-[#E2DED4] bg-white p-5">
            <h2 className="mb-3 text-[13px] font-semibold text-[#181917]">Your looks</h2>
            <ul className="grid grid-cols-3 gap-2.5">
              {history.slice(0, 9).map((item) => (
                <li key={item.id} className="group relative overflow-hidden rounded-lg border border-[#EFEBE4]">
                  <button type="button" onClick={() => setResult(item)} aria-label={`Show ${item.title}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.url} alt="" className="aspect-[3/4] w-full object-cover" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void handleDelete(item.id);
                    }}
                    aria-label={`Delete look ${item.title}`}
                    className="absolute right-1 top-1 rounded-md bg-white/90 p-1.5 text-[#5F605B] hover:text-red-600"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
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
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-7 pb-16 sm:px-8">
      <header className="mb-6">
        <h1 className="font-serif text-[30px] font-medium tracking-[-0.01em] text-[#181917]">Virtual try-on</h1>
        <p className="mt-1 text-[13px] text-[#5F605B]">See a piece on you before you buy it.</p>
      </header>
      <Suspense fallback={null}>
        <Studio />
      </Suspense>
    </main>
  );
}
