import { api } from "@/config/ApiConfig";

export interface DesignRecord {
  id: string;
  owner_uid: string;
  title: string;
  category: string;
  colours: string[];
  fabric: string;
  fit: string;
  notes: string;
  garment_image_id: string | null;
  image_url: string | null;
  source: string;
  created_at: string;
}

export interface DesignCreatePayload {
  title: string;
  category: string;
  colours: string[];
  fabric: string;
  fit: string;
  notes: string;
  garment_image_id: string | null;
}

export async function listDesigns(): Promise<DesignRecord[]> {
  const res = await api.get<{ items: DesignRecord[] }>("/designs");
  return res.data.items;
}

export async function createDesign(
  payload: DesignCreatePayload,
): Promise<DesignRecord> {
  const res = await api.post<DesignRecord>("/designs", payload);
  return res.data;
}

export async function deleteDesign(id: string): Promise<void> {
  await api.delete(`/designs/${encodeURIComponent(id)}`);
}
