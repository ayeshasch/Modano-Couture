import type { Worn } from "@/lib/outfit";
import API from "@/config/ApiConfig";

export interface ProductColour {
  name: string;
  hex: string;
}

export interface CatalogProduct {
  id: string;
  name: string;
  description?: string;
  brand_id: string;
  brand: string;
  category: string;
  worn: Worn;
  place: number;
  style_tags: string[];
  colours: ProductColour[];
  sizes: string[];
  price_minor: number;
  currency: string;
  stock: number;
  image_url: string;
  outlet: string;
  location: string;
  seller_id: string;
  seller_name: string;
  is_sample: boolean;
  is_exclusive?: boolean;
  sample_notice: string;
  match?: PersonalMatch;
}

export interface PersonalMatch {
  colour_reason: "liked" | "suits" | null;
  colour: string | null;
  your_size: string | null;
  style: string | null;
}

/** Why a piece was picked, in a few words each. */
export function matchReasons(match?: PersonalMatch): string[] {
  return [
    match?.colour_reason && (match.colour_reason === "liked" ? "A colour you like" : "In your palette"),
    match?.style && `Your style: ${match.style}`,
    match?.your_size && match.your_size !== "One Size" && `Your size: ${match.your_size}`,
  ].filter(Boolean) as string[];
}

export interface PersonalProfile {
  has_colours: boolean;
  has_measurements: boolean;
  season: string | null;
  skin_hex: string | null;
  liked_colours: string[];
  styles: string[];
}

export interface PersonalCatalog {
  items: CatalogProduct[];
  others: CatalogProduct[];
  total: number;
  catalog_total: number;
  personal: PersonalProfile;
  outfits: { title: string; product_ids: string[]; note: string }[];
}

export interface BrandFacet {
  id: string;
  initials: string;
  name: string;
  tagline: string;
}

export interface CatalogFacets {
  brands: BrandFacet[];
  categories: string[];
  styles: string[];
  colours: string[];
  sizes: string[];
  outlets: string[];
  locations: string[];
  max_price_minor: number;
}

export interface CatalogResponse {
  items: CatalogProduct[];
  total: number;
  catalog_total: number;
  is_sample_catalog: boolean;
  facets: CatalogFacets;
}

export interface CatalogQuery {
  q?: string;
  category?: string;
  brand_id?: string;
  style?: string;
  colour?: string;
  size?: string;
  outlet?: string;
  location?: string;
  min_price_minor?: number;
  max_price_minor?: number;
  limit?: number;
  offset?: number;
}

export function buildCatalogParams(
  query: CatalogQuery,
): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  if (query.q?.trim()) params.q = query.q.trim();
  if (query.category) params.category = query.category;
  if (query.brand_id) params.brand_id = query.brand_id;
  if (query.style) params.style = query.style;
  if (query.colour) params.colour = query.colour;
  if (query.size) params.size = query.size;
  if (query.outlet) params.outlet = query.outlet;
  if (query.location) params.location = query.location;
  if (typeof query.min_price_minor === "number") {
    params.min_price_minor = query.min_price_minor;
  }
  if (typeof query.max_price_minor === "number") {
    params.max_price_minor = query.max_price_minor;
  }
  if (typeof query.limit === "number") params.limit = query.limit;
  if (typeof query.offset === "number") params.offset = query.offset;
  return params;
}

export function catalogQueryFromSearchParams(
  params: URLSearchParams,
): CatalogQuery {
  const query: CatalogQuery = {};
  const textKeys = [
    "q",
    "category",
    "brand_id",
    "style",
    "colour",
    "size",
    "outlet",
    "location",
  ] as const;
  for (const key of textKeys) {
    const value = params.get(key);
    if (value) query[key] = value;
  }
  const minPrice = params.get("min_price_minor");
  if (minPrice && /^\d+$/.test(minPrice)) {
    query.min_price_minor = Number(minPrice);
  }
  const maxPrice = params.get("max_price_minor");
  if (maxPrice && /^\d+$/.test(maxPrice)) {
    query.max_price_minor = Number(maxPrice);
  }
  return query;
}

export async function listCatalog(
  query: CatalogQuery = {},
): Promise<CatalogResponse> {
  const response = await API.get<CatalogResponse>("/products", {
    params: buildCatalogParams(query),
  });
  return response.data;
}

export async function listForYou(
  query: CatalogQuery,
  options: { myColours: boolean; mySize: boolean },
): Promise<PersonalCatalog> {
  const response = await API.get<PersonalCatalog>("/products/for-you", {
    params: { ...buildCatalogParams(query), my_colours: options.myColours, my_size: options.mySize },
  });
  return response.data;
}

export function formatPkrMinor(minor: number): string {
  const major = minor / 100;
  const hasFraction = minor % 100 !== 0;
  return `PKR ${major.toLocaleString("en-US", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}
