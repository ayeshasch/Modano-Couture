"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

const DESTINATIONS = [
  {
    href: "/brands",
    name: "Shop",
    meta: "Modano exclusive prints and sample brands",
  },
  {
    href: "/thrift",
    name: "Thrift Archive",
    meta: "Pre-loved pieces, paid with your Modano wallet",
  },
  {
    href: "/tailor",
    name: "Bespoke Stitch",
    meta: "Request a custom piece with your measurements",
  },
  {
    href: "/ai-personal-stylist",
    name: "Personal Stylist",
    meta: "Outfit picks from the shop, in your colours",
  },
];

export default function StorefrontList() {
  return (
    <section>
      <div className="mb-4 flex items-baseline justify-between border-b border-[#E2DED4] pb-2.5">
        <h2 className="font-serif text-[19px] font-medium text-[#181917]">
          Destinations
        </h2>
        <Link
          href="/brands"
          className="text-[11px] font-medium text-[#5C6B52] hover:text-[#181917]"
        >
          Explore catalog
        </Link>
      </div>

      <div className="grid grid-cols-1 divide-y divide-[#E2DED4] sm:grid-cols-2 sm:gap-x-8 sm:divide-y-0">
        {DESTINATIONS.map((dest) => (
          <Link
            key={dest.href}
            href={dest.href}
            className="group flex items-center justify-between border-b border-[#E2DED4] py-3.5 transition-colors hover:border-[#181917]"
          >
            <div>
              <p className="text-[13.5px] font-medium text-[#181917] group-hover:text-[#181917]">
                {dest.name}
              </p>
              <p className="mt-0.5 text-[12px] text-[#5F605B]">{dest.meta}</p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#6C6D68] transition-transform group-hover:translate-x-0.5 group-hover:text-[#181917]" />
          </Link>
        ))}
      </div>
    </section>
  );
}
