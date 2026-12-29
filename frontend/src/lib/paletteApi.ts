import { api } from "@/config/ApiConfig";

export type Undertone = "warm" | "cool" | "neutral" | "uncertain";
export type ContrastLevel = "low" | "medium" | "high";

export interface PaletteSwatch {
  name: string;
  hex: string;
}

export interface PaletteResponse {
  undertone: Undertone;
  lightness: number;
  contrast: ContrastLevel;
  season: string;
  best_colours: PaletteSwatch[];
  neutrals: PaletteSwatch[];
  avoid_colours: PaletteSwatch[];
  metals: string[];
  source: "default" | "manual" | "photo";
  skin_hex: string;
  photo_skin_hex: string | null;
  liked_colours: string[];
  colour_choices: PaletteSwatch[];
  updated_at: string;
}

export interface PaletteUpdatePayload {
  undertone: Undertone;
  lightness: number;
  contrast: ContrastLevel;
  source?: "manual" | "photo";
  photo_skin_hex?: string | null;
}

export async function getPalette(): Promise<PaletteResponse> {
  const res = await api.get<PaletteResponse>("/palette");
  return res.data;
}

export async function savePalette(
  payload: PaletteUpdatePayload,
): Promise<PaletteResponse> {
  const res = await api.put<PaletteResponse>("/palette", payload);
  return res.data;
}

export async function saveLikedColours(colours: string[]): Promise<PaletteResponse> {
  const res = await api.put<PaletteResponse>("/palette/liked", { colours });
  return res.data;
}

export async function resetPalette(): Promise<PaletteResponse> {
  const res = await api.post<PaletteResponse>("/palette/reset");
  return res.data;
}

export async function previewPalette(
  payload: PaletteUpdatePayload,
  signal?: AbortSignal,
): Promise<PaletteResponse> {
  const res = await api.post<PaletteResponse>("/palette/preview", payload, { signal });
  return res.data;
}

export interface ColourReading {
  tone_bucket: string;
  undertone: Undertone;
  lightness: number;
  skin_hex: string;
  confidence: number;
  guidance: string;
  palette: PaletteResponse;
}

export async function analyseColours(photoId: string): Promise<ColourReading> {
  const res = await api.post<ColourReading>("/color-analysis", { photo_id: photoId });
  return res.data;
}
