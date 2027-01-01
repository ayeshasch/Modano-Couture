"use client";

import { useEffect, useState } from "react";
import { Bookmark, Leaf, Wallet } from "lucide-react";
import ActivityFeed, { type ActivityEntry } from "@/components/dashboardComponents/ActivityFeed";
import InfoStrip from "@/components/dashboardComponents/InfoStrip";
import PalettePanel from "@/components/dashboardComponents/PalettePanel";
import StudioHero from "@/components/dashboardComponents/StudioHero";
import Welcome from "@/components/dashboardComponents/Welcome";
import Hanger from "@/components/layout/Hanger";
import StorefrontList from "@/components/dashboardComponents/StorefrontList";
import { formatPkr, getWallet, listOrders, listSales } from "@/lib/commerceApi";
import { listDesigns } from "@/lib/designApi";
import { listGarmentImages } from "@/lib/garmentApi";
import { getApiErrorMessage } from "@/config/ApiConfig";
import { getPalette, type PaletteResponse } from "@/lib/paletteApi";
import { getUserFirstName, useAuthStore } from "@/store/auth.store";

export default function DashboardHome() {
  const user = useAuthStore((state) => state.user);
  const firstName = getUserFirstName(user);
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
      listSales(),
    ])
      .then(([garments, designs, orders, wallet, pal, sales]) => {
        if (cancelled) return;
        setGarmentCount(garments.length);
        setDesignCount(designs.length);
        setWalletBalance(wallet.balance_minor ?? 0);
        setPalette(pal);

        const entries: (ActivityEntry & { at: string })[] = [
          ...sales.slice(0, 4).map((sale) => ({
            id: `sale-${sale.id}`,
            title: sale.status === "paid" ? "You sold a piece" : "A sale was returned",
            meta: `${sale.items.map((i) => i.title).join(", ")} · ${formatPkr(sale.total_minor)}`,
            time: new Date(sale.created_at).toLocaleDateString(),
            at: sale.created_at,
          })),
          ...orders.slice(0, 4).map((o) => ({
            id: `ord-${o.id}`,
            title: `Order ${o.status} (${o.order_type})`,
            meta: `${o.items.map((i) => i.title).join(", ")} · ${formatPkr(o.total_minor)}`,
            time: new Date(o.created_at).toLocaleDateString(),
            at: o.created_at,
          })),
          ...designs.slice(0, 4).map((d) => ({
            id: `des-${d.id}`,
            title: `Saved design: ${d.title}`,
            meta: `${d.category}${d.fabric ? ` · ${d.fabric}` : ""}`,
            time: new Date(d.created_at).toLocaleDateString(),
            at: d.created_at,
          })),
        ];
        entries.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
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

  const ready = !loading && !error;
  const facts = [
    { label: "Wardrobe", icon: Hanger, value: ready ? String(garmentCount) : "—" },
    { label: "Saved Designs", icon: Bookmark, value: ready ? String(designCount) : "—" },
    { label: "Colour Season", icon: Leaf, value: ready ? (palette?.season ?? "Not set") : "—" },
    { label: "Wallet Credit", icon: Wallet, value: ready ? formatPkr(walletBalance) : "—" },
  ];

  return (
    <div className="mx-auto max-w-[1560px] px-4 pb-16 pt-3 sm:px-6 md:px-8 md:pt-4 lg:pl-12 lg:pr-8">
      <Welcome name={firstName} />
      <div className="mt-[clamp(1.25rem,3.4svh,2rem)]">
        <StudioHero />
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-danger-line bg-danger-wash px-4 py-3 text-[14px] text-danger">
          {error} Refresh the page to try again.
        </p>
      )}

      <div className="mt-4">
        <InfoStrip facts={facts} />
      </div>

      <div className="mt-12 grid grid-cols-1 gap-x-16 gap-y-12 lg:grid-cols-[1.4fr_1fr]">
        <ActivityFeed items={activity} loading={loading} />
        <PalettePanel palette={palette} loading={loading} />
      </div>
      <div className="mt-12">
        <StorefrontList />
      </div>
    </div>
  );
}
