"use client";

import Link from "next/link";

export interface ActivityEntry {
  id: string;
  title: string;
  meta: string;
  time: string;
  href?: string;
}

export default function ActivityFeed({
  items,
  loading,
}: {
  items: ActivityEntry[];
  loading: boolean;
}) {
  return (
    <section>
      <div className="mb-4 flex items-baseline justify-between border-b border-line pb-2.5">
        <h2 className="font-serif text-[24px] tracking-[-0.01em] text-ink">
          Recent Activity
        </h2>
        <Link
          href="/wallet"
          className="text-[14px] text-moss hover:text-ink"
        >
          View ledger
        </Link>
      </div>

      {loading ? (
        <p className="py-6 text-[15px] text-ink-3">Loading your activity…</p>
      ) : items.length === 0 ? (
        <div className="py-5">
          <p className="text-[15.5px] text-ink-2">
            No activity recorded yet.
          </p>
          <p className="mt-1 text-[14px] text-ink-3">
            Upload a garment in Wardrobe, save a custom design, or place an order to see your timeline here.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-baseline justify-between gap-4 py-3.5"
            >
              <div className="min-w-0">
                <p className="truncate text-[15.5px] font-medium text-ink">
                  {item.title}
                </p>
                <p className="mt-0.5 truncate text-[14px] text-ink-2">
                  {item.meta}
                </p>
              </div>
              <span className="shrink-0 text-[13.5px] text-ink-3">
                {item.time}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
