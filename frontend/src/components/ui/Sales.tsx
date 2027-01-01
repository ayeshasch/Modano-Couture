"use client";

import { useEffect, useState } from "react";
import { SectionTitle } from "@/components/ui/Page";
import { formatPkr, listSales, type SaleRecord } from "@/lib/commerceApi";

/** What the member has sold, in the shop and the thrift store. Hidden until something sells. */
export default function Sales() {
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listSales()
      .then((found) => {
        if (!cancelled) setSales(found);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (failed) return <p className="mb-10 text-[15px] text-ink-2">Your sales could not be loaded. Refresh to try again.</p>;
  if (sales.length === 0) return null;
  return (
    <section aria-label="Your sales" className="mb-12">
      <SectionTitle note={`${sales.length} ${sales.length === 1 ? "order" : "orders"}`}>Your sales</SectionTitle>
      <ul className="divide-y divide-line border-y border-line">
        {sales.map((sale) => (
          <li key={sale.id} className="flex items-center justify-between gap-5 py-4">
            <div className="min-w-0">
              <p className="text-[15.5px] leading-snug text-ink">
                {sale.items.map((item) => `${item.title}, size ${item.size} ×${item.quantity}`).join(", ")}
              </p>
              <p className="mt-1 text-[14px] text-ink-2">
                {sale.order_type === "thrift" ? "Thrift" : "Shop"} ·{" "}
                {sale.status === "paid" ? "paid into your wallet" : "returned to the buyer"} ·{" "}
                {new Date(sale.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
            <span className={`shrink-0 text-[15.5px] tabular-nums ${sale.status === "paid" ? "text-moss" : "text-ink-2 line-through"}`}>
              {formatPkr(sale.total_minor)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
