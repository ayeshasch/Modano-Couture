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
  source: string;
  updated_at: string;
}

export interface PaletteUpdatePayload {
  undertone: Undertone;
  lightness: number;
  contrast: ContrastLevel;
  season?: string | null;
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

export async function resetPalette(): Promise<PaletteResponse> {
  const res = await api.post<PaletteResponse>("/palette/reset");
  return res.data;
}
