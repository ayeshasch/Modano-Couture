"use client";

import OrderFooter from "@/components/tailorComponents/OrderFooter";
import OrderForm from "@/components/tailorComponents/OrderForm";
import TailorSelector from "@/components/tailorComponents/TailorSelector";
import { Tailor } from "@/components/tailorComponents/types";
import { useState } from "react";

const TAILORS: Tailor[] = [
  { id: "zainab", name: "Zainab Shah", specialty: "Bridal & Heavy Formal Couture", tier: "Master Draper", rating: 4.9, initials: "ZS", avatarUrl: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=200&q=80" },
  { id: "haris", name: "Haris Murad", specialty: "Modern Blazer & Suit Stitching", tier: "Bespoke Expert", rating: 4.8, initials: "HM", avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80" },
  { id: "rameen", name: "Rameen Khan", specialty: "Fusion & Contemporary Drapes", tier: "Rising Talent", rating: 4.7, initials: "RK", avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&q=80" },
];

export default function TailorPage() {
  const [selectedTailor, setSelectedTailor] = useState(TAILORS[0].id);
  const [fabric, setFabric] = useState("Premium Silk Satin");
  const [occasion, setOccasion] = useState("Wedding Festivity");
  const [details, setDetails] = useState("Tailor a structured Sage Green cowl neck drape gown based on my virtual bust & hips metrics.");
  const [allocatedCash, setAllocatedCash] = useState(12000);

  return (
    <main className="flex-1 min-h-screen bg-[#9CAF8820]">
      <div className="px-4 py-7 md:px-8">

        <div className="bg-white border border-[#e8e2d9] rounded-2xl overflow-hidden">

          <div className="flex items-center gap-2.5 px-4 md:px-7 py-4 border-b border-[#ede8e0] flex-wrap">
            <ScissorsIcon />
            <h2 className="text-[13.5px] font-bold text-[#1a1a18] tracking-[-0.01em]">Bespoke Couture Tailors</h2>
            <span className="ml-auto hidden sm:inline text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9B9690]">Virtual Blueprint Active</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#3D5233] sm:ml-0 ml-auto" />
          </div>

          <div className="px-4 md:px-7 py-6 space-y-6">
            <TailorSelector tailors={TAILORS} selectedId={selectedTailor} onSelect={setSelectedTailor} />
            <div className="h-px bg-[#ede8e0]" />
            <OrderForm fabric={fabric} onFabricChange={setFabric} occasion={occasion} onOccasionChange={setOccasion} details={details} onDetailsChange={setDetails} metrics="H: 165  W: 68  B: 86 CM" />
            <div className="h-px bg-[#ede8e0]" />
            <OrderFooter blueprintInjected={true} allocatedCash={allocatedCash} onCashChange={setAllocatedCash} onSubmit={() => console.log("submitted")} maxCash={50000} />
          </div>
        </div>


      </div>
    </main>
  );
}

const ScissorsIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6b8a58" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" />
    <line x1="20" y1="4" x2="8.12" y2="15.88" />
    <line x1="14.47" y1="14.48" x2="20" y2="20" />
    <line x1="8.12" y1="8.12" x2="12" y2="12" />
  </svg>
);