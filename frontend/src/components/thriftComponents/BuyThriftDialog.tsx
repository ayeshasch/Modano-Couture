"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Wallet } from "lucide-react";
import { getApiErrorMessage } from "@/config/ApiConfig";
import { buyThriftListing, formatPkr, getWallet } from "@/lib/commerceApi";
import type { ThriftListing } from "@/lib/thriftApi";

export default function BuyThriftDialog({
  listing,
  onClose,
  onBought,
}: {
  listing: ThriftListing;
  onClose: () => void;
  onBought: () => void;
}) {
  const [balance, setBalance] = useState<number | null>(null);
  const [paying, setPaying] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getWallet()
      .then((wallet) => {
        if (!cancelled) setBalance(wallet.balance_minor);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getApiErrorMessage(err, "Could not read your wallet."));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !paying) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, paying]);

  async function pay() {
    setPaying(true);
    setError("");
    try {
      await buyThriftListing(listing.id);
      setDone(true);
      onBought();
    } catch (err) {
      setError(getApiErrorMessage(err, "The payment did not go through."));
    } finally {
      setPaying(false);
    }
  }

  const enough = balance !== null && balance >= listing.price_minor;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4">
      <div role="dialog" aria-modal="true" aria-label={`Buy ${listing.title}`} className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        {done ? (
          <div className="text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-[#5C6B52]" />
            <h2 className="mt-3 text-[16px] font-semibold">It is yours</h2>
            <p className="mt-1 text-[13px] text-[#5F605B]">
              {listing.title} was paid from your Modano wallet.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button type="button" onClick={onClose} className="rounded-xl border border-[#E2DED4] py-2.5 text-[12.5px] font-semibold">
                Keep browsing
              </button>
              <Link href="/wallet" className="rounded-full bg-[#181917] py-2.5 text-[12.5px] font-semibold text-white">
                See my orders
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="flex gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={listing.image_url} alt="" className="h-24 w-20 rounded-lg bg-[#F1EEE6] object-contain" />
              <div>
                <h2 className="text-[15px] font-semibold leading-snug">{listing.title}</h2>
                <p className="mt-0.5 text-[12px] text-[#5F605B]">
                  Size {listing.size} · {listing.seller_name}
                </p>
              </div>
            </div>
            <dl className="mt-5 space-y-2 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-[#5F605B]">Wallet balance</dt>
                <dd>{balance === null ? "…" : formatPkr(balance)}</dd>
              </div>
              <div className="flex justify-between text-[15px] font-semibold">
                <dt>Price</dt>
                <dd>{formatPkr(listing.price_minor)}</dd>
              </div>
            </dl>
            {error && (
              <p role="alert" className="mt-3 text-[12px] text-red-600">
                {error}
              </p>
            )}
            {balance !== null && !enough && (
              <p className="mt-3 text-[12.5px] text-[#8E4B2E]">
                Not enough credit.{" "}
                <Link href="/wallet" className="font-semibold underline">
                  Open wallet
                </Link>
              </p>
            )}
            <div className="mt-5 grid grid-cols-[1fr_1.6fr] gap-2">
              <button type="button" onClick={onClose} disabled={paying} className="rounded-xl border border-[#E2DED4] py-2.5 text-[12.5px] font-semibold">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  void pay();
                }}
                disabled={!enough || paying}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#181917] py-2.5 text-[12.5px] font-semibold text-white disabled:bg-[#B9BFB0]"
              >
                {paying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wallet className="h-4 w-4" />}
                Pay with wallet
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
