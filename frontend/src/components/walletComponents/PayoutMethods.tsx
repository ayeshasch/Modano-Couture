import { Check, Landmark, Plus } from "lucide-react";

export interface PayoutMethod {
  id: string;
  bankName: string;
  accountMask: string;
  isDefault?: boolean;
}

export default function PayoutMethods({ methods }: { methods: PayoutMethod[] }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-4 md:p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[13.5px] font-bold text-ink tracking-[-0.01em]">Payout methods</h2>
        <button className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-[10px] font-semibold text-ink-3 transition-all hover:border-sage hover:text-ink">
          <Plus className="h-3 w-3" />
          Add
        </button>
      </div>

      <div className="space-y-2">
        {methods.map((m) => (
          <div
            key={m.id}
            className={`flex items-center justify-between rounded-xl border px-3.5 py-3 transition-colors ${m.isDefault ? "border-sage/30 bg-surface-soft" : "border-line hover:border-sage"
              }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${m.isDefault ? "bg-sage/20 text-ink" : "bg-sunken text-ink-3"
                }`}>
                <Landmark className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] font-semibold text-ink truncate">{m.bankName}</p>
                <p className="mt-0.5 text-[10px] font-medium text-ink-3">···· {m.accountMask}</p>
              </div>
            </div>
            {m.isDefault && (
              <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-fill text-white">
                <Check className="h-3 w-3" />
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Next payout */}
      <div className="rounded-xl border border-dashed border-line bg-canvas p-4 text-center">
        <p className="text-[9.5px] font-semibold text-ink-3">Next payout</p>
        <p className="mt-1.5 text-[22px] font-bold text-ink tracking-[-0.02em]">$1,250.00</p>
        <button className="mt-3 w-full rounded-full bg-sage cursor-pointer py-2.5 text-[11.5px] font-bold text-white tracking-wide hover:bg-fill transition-colors">
          Withdraw now
        </button>
      </div>
    </section>
  );
}