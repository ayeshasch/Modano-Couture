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
      <div className="mb-4 flex items-baseline justify-between border-b border-[#E2DED4] pb-2.5">
        <h2 className="font-serif text-[19px] font-medium text-[#181917]">
          Recent Activity
        </h2>
        <Link
          href="/wallet"
          className="text-[11px] font-medium text-[#5C6B52] hover:text-[#181917]"
        >
          View ledger
        </Link>
      </div>

      {loading ? (
        <p className="py-6 text-[13px] text-[#6C6D68]">Loading your activity…</p>
      ) : items.length === 0 ? (
        <div className="border-b border-[#E2DED4] py-8">
          <p className="text-[13.5px] text-[#5F605B]">
            No activity recorded yet.
          </p>
          <p className="mt-1 text-[12px] text-[#6C6D68]">
            Upload a garment in Wardrobe, save a custom design, or place an order to see your timeline here.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[#E2DED4]">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-baseline justify-between gap-4 py-3.5"
            >
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-medium text-[#181917]">
                  {item.title}
                </p>
                <p className="mt-0.5 truncate text-[12px] text-[#5F605B]">
                  {item.meta}
                </p>
              </div>
              <span className="shrink-0 text-[11.5px] text-[#6C6D68]">
                {item.time}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
