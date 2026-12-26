// OrderFooter.tsx

const IconSend = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13" />
    <polygon points="22 2 15 22 11 13 2 9 22 2" />
  </svg>
);

interface OrderFooterProps {
  blueprintInjected: boolean;
  allocatedCash: number;
  onCashChange: (val: number) => void;
  onSubmit: () => void;
  maxCash?: number;
}

export default function OrderFooter({ blueprintInjected, allocatedCash, onCashChange, onSubmit, maxCash = 50000 }: OrderFooterProps) {
  const pct = (allocatedCash / maxCash) * 100;

  return (
    <div className="space-y-4">
      {/* Blueprint + cash row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">

        {/* Blueprint pill */}
        <div className="flex items-center gap-2 bg-[#F7F5F1] border border-[#e8e2d9] rounded-xl px-4 py-3 shrink-0">
          <span className={`w-1.5 h-1.5 rounded-full ${blueprintInjected ? "bg-[#3D5233]" : "bg-[#c0b8a8]"}`} />
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#9B9690]">Blueprint</p>
            <p className={`text-[11.5px] font-bold ${blueprintInjected ? "text-[#3D5233]" : "text-[#9B9690]"}`}>
              {blueprintInjected ? "Injected" : "Not linked"}
            </p>
          </div>
        </div>

        {/* Cash slider */}
        <div className="flex-1 space-y-2 min-w-0">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9B9690]">Budget</p>
            <p className="text-[13px] font-bold text-[#1a1a18]">PKR {allocatedCash.toLocaleString()}</p>
          </div>
          <input
            type="range"
            min={1000} max={maxCash} step={500}
            value={allocatedCash}
            onChange={(e) => onCashChange(Number(e.target.value))}
            className="w-full h-[3px] appearance-none rounded-full cursor-pointer
              [&::-webkit-slider-runnable-track]:h-[3px]
              [&::-webkit-slider-runnable-track]:rounded-full
              [&::-webkit-slider-thumb]:appearance-none
              [&::-webkit-slider-thumb]:w-[14px]
              [&::-webkit-slider-thumb]:h-[14px]
              [&::-webkit-slider-thumb]:rounded-full
              [&::-webkit-slider-thumb]:bg-[#3D5233]
              [&::-webkit-slider-thumb]:border-2
              [&::-webkit-slider-thumb]:border-white
              [&::-webkit-slider-thumb]:shadow-md
              [&::-webkit-slider-thumb]:mt-[-5.5px]"
            style={{ background: `linear-gradient(to right, #3D5233 0%, #3D5233 ${pct}%, #ddd8d0 ${pct}%, #ddd8d0 100%)` }}
          />
        </div>
      </div>

      {/* Submit — full-width punch on mobile, compact + right-aligned on desktop */}
      <div className="flex md:justify-end">
        <button
          onClick={onSubmit}
          className="w-full md:w-auto flex items-center justify-center gap-2 bg-[#9CAF88] hover:bg-[#86A073] cursor-pointer text-white text-[11px] md:text-[10.5px] font-bold uppercase tracking-[0.2em] py-3.5 md:py-2.5 px-6 md:px-6 rounded-xl md:rounded-lg transition-colors duration-150 shadow-[0_4px_14px_rgba(61,82,51,0.22)] md:shadow-none"
        >
          <IconSend />
          Submit Order
        </button>
      </div>
    </div>
  );
}