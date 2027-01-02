import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";

/** On Vercel without a server behind it, the site opens one shared demo account. */
export const PREVIEW = process.env.NEXT_PUBLIC_SITE_PREVIEW === "true";

export const GUEST = { uid: "guest", email: "guest@modano.example", displayName: "Guest", photoURL: null };

const LOOKING_ONLY = "This is the demo account, so changes are not saved here.";

type Words = Record<string, unknown>;
type Piece = {
  name?: string;
  title?: string;
  description?: string;
  brand?: string;
  brand_id?: string;
  category: string;
  condition?: string;
  style_tags?: string[];
  colours?: { name: string }[];
  size?: string;
  sizes?: string[];
  outlet?: string;
  location?: string;
  price_minor: number;
};
type Listing = { items: Piece[]; others?: Piece[]; total: number };

let account: Promise<Record<string, unknown>> | null = null;

/** Answers recorded from the real server by backend/scripts/make_tour.py. */
function recorded() {
  account ??= fetch("/tour/account.json").then((answer) => {
    if (!answer.ok) throw new Error("demo account missing");
    return answer.json();
  });
  account.catch(() => (account = null));
  return account;
}

/** The same rule as key() in backend/scripts/make_tour.py. */
function key(method: string, path: string, words: Words) {
  const told = Object.keys(words)
    .filter((k) => words[k] != null && k !== "regenerate")
    .filter((k) => !(Array.isArray(words[k]) && (words[k] as unknown[]).length === 0))
    .sort();
  return `${method} ${path} ${JSON.stringify(Object.fromEntries(told.map((k) => [k, words[k]])))}`;
}

function fits(piece: Piece, words: Words) {
  const same = (k: string, ...values: (string | undefined)[]) => !words[k] || values.includes(String(words[k]));
  const text = [piece.name, piece.title, piece.description, piece.brand, piece.category, ...(piece.style_tags ?? []), ...(piece.colours ?? []).map((c) => c.name)]
    .join(" ")
    .toLowerCase();
  return (
    String(words.q ?? "").toLowerCase().split(/\s+/).every((word) => text.includes(word)) &&
    same("category", piece.category) &&
    same("brand_id", piece.brand_id) &&
    same("condition", piece.condition) &&
    same("outlet", piece.outlet) &&
    same("location", piece.location) &&
    same("style", ...(piece.style_tags ?? [])) &&
    same("colour", ...(piece.colours ?? []).map((c) => c.name)) &&
    same("size", piece.size, ...(piece.sizes ?? [])) &&
    piece.price_minor >= Number(words.min_price_minor ?? 0) &&
    piece.price_minor <= Number(words.max_price_minor ?? Infinity)
  );
}

function answer(saved: Record<string, unknown>, method: string, path: string, words: Words): unknown {
  const exact = saved[key(method, path, words)];
  if (exact) return exact;
  if (method === "POST" && path === "/palette/preview") {
    const { undertone, contrast, lightness } = words;
    return saved[key(method, path, { undertone, contrast, lightness: Math.round(Number(lightness) / 10) * 10 })];
  }
  if (method !== "GET") return undefined;
  const wide: Words =
    path === "/products/for-you" ? { my_colours: words.my_colours, my_size: words.my_size } : path === "/products" ? { limit: 100 } : {};
  const all = saved[key(method, path, wide)] as Listing | undefined;
  if (!all || !["/products", "/products/for-you", "/thrift/for-you"].includes(path)) return undefined;
  const items = all.items.filter((piece) => fits(piece, words));
  const others = all.others?.filter((piece) => fits(piece, words));
  return { ...all, items, ...(others && { others }), total: items.length };
}

/** Stands in for the server on the preview website. */
export async function tourAdapter(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  const method = (config.method ?? "get").toUpperCase();
  const words: Words = method === "GET" ? (config.params instanceof URLSearchParams ? Object.fromEntries(config.params) : (config.params ?? {})) : typeof config.data === "string" ? JSON.parse(config.data) : {};
  const reply = (status: number, data: unknown): AxiosResponse => ({ status, statusText: "", data, headers: {}, config });
  const saved = await recorded().catch(() => {
    throw new AxiosError("Network Error", AxiosError.ERR_NETWORK, config);
  });
  const found = answer(saved, method, config.url ?? "", words);
  // Pages may change what they receive, so each gets its own copy.
  if (found) return reply(200, structuredClone(found));
  const response = reply(403, { error: { code: "demo_account", message: LOOKING_ONLY } });
  throw new AxiosError(LOOKING_ONLY, AxiosError.ERR_BAD_REQUEST, config, null, response);
}
