import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

export interface Transaction {
  id: string;
  name: string;
  date: string;
  amount: string;
  currency: string;
  type: "credit" | "debit";
  status: "completed" | "pending" | "failed";
}

const statusConfig: Record<Transaction["status"], { label: string; className: string }> = {
  completed: { label: "Settled", className: "text-ink bg-sage/15" },
  pending: { label: "Pending", className: "text-ink-3 bg-sunken" },
  failed: { label: "Failed", className: "text-danger bg-danger-wash" },
};

export default function TransactionRow({ tx }: { tx: Transaction }) {
  const isCredit = tx.type === "credit";
  const status = statusConfig[tx.status];

  return (
    <div className="flex items-center justify-between gap-2 py-3.5 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-line">
      <div className="flex items-center gap-3 min-w-0">
        <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${isCredit ? "bg-sage/15 text-ink" : "bg-sunken text-ink-3"
          }`}>
          {isCredit ? <ArrowDownLeft className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
        </span>
        <div className="min-w-0">
          <p className="text-[12.5px] font-medium text-ink truncate max-w-[120px] md:max-w-none">{tx.name}</p>
          <p className="mt-0.5 text-[10px] font-medium text-ink-3 truncate max-w-[120px] md:max-w-none">{tx.date}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-4 flex-shrink-0">
        <span className={`rounded-lg px-2 md:px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-widest ${status.className}`}>
          {status.label}
        </span>
        <p className={`w-16 md:w-20 text-right text-[13px] font-semibold tabular-nums ${isCredit ? "text-ink" : "text-ink"}`}>
          {isCredit ? "+" : "−"}{tx.currency}{tx.amount}
        </p>
      </div>
    </div>
  );
}