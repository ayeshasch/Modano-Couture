import { api } from "@/config/ApiConfig";

export interface CartItemView {
  product_id: string;
  title: string;
  brand: string;
  size: string;
  quantity: number;
  unit_price_minor: number;
  line_total_minor: number;
  stock_available: number;
  currency: string;
  image_url: string | null;
  available: boolean;
}

export interface CartResponse {
  items: CartItemView[];
  item_count: number;
  subtotal_minor: number;
  currency: string;
  updated_at: string;
}

export interface WalletSummary {
  balance_minor: number;
  total_credits_minor: number;
  total_debits_minor: number;
  currency: string;
}

export interface LedgerEntry {
  id: string;
  operation_id: string;
  direction: "credit" | "debit";
  amount_minor: number;
  counterparty: string;
  description: string;
  reference_type: string;
  reference_id: string;
  currency: string;
  created_at: string;
}

export interface OrderRecord {
  id: string;
  buyer_uid: string;
  seller_uid: string | null;
  order_type: "catalog" | "thrift";
  status: "paid" | "cancelled" | "refunded";
  items: Array<{
    product_id: string;
    title: string;
    size: string;
    quantity: number;
    unit_price_minor: number;
    line_total_minor: number;
  }>;
  total_minor: number;
  currency: string;
  created_at: string;
  updated_at: string;
}

/** An order seen by its seller: only their own pieces, never who bought them. */
export type SaleRecord = Omit<OrderRecord, "buyer_uid" | "seller_uid" | "updated_at">;

export function formatPkr(minor: number): string {
  return `PKR ${Math.round(minor / 100).toLocaleString("en-PK")}`;
}

export async function getCart(): Promise<CartResponse> {
  const res = await api.get<CartResponse>("/cart");
  return res.data;
}

export async function addToCart(
  product_id: string,
  size: string,
  quantity = 1,
): Promise<CartResponse> {
  const res = await api.post<CartResponse>("/cart/items", {
    product_id,
    size,
    quantity,
  });
  return res.data;
}

export async function setCartQuantity(
  product_id: string,
  size: string,
  quantity: number,
): Promise<CartResponse> {
  const res = await api.patch<CartResponse>(
    `/cart/items/${encodeURIComponent(product_id)}`,
    { size, quantity },
  );
  return res.data;
}

export async function removeFromCart(
  product_id: string,
  size: string,
): Promise<CartResponse> {
  const res = await api.delete<CartResponse>(
    `/cart/items/${encodeURIComponent(product_id)}`,
    { params: { size } },
  );
  return res.data;
}

export async function getWallet(): Promise<WalletSummary> {
  const res = await api.get<WalletSummary>("/wallet");
  return res.data;
}

export async function listWalletTransactions(): Promise<LedgerEntry[]> {
  const res = await api.get<{ items: LedgerEntry[] }>(
    "/wallet/transactions",
  );
  return res.data.items;
}

export async function claimDemoCredit(): Promise<WalletSummary> {
  const res = await api.post<WalletSummary>("/wallet/demo-grant");
  return res.data;
}

export async function checkoutCart(
  idempotency_key: string,
): Promise<OrderRecord> {
  const res = await api.post<OrderRecord>("/orders/checkout", {
    idempotency_key,
  });
  return res.data;
}

export async function listSales(): Promise<SaleRecord[]> {
  const res = await api.get<{ items: SaleRecord[] }>("/orders/sales");
  return res.data.items;
}

export async function listOrders(): Promise<OrderRecord[]> {
  const res = await api.get<{ items: OrderRecord[] }>("/orders");
  return res.data.items;
}

export async function buyThriftListing(
  listingId: string,
): Promise<OrderRecord> {
  const res = await api.post<OrderRecord>(
    `/thrift/${encodeURIComponent(listingId)}/buy`,
  );
  return res.data;
}

export async function cancelOrder(order: OrderRecord): Promise<OrderRecord> {
  const action = order.order_type === "thrift" ? "refund" : "cancel";
  const res = await api.post<OrderRecord>(
    `/orders/${encodeURIComponent(order.id)}/${action}`,
  );
  return res.data;
}
