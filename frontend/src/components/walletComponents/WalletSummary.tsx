import { ArrowDownToLine, ArrowUpRight, TrendingUp } from "lucide-react";

interface WalletSummaryProps {
  balance: string;
  currency: string;
  pendingIn: string;
  pendingOut: string;
}

export default function WalletSummary({ balance, currency, pendingIn, pendingOut }: WalletSummaryProps) {
  return (
    <section className="relative overflow-hidden rounded-2xl bg-[#9CAF88] p-4 md:p-6 text-white">
      {/* Subtle glow */}
      <div className="pointer-events-none absolute right-0 top-0 h-56 w-56 rounded-full bg-[#3D5233]/20 blur-3xl" />

      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white">Available balance</p>
            <p className="mt-2 text-[28px] md:text-[38px] font-bold leading-none tracking-[-0.03em] text-white">
              <span className="text-[15px] md:text-[20px] text-white mr-0.5">{currency}</span>{balance}
            </p>
            <div className="mt-2 flex items-center gap-1.5 text-[#9CAF88]">
              <TrendingUp className="h-3 w-3" />
              <span className="text-[11px] font-semibold tracking-wide">+18.4% this month</span>
            </div>
          </div>

          <div className="flex gap-2 mt-1">
            <button className="flex items-center gap-1.5 rounded-xl bg-[#3D5233] hover:bg-[#4a6340] px-3 md:px-4 py-2 text-[11.5px] font-semibold text-white transition-colors">
              <ArrowDownToLine className="h-3.5 w-3.5" />
              Add funds
            </button>
            <button className="flex items-center gap-1.5 rounded-xl border border-white/15 px-3 md:px-4 py-2 text-[11.5px] text-white/80 hover:border-white/30 hover:text-white transition-colors">
              <ArrowUpRight className="h-3.5 w-3.5" />
              Withdraw
            </button>
          </div>
        </div>
        {/* Pending row */}
        <div className="mt-5 grid grid-cols-2 divide-x divide-white/10 border-t border-white/10 pt-4">
          <div className="pr-3 md:pr-5">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-white/80">Pending in</p>
            <p className="mt-1 text-[15px] font-semibold text-[#9CAF88]">+{currency}{pendingIn}</p>
          </div>
          <div className="pl-3 md:pl-5">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-white/80">Pending out</p>
            <p className="mt-1 text-[15px] font-semibold text-white/80">−{currency}{pendingOut}</p>
          </div>
        </div>
      </div>
    </section>
  );
}