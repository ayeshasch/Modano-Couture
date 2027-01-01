import { api } from "@/config/ApiConfig";

export type GarmentSource = "product" | "thrift" | "wardrobe" | "idea";
export type AvatarFrame = "women" | "men" | "neutral";

export interface AiImage {
  id: string;
  kind: "avatar" | "tryon";
  title: string;
  url: string;
  is_sample: boolean;
  /** The avatar the member saved for trying clothes on everywhere. */
  is_current: boolean;
  garment_source: GarmentSource | null;
  garment_id: string | null;
  details: PictureDetails | null;
  /** A first guess of the body, read from the photo by the AI. */
  estimate?: { height_cm: number; chest_cm: number; waist_cm: number; hips_cm: number } | null;
  created_at: string;
  reused: boolean;
}

/** What the member entered that went into a picture. */
export interface PictureDetails {
  height_cm: number | null;
  chest_cm: number | null;
  waist_cm: number | null;
  hips_cm: number | null;
  frame: AvatarFrame | null;
  skin_hex: string | null;
}

export interface AiStatus {
  avatar_live: boolean;
  tryon_live: boolean;
  design_live: boolean;
}

export interface AvatarPayload {
  photo_id: string;
  frame: AvatarFrame;
  /** Left out for a first avatar: the body is then copied from the photo. */
  height_cm?: number;
  chest_cm?: number;
  waist_cm?: number;
  hips_cm?: number;
  skin_hex?: string | null;
  adult_confirmed: boolean;
  regenerate?: boolean;
}

export interface TryOnPayload {
  photo_id?: string;
  avatar_id?: string;
  garment_source: GarmentSource;
  garment_id?: string;
  /** A piece in the member's own words, for the source "idea". */
  idea?: string;
  /** More pieces worn with the first, upper ones from the body outwards. */
  also?: { garment_source: GarmentSource; garment_id: string }[];
  adult_confirmed: boolean;
  regenerate?: boolean;
}

export interface StylistItem {
  id: string;
  name: string;
  brand: string;
  category: string;
  price_minor: number;
  image_url: string;
  colours: string[];
  sizes: string[];
  reason: string;
}

export interface StylistReply {
  advice: string;
  items: StylistItem[];
  budget_minor: number | null;
  used_palette: boolean;
  design: DesignSketch | null;
  colours: { name: string; hex: string }[];
  wardrobe: WardrobePick[];
  /** A piece in words that can be shown on the avatar. */
  idea: string | null;
  /** They asked to see it, so it goes on the avatar straight away. */
  show_on_me: boolean;
}

export interface WardrobePick {
  id: string;
  title: string;
  image_url: string;
  reason: string;
}

/** Where the stylist looks: any piece they describe, their own clothes, or the shop. */
export type StylistSource = "idea" | "wardrobe" | "shop";

export interface DesignSketch {
  title: string;
  category: string;
  colours: { name: string; hex: string }[];
  fabric: string;
  fit: string;
  notes: string;
  image_data_url: string;
  /** Drawn from a template instead of made with AI. */
  is_sample: boolean;
}

export interface SizeAdvice {
  recommended_size: string | null;
  fit_note: string;
  chart_note: string;
  confidence: number;
  missing_measurements: string[];
}

export async function getAiStatus(): Promise<AiStatus> {
  return (await api.get<AiStatus>("/ai/status")).data;
}

// A picture can take over a minute, so these two wait longer than other calls.
const SLOW = { timeout: 150_000 };

export async function createAvatar(payload: AvatarPayload): Promise<AiImage> {
  return (await api.post<AiImage>("/avatar", payload, SLOW)).data;
}

export async function chooseAvatar(id: string): Promise<AiImage> {
  return (await api.put<AiImage>(`/avatar/${id}/current`)).data;
}

/** The avatar to try clothes on. Samples cannot be used for real AI pictures. */
export function savedAvatar(avatars: AiImage[], tryonLive: boolean): AiImage | null {
  const usable = avatars.filter((item) => item.kind === "avatar" && !(tryonLive && item.is_sample));
  return usable.find((item) => item.is_current) ?? usable[0] ?? null;
}

export async function createTryOn(payload: TryOnPayload): Promise<AiImage> {
  return (await api.post<AiImage>("/tryon", payload, SLOW)).data;
}

export async function listAiImages(kind?: "avatar" | "tryon"): Promise<AiImage[]> {
  return (await api.get<{ items: AiImage[] }>("/ai-images", { params: { kind } })).data.items;
}

export async function deleteAiImage(id: string): Promise<void> {
  await api.delete(`/ai-images/${encodeURIComponent(id)}`);
}

export async function askStylist(message: string, source: StylistSource): Promise<StylistReply> {
  return (await api.post<StylistReply>("/stylist", { message, source }, SLOW)).data;
}

export async function sketchDesign(prompt: string): Promise<DesignSketch> {
  return (await api.post<DesignSketch>("/design/generate", { prompt }, SLOW)).data;
}

export async function getSizeAdvice(
  productId: string,
  fitType: "slim" | "regular" | "relaxed" = "regular",
): Promise<SizeAdvice> {
  return (
    await api.get<SizeAdvice>("/size-recommendation", {
      params: { product_id: productId, fit_type: fitType },
    })
  ).data;
}

export function tryOnLink(source: GarmentSource, id: string): string {
  return `/try-on?source=${source}&id=${encodeURIComponent(id)}`;
}
