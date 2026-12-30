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
      <div className="mb-4 flex items-baseline justify-between border-b border-line pb-2.5">
        <h2 className="font-serif text-[24px] tracking-[-0.01em] text-ink">
          Destinations
        </h2>
        <Link
          href="/brands"
          className="text-[14px] text-moss hover:text-ink"
        >
          Explore catalog
        </Link>
      </div>

      <div className="grid grid-cols-1 divide-y divide-line sm:grid-cols-2 sm:gap-x-8 sm:divide-y-0">
        {DESTINATIONS.map((dest) => (
          <Link
            key={dest.href}
            href={dest.href}
            className="group flex items-center justify-between border-b border-line py-3.5 transition-colors hover:border-ink"
          >
            <div>
              <p className="text-[15.5px] font-medium text-ink group-hover:text-ink">
                {dest.name}
              </p>
              <p className="mt-0.5 text-[14px] text-ink-2">{dest.meta}</p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
          </Link>
        ))}
      </div>
    </section>
  );
}
