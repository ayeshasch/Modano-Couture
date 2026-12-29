"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

const DESTINATIONS = [
  {
    href: "/brands",
    name: "Atelier Catalog",
    meta: "Browse curated brands and seller-published garments",
  },
  {
    href: "/thrift",
    name: "Thrift Archive",
    meta: "Pre-loved couture pieces and community listings",
  },
  {
    href: "/tailor",
    name: "Bespoke Stitch",
    meta: "Submit custom tailoring requests with measurements",
  },
  {
    href: "/ai-personal-stylist",
    name: "Personal Stylist",
    meta: "AI-assisted outfit pairing grounded in the catalog",
  },
];

export default function StorefrontList() {
  return (
    <section>
      <div className="mb-4 flex items-baseline justify-between border-b border-[#E7E3DC] pb-2.5">
        <h2 className="font-serif text-[19px] font-medium text-[#1E1E1E]">
          Destinations
        </h2>
        <Link
          href="/brands"
          className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#5C7A4E] hover:text-[#3D4A35]"
        >
          Explore catalog
        </Link>
      </div>

      <div className="grid grid-cols-1 divide-y divide-[#E7E3DC] sm:grid-cols-2 sm:gap-x-8 sm:divide-y-0">
        {DESTINATIONS.map((dest) => (
          <Link
            key={dest.href}
            href={dest.href}
            className="group flex items-center justify-between border-b border-[#E7E3DC] py-3.5 transition-colors hover:border-[#3D4A35]"
          >
            <div>
              <p className="text-[13.5px] font-medium text-[#1E1E1E] group-hover:text-[#3D4A35]">
                {dest.name}
              </p>
              <p className="mt-0.5 text-[12px] text-[#6A6A66]">{dest.meta}</p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#9B9690] transition-transform group-hover:translate-x-0.5 group-hover:text-[#3D4A35]" />
          </Link>
        ))}
      </div>
    </section>
  );
}
