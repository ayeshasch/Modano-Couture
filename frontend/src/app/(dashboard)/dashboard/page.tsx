"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import ActivityFeed, { type ActivityEntry } from "@/components/dashboardComponents/ActivityFeed";
import PalettePanel from "@/components/dashboardComponents/PalettePanel";
import StorefrontList from "@/components/dashboardComponents/StorefrontList";
import { formatPkr, getWallet, listOrders } from "@/lib/commerceApi";
import { listDesigns } from "@/lib/designApi";
import { listGarmentImages } from "@/lib/garmentApi";
import { getApiErrorMessage } from "@/config/ApiConfig";
import { getPalette, type PaletteResponse } from "@/lib/paletteApi";
import { getUserFirstName, useAuthStore } from "@/store/auth.store";

export default function DashboardHome() {
  const user = useAuthStore((state) => state.user);
  const firstName = getUserFirstName(user);
  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const [garmentCount, setGarmentCount] = useState(0);
  const [designCount, setDesignCount] = useState(0);
  const [walletBalance, setWalletBalance] = useState(0);
  const [palette, setPalette] = useState<PaletteResponse | null>(null);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      listGarmentImages(),
      listDesigns(),
      listOrders(),
      getWallet(),
      getPalette(),
    ])
      .then(([garments, designs, orders, wallet, pal]) => {
        if (cancelled) return;
        setGarmentCount(garments.length);
        setDesignCount(designs.length);
        setWalletBalance(wallet.balance_minor ?? 0);
        setPalette(pal);

        const entries: ActivityEntry[] = [
          ...orders.slice(0, 4).map((o) => ({
            id: `ord-${o.id}`,
            title: `Order ${o.status} (${o.order_type})`,
            meta: `${o.items.map((i) => i.title).join(", ")} · ${formatPkr(o.total_minor)}`,
            time: new Date(o.created_at).toLocaleDateString(),
          })),
          ...designs.slice(0, 4).map((d) => ({
            id: `des-${d.id}`,
            title: `Saved design: ${d.title}`,
            meta: `${d.category}${d.fabric ? ` · ${d.fabric}` : ""}`,
            time: new Date(d.created_at).toLocaleDateString(),
          })),
        ];
        setActivity(entries.slice(0, 6));
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getApiErrorMessage(err, "Could not load your overview."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-5 py-7 sm:px-9 sm:py-9">
      {/* Luminous Botanical Olive Hero */}
      <header className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#3D4A35] via-[#34402D] to-[#263020] p-6 text-[#FAF8F4] shadow-[0_12px_32px_rgba(61,74,53,0.18)] sm:p-8">
        <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8C9A6]">
              {today}
            </p>
            <h1 className="mt-2 font-serif text-[32px] font-medium tracking-[-0.01em] text-white sm:text-[40px]">
              Welcome back, {firstName}
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[#E4EAD9]/85">
              Try pieces on your own photo, find your colours and build your wardrobe.
            </p>
          </div>
          <Link
            href="/try-on"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#9CAF88] px-4 py-2.5 text-[12.5px] font-semibold text-[#1E2619] shadow-sm transition-all hover:bg-[#ACC098]"
          >
            Try clothes on
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[12.5px] text-red-700">
          {error} Refresh the page to try again.
        </p>
      )}

      {/* Crisp Porcelain Summary Strip */}
      <section className="grid grid-cols-2 divide-x divide-[#E5E0D7] rounded-2xl border border-[#E5E0D7] bg-white/95 shadow-[0_4px_20px_rgba(30,30,30,0.04)] sm:grid-cols-4">
        <div className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6A6A66]">
            Wardrobe
          </p>
          <p className="mt-1.5 font-serif text-[28px] font-semibold text-[#141413]">
            {loading || error ? "—" : garmentCount}
          </p>
        </div>
        <div className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6A6A66]">
            Saved Designs
          </p>
          <p className="mt-1.5 font-serif text-[28px] font-semibold text-[#141413]">
            {loading || error ? "—" : designCount}
          </p>
        </div>
        <div className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6A6A66]">
            Colour Season
          </p>
          <p className="mt-1.5 font-serif text-[22px] font-semibold text-[#3D4A35]">
            {loading || error ? "—" : (palette?.season ?? "Not set")}
          </p>
        </div>
        <div className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6A6A66]">
            Wallet Credit
          </p>
          <p className="mt-1.5 font-serif text-[28px] font-semibold text-[#141413]">
            {loading || error ? "—" : formatPkr(walletBalance)}
          </p>
        </div>
      </section>

      {/* Elevated Porcelain Content Panels */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl border border-[#E5E0D7] bg-white/95 p-6 shadow-[0_4px_20px_rgba(30,30,30,0.04)]">
          <ActivityFeed items={activity} loading={loading} />
        </div>
        <div className="rounded-2xl border border-[#E5E0D7] bg-white/95 p-6 shadow-[0_4px_20px_rgba(30,30,30,0.04)]">
          <PalettePanel palette={palette} loading={loading} />
        </div>
      </div>

      {/* Destinations */}
      <div className="rounded-2xl border border-[#E5E0D7] bg-white/95 p-6 shadow-[0_4px_20px_rgba(30,30,30,0.04)]">
        <StorefrontList />
      </div>
    </div>
  );
}
