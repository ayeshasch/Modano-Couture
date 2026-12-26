import API from "@/config/ApiConfig";
import type { CatalogProduct, ProductColour } from "@/lib/catalogApi";

export const SELLER_CATEGORIES = [
  "Dresses",
  "Tops",
  "Outerwear",
  "Bottoms",
  "Knitwear",
  "Co-ords",
] as const;

export const SELLER_STYLE_TAGS = [
  "Casual",
  "Formal",
  "Streetwear",
  "Couture",
] as const;

export const SELLER_SIZES = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "28",
  "30",
  "32",
  "34",
  "36",
] as const;

export interface SellerProduct extends CatalogProduct {
  description: string;
  status: "active" | "archived" | string;
  garment_image_id: string;
  created_at: string;
  updated_at: string;
  archived_at?: string | null;
}

export interface SellerProductPayload {
  name: string;
  description: string;
  category: string;
  style_tags: string[];
  colours: ProductColour[];
  sizes: string[];
  price_minor: number;
  stock: number;
  garment_image_id: string;
  outlet: string;
  location: string;
}

interface SellerProductListResponse {
  items: SellerProduct[];
}

export async function listSellerProducts(): Promise<SellerProduct[]> {
  const response = await API.get<SellerProductListResponse>("/seller/products");
  return response.data.items;
}

export async function createSellerProduct(
  payload: SellerProductPayload,
): Promise<SellerProduct> {
  const response = await API.post<SellerProduct>("/seller/products", payload);
  return response.data;
}

export async function updateSellerProduct(
  id: string,
  payload: SellerProductPayload,
): Promise<SellerProduct> {
  const response = await API.put<SellerProduct>(
    `/seller/products/${encodeURIComponent(id)}`,
    payload,
  );
  return response.data;
}

export async function archiveSellerProduct(id: string): Promise<SellerProduct> {
  const response = await API.post<SellerProduct>(
    `/seller/products/${encodeURIComponent(id)}/archive`,
  );
  return response.data;
}
