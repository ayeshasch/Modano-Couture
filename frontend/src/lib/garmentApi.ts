import API from "@/config/ApiConfig";

export const MAX_GARMENT_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_GARMENT_IMAGE_TYPES = ["image/jpeg", "image/png"] as const;

export interface GarmentImage {
  id: string;
  url: string;
  expires_at: string;
  content_type: string;
  width: number;
  height: number;
  size_bytes: number;
  created_at: string;
  purpose: string;
  visibility: string;
}

interface GarmentImageListResponse {
  items: GarmentImage[];
}

export function validateGarmentImageFile(file: File): string | null {
  if (
    !ALLOWED_GARMENT_IMAGE_TYPES.includes(
      file.type as (typeof ALLOWED_GARMENT_IMAGE_TYPES)[number],
    )
  ) {
    return "Choose a JPEG or PNG image for the garment.";
  }
  if (file.size === 0) {
    return "That file is empty. Choose a JPEG or PNG image.";
  }
  if (file.size > MAX_GARMENT_IMAGE_BYTES) {
    return "Garment image must be 5 MB or smaller.";
  }
  return null;
}

export async function listGarmentImages(): Promise<GarmentImage[]> {
  const response = await API.get<GarmentImageListResponse>("/garment-images");
  return response.data.items;
}

export async function uploadGarmentImage(file: File): Promise<GarmentImage> {
  const formData = new FormData();
  formData.append("file", file, file.name);
  const response = await API.post<GarmentImage>("/garment-images", formData);
  return response.data;
}

export async function deleteGarmentImage(id: string): Promise<void> {
  await API.delete(`/garment-images/${encodeURIComponent(id)}`);
}
