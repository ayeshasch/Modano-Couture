"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import Button, { IconButton } from "@/components/ui/Button";
import { buttonClass, linkClass } from "@/components/ui/buttonStyles";
import GarmentPicture from "@/components/ui/Garment";
import { Page, PageHeading } from "@/components/ui/Page";
import Quantity from "@/components/ui/Quantity";
import { Empty, ErrorNote, Loading, Problem } from "@/components/ui/States";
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
    <Page>
      <PageHeading label="Your selection" title="Your Cart" />

      {order && (
        <div role="status" className="reveal mb-10 rounded-[20px] bg-wash px-6 py-6 text-ink">
          <p className="text-[17px]">Order placed. {formatPkr(order.total_minor)} was paid from your wallet.</p>
          <p className="mt-1.5 text-[15px] text-ink-2">{order.items.map((i) => `${i.title} ×${i.quantity}`).join(", ")}</p>
          <div className="mt-4 flex flex-wrap gap-x-7 gap-y-2 text-[15px]">
            <Link href="/wallet" className={linkClass}>
              See your orders
            </Link>
            <Link href="/brands" className={linkClass}>
              Keep shopping
            </Link>
          </div>
        </div>
      )}
      {error && cart && <ErrorNote className="mb-7">{error}</ErrorNote>}

      {loading ? (
        <Loading>Loading your cart…</Loading>
      ) : !cart ? (
        <Problem
          onRetry={() => {
            setError("");
            setLoading(true);
            setReloadKey((key) => key + 1);
          }}
        >
          {error || "Could not load your cart."}
        </Problem>
      ) : items.length === 0 ? (
        !order && (
          <Empty
            title="Your cart is empty"
            action={
              <Link href="/brands" className={buttonClass("key")}>
                Browse the shop
              </Link>
            }
          >
            Pieces you add from the shop will wait for you here.
          </Empty>
        )
      ) : (
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start xl:gap-x-24">
          <ul className="divide-y divide-line border-y border-line">
            {items.map((item) => {
              const key = `${item.product_id}-${item.size}`;
              const busy = busyLine === key || paying;
              return (
                <li key={key} className="flex gap-5 py-6 sm:gap-7">
                  {item.image_url && (
                    <GarmentPicture src={item.image_url} alt="" className="w-[92px] shrink-0 self-start !rounded-xl sm:w-[112px]" />
                  )}
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
                    <div className="flex flex-wrap justify-between gap-x-6 gap-y-1">
                      <div className="min-w-0">
                        <p className="text-[17px] leading-snug text-ink">{item.title}</p>
                        <p className="mt-1 text-[14.5px] text-ink-2">
                          {item.brand} · {item.size === "One Size" ? item.size : `Size ${item.size}`}
                        </p>
                      </div>
                      <p className="shrink-0 text-[16px] tabular-nums text-ink">{formatPkr(item.line_total_minor)}</p>
                    </div>
                    {!item.available && (
                      <p className="text-[14.5px] text-danger">
                        {item.stock_available > 0
                          ? `Only ${item.stock_available} left. Lower the quantity to continue.`
                          : "No longer sold. Remove it to continue."}
                      </p>
                    )}
                    <div className="flex items-center justify-between">
                      <Quantity
                        name={item.title}
                        value={item.quantity}
                        max={Math.min(item.stock_available, 20)}
                        busy={busy}
                        onChange={(quantity) => {
                          void change(item, quantity);
                        }}
                      />
                      <IconButton
                        label={`Remove ${item.title}`}
                        look="remove"
                        disabled={busy}
                        onClick={() => {
                          void change(item, 0);
                        }}
                      >
                        <Trash2 className="h-[18px] w-[18px]" strokeWidth={1.5} />
                      </IconButton>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <aside aria-label="Order Summary" className="lg:sticky lg:top-24">
            <h2 className="font-serif text-[28px] italic leading-tight text-ink">Order Summary</h2>
            <dl className="mt-5 divide-y divide-line border-y border-line text-[15px] tabular-nums">
              <div className="flex justify-between py-3.5">
                <dt className="text-ink-2">Pieces</dt>
                <dd>{items.reduce((sum, item) => sum + item.quantity, 0)}</dd>
              </div>
              <div className="flex justify-between py-3.5">
                <dt className="text-ink-2">Wallet balance</dt>
                <dd>{formatPkr(balance)}</dd>
              </div>
              <div className="flex justify-between py-4 text-[19px]">
                <dt>Total</dt>
                <dd>{formatPkr(total)}</dd>
              </div>
            </dl>
            {short > 0 ? (
              <>
                <p className="mt-5 text-[15px] text-notice">You need {formatPkr(short)} more in your wallet.</p>
                <Link href="/wallet" className={buttonClass("key", "lg", "mt-4 w-full")}>
                  Open wallet
                </Link>
              </>
            ) : (
              <Button
                look="key"
                size="lg"
                className="mt-6 w-full"
                busy={paying}
                disabled={paying || blocked || Boolean(busyLine)}
                onClick={() => {
                  void pay();
                }}
              >
                {paying ? "Paying…" : "Pay with Modano wallet"}
              </Button>
            )}
            <p className="mt-4 text-[14px] text-ink-2">Demo credit only. No real money is taken.</p>
          </aside>
        </div>
      )}
    </Page>
  );
}
