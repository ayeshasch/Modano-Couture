import { Check, Landmark, Plus } from "lucide-react";

export interface PayoutMethod {
  id: string;
  bankName: string;
  accountMask: string;
  isDefault?: boolean;
}

export default function PayoutMethods({ methods }: { methods: PayoutMethod[] }) {
  return (
    <section className="rounded-2xl border border-[#e8e2d9] bg-white p-4 md:p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[13.5px] font-bold text-[#1a1a18] tracking-[-0.01em]">Payout methods</h2>
        <button className="flex items-center gap-1.5 rounded-lg border border-[#e8e2d9] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9B9690] transition-all hover:border-[#9CAF88] hover:text-[#3D5233]">
          <Plus className="h-3 w-3" />
          Add
        </button>
      </div>

      <div className="space-y-2">
        {methods.map((m) => (
          <div
            key={m.id}
            className={`flex items-center justify-between rounded-xl border px-3.5 py-3 transition-colors ${m.isDefault ? "border-[#9CAF88]/30 bg-[#f5f8f2]" : "border-[#e8e2d9] hover:border-[#d8d0c8]"
              }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${m.isDefault ? "bg-[#9CAF88]/20 text-[#3D5233]" : "bg-[#F5F2EE] text-[#9B9690]"
                }`}>
                <Landmark className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] font-semibold text-[#1a1a18] truncate">{m.bankName}</p>
                <p className="mt-0.5 text-[10px] font-medium text-[#9B9690]">···· {m.accountMask}</p>
              </div>
            </div>
            {m.isDefault && (
              <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[#3D5233] text-white">
                <Check className="h-3 w-3" />
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Next payout */}
      <div className="rounded-xl border border-dashed border-[#ddd8d0] bg-[#F7F5F1] p-4 text-center">
        <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#9B9690]">Next payout</p>
        <p className="mt-1.5 text-[22px] font-bold text-[#1a1a18] tracking-[-0.02em]">$1,250.00</p>
        <button className="mt-3 w-full rounded-xl bg-[#9CAF88] cursor-pointer py-2.5 text-[11.5px] font-bold text-white tracking-wide hover:bg-[#3D5233] transition-colors">
          Withdraw now
        </button>
      </div>
    </section>
  );
}