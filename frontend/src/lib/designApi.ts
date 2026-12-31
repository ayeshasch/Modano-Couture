import { api } from "@/config/ApiConfig";
import type { DesignSketch } from "@/lib/aiApi";
import { uploadGarmentImage, type GarmentImage } from "@/lib/garmentApi";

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

/** Stores the drawn picture privately, so it can be saved or tried on. */
export async function storeSketchPicture(sketch: DesignSketch): Promise<GarmentImage> {
  const picture = await (await fetch(sketch.image_data_url)).blob();
  const file = new File([picture], picture.type === "image/png" ? "design.png" : "design.jpg", { type: picture.type });
  return uploadGarmentImage(file, { title: sketch.title, purpose: "design" });
}

export async function saveSketch(sketch: DesignSketch): Promise<DesignRecord> {
  const picture = await storeSketchPicture(sketch);
  return createDesign({
    title: sketch.title,
    category: sketch.category,
    colours: sketch.colours.map((colour) => colour.hex),
    fabric: sketch.fabric,
    fit: sketch.fit,
    notes: sketch.notes,
    garment_image_id: picture.id,
  });
}

export async function deleteDesign(id: string): Promise<void> {
  await api.delete(`/designs/${encodeURIComponent(id)}`);
}
