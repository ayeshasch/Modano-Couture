// app/(dashboard)/wallet/page.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Loader2, Sparkles, Wallet } from "lucide-react";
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

  return (
    <main className="min-h-screen bg-[#FAF8F4] px-4 py-8 md:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1E1E1E] text-white">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-serif text-[30px] font-medium text-[#1E1E1E]">Wallet</h1>
              <p className="text-[12.5px] text-[#6A6A66]">
                Demo credit for the shop and thrift. It is not real money.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              void handleClaimDemo();
            }}
            disabled={claiming || loading || claimed}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E1E1E] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#333] disabled:opacity-60"
          >
            {claiming ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {claimed ? "Demo credit added" : claiming ? "Adding…" : "Add demo credit (PKR 15,000)"}
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[12.5px] text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#E7E3DC] bg-white p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9B9690]">
              Balance
            </p>
            <p className="mt-2 text-2xl font-semibold text-[#1E1E1E]">
              {loading ? "—" : formatPkr(summary?.balance_minor ?? 0)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E7E3DC] bg-white p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9B9690]">
              Money in
            </p>
            <p className="mt-2 text-2xl font-semibold text-[#5C7A4E]">
              {loading ? "—" : formatPkr(summary?.total_credits_minor ?? 0)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E7E3DC] bg-white p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9B9690]">
              Money out
            </p>
            <p className="mt-2 text-2xl font-semibold text-[#8E6A4E]">
              {loading ? "—" : formatPkr(summary?.total_debits_minor ?? 0)}
            </p>
          </div>
        </div>

        <section className="rounded-2xl border border-[#E7E3DC] bg-white p-6">
          <h2 className="mb-4 text-[14px] font-semibold text-[#1E1E1E]">
            History ({transactions.length})
          </h2>
          {loading ? (
            <p className="text-[12.5px] text-[#9B9690]">Loading…</p>
          ) : transactions.length === 0 ? (
            <p className="text-[12.5px] text-[#9B9690]">
              Nothing yet. Add your demo credit above to start shopping.
            </p>
          ) : (
            <ul className="divide-y divide-[#F0ECE4]">
              {transactions.map((tx) => (
                <li
                  key={tx.id}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full ${
                        tx.direction === "credit"
                          ? "bg-[#EEF4EB] text-[#5C7A4E]"
                          : "bg-[#FAF2EC] text-[#8E6A4E]"
                      }`}
                    >
                      {tx.direction === "credit" ? (
                        <ArrowDownLeft className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <p className="text-[13px] font-medium text-[#1E1E1E]">
                        {tx.description}
                      </p>
                      <p className="text-[11px] text-[#9B9690]">
                        {new Date(tx.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[13px] font-semibold ${
                      tx.direction === "credit"
                        ? "text-[#5C7A4E]"
                        : "text-[#1E1E1E]"
                    }`}
                  >
                    {tx.direction === "credit" ? "+" : "-"}
                    {formatPkr(tx.amount_minor)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-[#E7E3DC] bg-white p-6">
          <h2 className="mb-4 text-[14px] font-semibold text-[#1E1E1E]">
            Your orders ({orders.length})
          </h2>
          {orders.length === 0 ? (
            <p className="text-[12.5px] text-[#9B9690]">No orders yet.</p>
          ) : (
            <ul className="divide-y divide-[#F0ECE4]">
              {orders.map((ord) => (
                <li
                  key={ord.id}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <div>
                    <p className="text-[13px] font-medium text-[#1E1E1E]">
                      {ord.items.map((i) => `${i.title} ×${i.quantity}`).join(", ")}
                    </p>
                    <p className="text-[11px] text-[#9B9690]">
                      {ord.order_type === "thrift" ? "Thrift" : "Shop"} · {ord.status} · {new Date(ord.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-[13px] font-semibold text-[#1E1E1E]">{formatPkr(ord.total_minor)}</span>
                    {ord.status === "paid" && (
                      <button
                        type="button"
                        onClick={() => {
                          void handleCancel(ord);
                        }}
                        disabled={cancelling !== ""}
                        className="rounded-lg border border-[#E7E3DC] px-3 py-1.5 text-[11.5px] font-semibold text-[#6A6A66] hover:border-red-200 hover:text-red-600 disabled:opacity-60"
                      >
                        {cancelling === ord.id ? "Cancelling…" : ord.order_type === "thrift" ? "Refund" : "Cancel"}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
