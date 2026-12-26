"use client";

import StatCard from "@/components/dashboardComponents/StatCard";
import ActivityFeed from "@/components/dashboardComponents/ActivityFeed";
import PalettePanel from "@/components/dashboardComponents/PalettePanel";
import StyleProgress from "@/components/dashboardComponents/StyleProgress";
import StorefrontList from "@/components/dashboardComponents/StorefrontList";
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

  return (
    <main className="bg-[#9CAF8820] rounded-md min-h-screen px-4 py-5 pb-16 sm:px-8 sm:py-7">

      {/* Top bar */}
      <div className="flex items-center justify-between mb-6 sm:mb-8">
        <div>
          <h1 className="text-[18px] sm:text-[20px] font-bold text-[#000000] tracking-[-0.02em]">
            Welcome, {firstName}
          </h1>
          <p className="text-[12px] text-[#9B9690] mt-0.5">
            {today} · Your style profile is active
          </p>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-7">
        <StatCard label="Wardrobe score" value="87" sub="↑ 4 pts since last week" subColor="#9CAF88" accent="sage" />
        <StatCard label="Items curated" value="142" sub="↑ 14 new this month" subColor="#9CAF88" accent="sage" />
        <StatCard label="Palette matches" value="96%" sub="Warm Autumn · calibrated" subColor="#9CAF88" accent="sage" />
        <StatCard label="Stylist sessions" value="9" sub="3 this week" subColor="#9CAF88" accent="sage" />
      </div>

      {/* Main two-col */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-4 mb-4">
        <ActivityFeed />
        <div className="flex flex-col gap-4">
          <PalettePanel />
          <StyleProgress />
        </div>
      </div>

      {/* AI Modules
      <StudioModules /> */}

      {/* Storefronts */}
      <StorefrontList />

    </main>
  );
}
