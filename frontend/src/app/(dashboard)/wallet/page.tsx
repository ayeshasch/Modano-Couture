// app/(dashboard)/wallet/page.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import { Page, PageHeading, SectionTitle } from "@/components/ui/Page";
import { ErrorNote, Loading, Problem } from "@/components/ui/States";
import { getApiErrorMessage } from "@/config/ApiConfig";
import {
  cancelOrder,
  claimDemoCredit,
  formatPkr,
  getWallet,
  listOrders,
  listWalletTransactions,
  type LedgerEntry,
  type OrderRecord,
  type WalletSummary,
} from "@/lib/commerceApi";

export default function WalletPage() {
  const [summary, setSummary] = useState<WalletSummary | null>(null);
  const [transactions, setTransactions] = useState<LedgerEntry[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState("");

  const [cancelling, setCancelling] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getWallet(), listWalletTransactions(), listOrders()])
      .then(([wallet, entries, placed]) => {
        if (cancelled) return;
        setSummary(wallet);
        setTransactions(entries);
        setOrders(placed);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getApiErrorMessage(err, "Could not load your wallet."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  async function handleCancel(order: OrderRecord) {
    setCancelling(order.id);
    setError("");
    try {
      await cancelOrder(order);
      reload();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not cancel this order."));
    } finally {
      setCancelling("");
    }
  }

  const claimed = transactions.some((entry) => entry.reference_type === "demo_grant");

  async function handleClaimDemo() {
    setClaiming(true);
    setError("");
    try {
      await claimDemoCredit();
      reload();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not claim demo credit."));
    } finally {
      setClaiming(false);
    }
  }

  const when = (date: string) =>
    new Date(date).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <Page>
      <PageHeading label="Your account" title="Wallet" intro="Demo credit for the shop and thrift. It is not real money." />

      {loading ? (
        <Loading>Loading your wallet…</Loading>
      ) : !summary ? (
        <Problem
          onRetry={() => {
            setError("");
            setLoading(true);
            reload();
          }}
        >
          {error || "Could not load your wallet."}
        </Problem>
      ) : (
        <div className="page-in">
          {error && <ErrorNote className="mb-7">{error}</ErrorNote>}
          <section
            aria-label="Balance"
            className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6 border-y border-line py-8 tabular-nums"
          >
            <div>
              <p className="text-[15px] text-ink-2">Balance</p>
              <p className="mt-1.5 text-[clamp(2.25rem,4.4vw,3.5rem)] font-light leading-none tracking-[-0.02em] text-ink">
                {formatPkr(summary.balance_minor)}
              </p>
            </div>
            <dl className="flex gap-12 text-[15px]">
              <div>
                <dt className="text-ink-2">Money in</dt>
                <dd className="mt-1 text-[19px] text-ink">{formatPkr(summary.total_credits_minor)}</dd>
              </div>
              <div>
                <dt className="text-ink-2">Money out</dt>
                <dd className="mt-1 text-[19px] text-ink">{formatPkr(summary.total_debits_minor)}</dd>
              </div>
            </dl>
            <Button
              look={claimed ? "outline" : "key"}
              busy={claiming}
              disabled={claiming || claimed}
              onClick={() => {
                void handleClaimDemo();
              }}
            >
              {claimed ? "Demo credit added" : claiming ? "Adding…" : "Add demo credit (PKR 15,000)"}
            </Button>
          </section>

          <div className="mt-12 grid gap-x-20 gap-y-14 xl:grid-cols-2">
            <section aria-label="Your orders">
              <SectionTitle plain note={orders.length > 0 && `${orders.length} so far`}>
                Your orders
              </SectionTitle>
              {orders.length === 0 ? (
                <p className="border-t border-line py-5 text-[15px] text-ink-2">No orders yet.</p>
              ) : (
                <ul className="divide-y divide-line border-y border-line">
                  {orders.map((ord) => (
                    <li key={ord.id} className="flex items-center justify-between gap-5 py-4">
                      <div className="min-w-0">
                        <p className="text-[15.5px] leading-snug text-ink">
                          {ord.items.map((i) => `${i.title} ×${i.quantity}`).join(", ")}
                        </p>
                        <p className="mt-1 text-[14px] text-ink-2">
                          {ord.order_type === "thrift" ? "Thrift" : "Shop"} · {ord.status} · {when(ord.created_at)}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center sm:gap-4">
                        <span className="text-[15.5px] tabular-nums text-ink">{formatPkr(ord.total_minor)}</span>
                        {ord.status === "paid" && (
                          <Button
                            look="outline"
                            size="sm"
                            busy={cancelling === ord.id}
                            disabled={cancelling !== ""}
                            onClick={() => {
                              void handleCancel(ord);
                            }}
                          >
                            {cancelling === ord.id ? "Cancelling…" : ord.order_type === "thrift" ? "Refund" : "Cancel"}
                          </Button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-label="History">
              <SectionTitle plain note={transactions.length > 0 && `${transactions.length} ${transactions.length === 1 ? "entry" : "entries"}`}>
                History
              </SectionTitle>
              {transactions.length === 0 ? (
                <p className="border-t border-line py-5 text-[15px] text-ink-2">
                  Nothing yet. Add your demo credit to start shopping.
                </p>
              ) : (
                <ul className="divide-y divide-line border-y border-line">
                  {transactions.map((tx) => (
                    <li key={tx.id} className="flex items-center justify-between gap-5 py-4">
                      <div className="min-w-0">
                        <p className="text-[15.5px] leading-snug text-ink">{tx.description}</p>
                        <p className="mt-1 text-[14px] text-ink-2">{when(tx.created_at)}</p>
                      </div>
                      <span className={`shrink-0 text-[15.5px] tabular-nums ${tx.direction === "credit" ? "text-moss" : "text-ink"}`}>
                        {tx.direction === "credit" ? "+" : "−"}
                        {formatPkr(tx.amount_minor)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </Page>
  );
}
