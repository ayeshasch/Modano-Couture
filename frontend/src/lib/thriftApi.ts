import type { PersonalMatch } from "@/lib/catalogApi";
import type { Worn } from "@/lib/outfit";
import API from "@/config/ApiConfig";

export const THRIFT_CONDITIONS = [
  { value: "new_with_tags", label: "New with tags" },
  { value: "like_new", label: "Like new" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
] as const;

/** How the seller rates a piece, from 1 (worn) to 5 (as new). */
export interface ThriftRatings {
  fabric: number;
  colour: number;
  stitching: number;
}

export const THRIFT_RATINGS = [
  { key: "fabric", label: "Fabric" },
  { key: "colour", label: "Colour" },
  { key: "stitching", label: "Stitching" },
] as const;

export const averageRating = (r: ThriftRatings) => (r.fabric + r.colour + r.stitching) / 3;

export type ThriftCondition = (typeof THRIFT_CONDITIONS)[number]["value"];

export function conditionLabel(value: string): string {
  return (
    THRIFT_CONDITIONS.find((item) => item.value === value)?.label ?? value
  );
}

export interface ThriftListing {
  id: string;
  title: string;
  description: string;
  category: string;
  worn: Worn;
  place: number;
  condition: string;
  size: string;
  style_tags: string[];
  price_minor: number;
  currency: string;
  stock: number;
  status: "active" | "sold" | "archived" | string;
  moderation_status: "approved" | "pending" | "rejected" | string;
  moderation_reason: string;
  garment_image_id: string;
  ratings: ThriftRatings | null;
  image_url: string;
  picture_by_ai: boolean;
  match?: PersonalMatch;
  seller_id: string;
  seller_name: string;
  created_at: string;
  updated_at: string;
  archived_at?: string | null;
  sold_at?: string | null;
}

export interface ThriftFacets {
  categories: string[];
  conditions: string[];
  sizes: string[];
  styles: string[];
  max_price_minor: number;
}

export interface ThriftCatalogResponse {
  items: ThriftListing[];
  total: number;
  facets: ThriftFacets;
}

export interface ThriftQuery {
  q?: string;
  category?: string;
  condition?: string;
  size?: string;
  minPriceMinor?: number;
  maxPriceMinor?: number;
  limit?: number;
  offset?: number;
}

export function buildThriftQueryParams(query: ThriftQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.q?.trim()) params.set("q", query.q.trim());
  if (query.category) params.set("category", query.category);
  if (query.condition) params.set("condition", query.condition);
  if (query.size) params.set("size", query.size);
  if (query.minPriceMinor !== undefined) {
    params.set("min_price_minor", String(query.minPriceMinor));
  }
  if (query.maxPriceMinor !== undefined) {
    params.set("max_price_minor", String(query.maxPriceMinor));
  }
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  if (query.offset !== undefined) params.set("offset", String(query.offset));
  return params;
}

export async function listThriftCatalog(
  query: ThriftQuery = {},
): Promise<ThriftCatalogResponse> {
  const response = await API.get<ThriftCatalogResponse>("/thrift/for-you", {
    params: buildThriftQueryParams(query),
  });
  return response.data;
}

export async function getThriftListing(id: string): Promise<ThriftListing> {
  const response = await API.get<ThriftListing>(
    `/thrift/${encodeURIComponent(id)}`,
  );
  return response.data;
}

export interface ThriftListingPayload {
  title: string;
  description: string;
  category: string;
  condition: string;
  size: string;
  style_tags: string[];
  price_minor: number;
  stock: number;
  garment_image_id: string;
  ratings: ThriftRatings;
}

interface ThriftSellerListResponse {
  items: ThriftListing[];
}

export async function listMyThriftListings(): Promise<ThriftListing[]> {
  const response = await API.get<ThriftSellerListResponse>(
    "/seller/thrift-listings",
  );
  return response.data.items;
}

export async function createThriftListing(
  payload: ThriftListingPayload,
): Promise<ThriftListing> {
  const response = await API.post<ThriftListing>(
    "/seller/thrift-listings",
    payload,
  );
  return response.data;
}

export async function updateThriftListing(
  id: string,
  payload: ThriftListingPayload,
): Promise<ThriftListing> {
  const response = await API.put<ThriftListing>(
    `/seller/thrift-listings/${encodeURIComponent(id)}`,
    payload,
  );
  return response.data;
}

export async function archiveThriftListing(id: string): Promise<ThriftListing> {
  const response = await API.post<ThriftListing>(
    `/seller/thrift-listings/${encodeURIComponent(id)}/archive`,
  );
  return response.data;
}
