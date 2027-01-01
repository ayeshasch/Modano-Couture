import type { Worn } from "@/lib/outfit";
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
  title: string;
  is_sample: boolean;
  /** AI took the clothes out of the photo. The photo itself is kept. */
  is_separated: boolean;
  worn: Worn;
  place: number;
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

export async function uploadGarmentImage(
  file: File,
  details: { title?: string; purpose?: "garment" | "design" } = {},
): Promise<GarmentImage> {
  const formData = new FormData();
  if (details.title) formData.append("title", details.title.slice(0, 80));
  if (details.purpose) formData.append("purpose", details.purpose);
  formData.append("file", file, file.name);
  const response = await API.post<GarmentImage>("/garment-images", formData);
  return response.data;
}

export async function renameGarment(id: string, title: string): Promise<GarmentImage> {
  return (await API.put<GarmentImage>(`/garment-images/${encodeURIComponent(id)}`, { title })).data;
}

/** Takes the clothes off whoever wears them in the photo. */
export async function separateGarment(id: string): Promise<GarmentImage> {
  return (await API.post<GarmentImage>(`/garment-images/${encodeURIComponent(id)}/separate`, undefined, { timeout: 180_000 })).data;
}

export async function restoreGarmentPhoto(id: string): Promise<GarmentImage> {
  return (await API.delete<GarmentImage>(`/garment-images/${encodeURIComponent(id)}/separate`)).data;
}

/** Shops often save pictures as WebP or AVIF, which the server does not take. */
export async function readyPicture(file: File): Promise<File> {
  if (file.type !== "image/webp" && file.type !== "image/avif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const pen = canvas.getContext("2d");
    if (!pen) return file;
    pen.fillStyle = "#fff";
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.92));
    return blob ? new File([blob], "garment.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

/** Adds the sample clothes once; pieces already there are not repeated. */
export async function addSampleClothes(): Promise<GarmentImage[]> {
  return (await API.post<GarmentImageListResponse>("/garment-images/samples")).data.items;
}

/** The name of a piece, or its number when the member gave it none. */
export function garmentName(images: GarmentImage[], index: number): string {
  return images[index].title || `Wardrobe piece ${images.length - index}`;
}

export async function deleteGarmentImage(id: string): Promise<void> {
  await API.delete(`/garment-images/${encodeURIComponent(id)}`);
}
