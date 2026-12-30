"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Minus, Plus, ShoppingBag, Trash2, Wallet } from "lucide-react";
import { getApiErrorMessage } from "@/config/ApiConfig";
import {
  checkoutCart,
  formatPkr,
  getCart,
  getWallet,
  removeFromCart,
  setCartQuantity,
  type CartItemView,
  type CartResponse,
  type OrderRecord,
} from "@/lib/commerceApi";
import { useCartStore } from "@/store/cart.store";

export default function CartPage() {
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyLine, setBusyLine] = useState("");
  const [paying, setPaying] = useState(false);
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const setFromCart = useCartStore((store) => store.setFromCart);
  // The same key is reused when a payment is retried, so nobody is charged twice.
  const paymentKey = useRef("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([getCart(), getWallet()])
      .then(([loaded, wallet]) => {
        if (cancelled) return;
        setCart(loaded);
        setFromCart(loaded);
        setBalance(wallet.balance_minor);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getApiErrorMessage(err, "Could not load your cart."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey, setFromCart]);

  async function change(item: CartItemView, quantity: number) {
    setBusyLine(`${item.product_id}-${item.size}`);
    setError("");
    try {
      const next =
        quantity < 1
          ? await removeFromCart(item.product_id, item.size)
          : await setCartQuantity(item.product_id, item.size, quantity);
      setCart(next);
      setFromCart(next);
      paymentKey.current = "";
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not change your cart."));
    } finally {
      setBusyLine("");
    }
  }

  async function pay() {
    if (paying) return;
    setPaying(true);
    setError("");
    paymentKey.current ||= crypto.randomUUID();
    try {
      const placed = await checkoutCart(paymentKey.current);
      paymentKey.current = "";
      setOrder(placed);
      setReloadKey((key) => key + 1);
    } catch (err) {
      setError(getApiErrorMessage(err, "The payment did not go through."));
    } finally {
      setPaying(false);
    }
  }

  const items = cart?.items ?? [];
  const total = cart?.subtotal_minor ?? 0;
  const short = total - balance;
  const blocked = items.some((item) => !item.available);

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-7 pb-16 sm:px-8">
      <h1 className="mb-6 font-serif text-[30px] font-medium tracking-[-0.01em] text-ink">Your cart</h1>

      {order && (
        <div role="status" className="mb-5 flex items-start gap-3 rounded-2xl border border-sage/50 bg-wash p-5 text-[13px] text-ink">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Order placed. {formatPkr(order.total_minor)} was paid from your wallet.</p>
            <p className="mt-1">{order.items.map((i) => `${i.title} ×${i.quantity}`).join(", ")}</p>
            <Link href="/wallet" className="mt-2 inline-block font-semibold underline">
              See your orders
            </Link>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="mb-5 rounded-xl border border-danger-line bg-danger-wash px-4 py-3 text-[12.5px] text-danger">
          {error}
        </p>
      )}

      {loading ? (
        <p className="flex items-center gap-2.5 py-10 text-[13px] text-ink-2">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading your cart…
        </p>
      ) : !cart ? (
        <button
          type="button"
          onClick={() => {
            setError("");
            setLoading(true);
            setReloadKey((key) => key + 1);
          }}
          className="rounded-lg border border-line bg-surface px-4 py-2 text-[12.5px] font-semibold"
        >
          Try again
        </button>
      ) : items.length === 0 ? (
        !order && (
          <div className="rounded-2xl border border-line bg-surface py-16 text-center">
            <ShoppingBag className="mx-auto h-8 w-8 text-ink-3" />
            <p className="mt-3 text-[14px] font-semibold text-ink">Your cart is empty</p>
            <Link
              href="/brands"
              className="mt-4 inline-block rounded-full bg-fill px-5 py-2.5 text-[12.5px] font-semibold text-white hover:bg-fill-hover"
            >
              Browse the shop
            </Link>
          </div>
        )
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1fr_320px] lg:items-start">
          <ul className="divide-y divide-line rounded-2xl border border-line bg-surface px-5">
            {items.map((item) => {
              const key = `${item.product_id}-${item.size}`;
              const busy = busyLine === key || paying;
              return (
                <li key={key} className="flex gap-4 py-4">
                  {item.image_url && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={item.image_url} alt="" className="h-28 w-24 rounded-lg bg-paper object-contain" />
                  )}
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-ink">{item.title}</p>
                        <p className="text-[12px] text-ink-2">
                          {item.brand} · Size {item.size}
                        </p>
                      </div>
                      <p className="shrink-0 text-[14px] font-semibold">{formatPkr(item.line_total_minor)}</p>
                    </div>
                    {!item.available && (
                      <p className="mt-1 text-[12px] text-danger">
                        {item.stock_available > 0
                          ? `Only ${item.stock_available} left. Lower the quantity to continue.`
                          : "No longer sold. Remove it to continue."}
                      </p>
                    )}
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center rounded-lg border border-line">
                        <button
                          type="button"
                          aria-label={`One less ${item.title}`}
                          disabled={busy || item.quantity <= 1}
                          onClick={() => {
                            void change(item, item.quantity - 1);
                          }}
                          className="p-2 disabled:opacity-40"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-[13px] font-semibold">{item.quantity}</span>
                        <button
                          type="button"
                          aria-label={`One more ${item.title}`}
                          disabled={busy || item.quantity >= Math.min(item.stock_available, 20)}
                          onClick={() => {
                            void change(item, item.quantity + 1);
                          }}
                          className="p-2 disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${item.title}`}
                        disabled={busy}
                        onClick={() => {
                          void change(item, 0);
                        }}
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-ink-2 hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <aside className="rounded-2xl border border-line bg-surface p-5 lg:sticky lg:top-20">
            <dl className="space-y-2.5 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-ink-2">Wallet balance</dt>
                <dd>{formatPkr(balance)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2.5 text-[16px] font-semibold">
                <dt>Total</dt>
                <dd>{formatPkr(total)}</dd>
              </div>
            </dl>
            {short > 0 ? (
              <>
                <p className="mt-4 text-[12.5px] text-notice">You need {formatPkr(short)} more in your wallet.</p>
                <Link
                  href="/wallet"
                  className="mt-3 block rounded-full bg-fill py-3 text-center text-[13px] font-semibold text-white hover:bg-fill-hover"
                >
                  Open wallet
                </Link>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  void pay();
                }}
                disabled={paying || blocked || Boolean(busyLine)}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-fill py-3 text-[13px] font-semibold text-white hover:bg-fill-hover disabled:bg-sage/60"
              >
                {paying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wallet className="h-4 w-4" />}
                {paying ? "Paying…" : "Pay with Modano wallet"}
              </button>
            )}
            <p className="mt-3 text-[11.5px] text-ink-2">Demo credit only. No real money is taken.</p>
          </aside>
        </div>
      )}
    </main>
  );
}
