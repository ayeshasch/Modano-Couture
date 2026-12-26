// TailorCard.tsx
import type { Tailor } from "./types";

interface TailorCardProps extends Tailor {
  active: boolean;
  onClick: () => void;
}

export default function TailorCard({ name, specialty, tier, rating, avatarUrl, initials, active, onClick }: TailorCardProps) {
  return (
    <button
      onClick={onClick}
      className={`
        flex-1 flex items-center gap-4 px-5 py-4 rounded-xl border text-left
        transition-all duration-200 cursor-pointer
        ${active
          ? "border-[#3D5233] bg-[#f8fbf6] shadow-[0_2px_16px_rgba(61,82,51,0.10)]"
          : "border-[#e8e2d9] bg-white hover:border-[#9CAF88]/70 hover:shadow-[0_2px_8px_rgba(0,0,0,0.05)]"
        }
      `}
    >
      {/* Avatar */}
      <div className="relative shrink-0">
        <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white shadow-sm bg-[#edf2e8]">
          {avatarUrl ? (
            <img src={avatarUrl} alt={name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[15px] font-bold text-[#3D5233]">{initials}</div>
          )}
        </div>
        <span className="absolute -bottom-1 -right-1 bg-[#3D5233] text-white text-[8.5px] font-bold px-1.5 py-0.5 rounded-full shadow-sm whitespace-nowrap">
          {rating}★
        </span>
      </div>

      {/* Info */}
      <div className="min-w-0">
        <p className="text-[13px] font-bold text-[#1a1a18] tracking-[-0.01em] leading-tight">{name}</p>
        <p className="text-[11px] text-[#9B9690] mt-0.5 leading-snug">{specialty}</p>
        <span className="inline-block mt-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-[#3D5233] border border-[#c8d8c0] px-2 py-0.5 rounded-full bg-[#f5f8f2]">
          {tier}
        </span>
      </div>

      {/* Active indicator */}
      {active && (
        <div className="ml-auto shrink-0 w-4 h-4 rounded-full bg-[#3D5233] flex items-center justify-center">
          <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
            <path d="M1.5 4L3.2 5.7L6.5 2.3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}
    </button>
  );
}