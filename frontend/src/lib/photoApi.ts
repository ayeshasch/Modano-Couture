import API from "@/config/ApiConfig";

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png"] as const;

export interface PhotoResponse {
  id: string;
  url: string;
  expires_at: string;
  content_type: string;
  width: number;
  height: number;
  size_bytes: number;
  created_at: string;
}

export function validatePhotoFile(file: File): string | null {
  if (!ALLOWED_PHOTO_TYPES.includes(file.type as (typeof ALLOWED_PHOTO_TYPES)[number])) {
    return "Choose a JPEG or PNG image.";
  }
  if (file.size === 0) {
    return "That file is empty. Choose a JPEG or PNG image.";
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return "Photo must be 5 MB or smaller.";
  }
  return null;
}

export async function uploadPhoto(file: File): Promise<PhotoResponse> {
  const formData = new FormData();
  formData.append("file", file, file.name);

  const response = await API.post<PhotoResponse>("/photos", formData);
  return response.data;
}

export async function listPhotos(): Promise<PhotoResponse[]> {
  const response = await API.get<{ items: PhotoResponse[] }>("/photos");
  return response.data.items;
}

export async function deletePhoto(id: string): Promise<void> {
  await API.delete(`/photos/${encodeURIComponent(id)}`);
}
