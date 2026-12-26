import API from "@/config/ApiConfig";

export type GenderPresentation = "feminine" | "masculine" | "androgynous" | "unspecified";

export interface ProfileResponse {
  uid: string;
  email: string | null;
  full_name: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  chest_cm: number | null;
  waist_cm: number | null;
  hips_cm: number | null;
  shoulder_cm: number | null;
  inseam_cm: number | null;
  usual_top_size: string | null;
  usual_bottom_size: string | null;
  usual_shoe_size_eu: number | null;
  gender_presentation: GenderPresentation | null;
  style_preferences: string[];
  default_budget_minor: number | null;
  consent_photo_processing: boolean;
  consent_analytics: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export interface ProfileUpdatePayload {
  full_name?: string | null;
  height_value?: number | null;
  height_unit?: "cm" | "in";
  weight_value?: number | null;
  weight_unit?: "kg" | "lb";
  chest_cm?: number | null;
  waist_cm?: number | null;
  hips_cm?: number | null;
  shoulder_cm?: number | null;
  inseam_cm?: number | null;
  usual_top_size?: string | null;
  usual_bottom_size?: string | null;
  usual_shoe_size_eu?: number | null;
  gender_presentation?: GenderPresentation | null;
  style_preferences?: string[];
  default_budget_minor?: number | null;
  consent_photo_processing?: boolean;
  consent_analytics?: boolean;
}

export async function fetchProfile(): Promise<ProfileResponse> {
  const response = await API.get<ProfileResponse>("/profile");
  return response.data;
}

/**
 * PUT /profile replaces the profile document, so always send every editable
 * field currently stored. Otherwise a name-only edit would clear measurements.
 */
export function buildProfileUpdatePayload(
  current: ProfileResponse | null,
  changes: Partial<ProfileUpdatePayload>,
): ProfileUpdatePayload {
  const base: ProfileUpdatePayload = {
    full_name: current?.full_name ?? null,
    height_value: current?.height_cm ?? null,
    height_unit: "cm",
    weight_value: current?.weight_kg ?? null,
    weight_unit: "kg",
    chest_cm: current?.chest_cm ?? null,
    waist_cm: current?.waist_cm ?? null,
    hips_cm: current?.hips_cm ?? null,
    shoulder_cm: current?.shoulder_cm ?? null,
    inseam_cm: current?.inseam_cm ?? null,
    usual_top_size: current?.usual_top_size ?? null,
    usual_bottom_size: current?.usual_bottom_size ?? null,
    usual_shoe_size_eu: current?.usual_shoe_size_eu ?? null,
    gender_presentation: current?.gender_presentation ?? null,
    style_preferences: current?.style_preferences ?? [],
    default_budget_minor: current?.default_budget_minor ?? null,
    consent_photo_processing: current?.consent_photo_processing ?? false,
    consent_analytics: current?.consent_analytics ?? false,
  };

  return { ...base, ...changes };
}

export async function saveProfile(payload: ProfileUpdatePayload): Promise<ProfileResponse> {
  const response = await API.put<ProfileResponse>("/profile", payload);
  return response.data;
}
