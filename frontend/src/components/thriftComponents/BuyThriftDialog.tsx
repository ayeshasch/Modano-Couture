"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import { buttonClass, linkClass } from "@/components/ui/buttonStyles";
import Dialog from "@/components/ui/Dialog";
import { ErrorNote } from "@/components/ui/States";
import { getApiErrorMessage } from "@/config/ApiConfig";
import { buyThriftListing, formatPkr, getWallet } from "@/lib/commerceApi";
import { conditionLabel, type ThriftListing } from "@/lib/thriftApi";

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
    <Dialog label={`Buy ${listing.title}`} onClose={onClose} locked={paying}>
      {done ? (
        <div role="status">
          <h2 className="font-serif text-[30px] italic leading-tight">It is yours</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{listing.title} was paid from your Modano wallet.</p>
          <div className="mt-7 grid grid-cols-2 gap-3">
            <Button look="outline" onClick={onClose}>
              Keep browsing
            </Button>
            <Link href="/wallet" className={buttonClass("key")}>
              See my orders
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="flex gap-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={listing.image_url} alt="" className="h-28 w-[90px] shrink-0 rounded-xl bg-paper object-contain dark:brightness-[0.93]" />
            <div className="min-w-0">
              <h2 className="text-[18px] leading-snug">{listing.title}</h2>
              <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-2">
                Size {listing.size}, {conditionLabel(listing.condition).toLowerCase()}
                <br />
                Sold by {listing.seller_name}
              </p>
            </div>
          </div>
          <dl className="mt-6 divide-y divide-line border-y border-line text-[15px] tabular-nums">
            <div className="flex justify-between py-3">
              <dt className="text-ink-2">Wallet balance</dt>
              <dd>{balance === null ? "…" : formatPkr(balance)}</dd>
            </div>
            <div className="flex justify-between py-3 text-[17px]">
              <dt>Price</dt>
              <dd>{formatPkr(listing.price_minor)}</dd>
            </div>
          </dl>
          {error && <ErrorNote className="mt-4">{error}</ErrorNote>}
          {balance !== null && !enough && (
            <p className="mt-4 text-[15px] text-notice">
              There is not enough credit in your wallet.{" "}
              <Link href="/wallet" className={linkClass}>
                Open wallet
              </Link>
            </p>
          )}
          <div className="mt-6 grid grid-cols-[1fr_1.6fr] gap-3">
            <Button look="outline" onClick={onClose} disabled={paying}>
              Cancel
            </Button>
            <Button
              look="key"
              busy={paying}
              disabled={!enough || paying}
              onClick={() => {
                void pay();
              }}
            >
              Pay with wallet
            </Button>
          </div>
        </>
      )}
    </Dialog>
  );
}
