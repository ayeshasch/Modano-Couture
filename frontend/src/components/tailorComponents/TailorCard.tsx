// TailorCard.tsx
import type { Tailor } from "./types";

interface TailorCardProps extends Tailor {
  active: boolean;
  onClick: () => void;
}

export default function TailorCard({ name, specialty, initials, active, onClick }: TailorCardProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`
        flex-1 flex items-center gap-4 px-5 py-4 rounded-xl border text-left
        transition-all duration-200 cursor-pointer
        ${active
          ? "border-ink bg-wash shadow-[0_2px_16px_rgba(61,82,51,0.10)]"
          : "border-line bg-surface hover:border-sage/70 hover:shadow-[0_2px_8px_rgba(0,0,0,0.05)]"
        }
      `}
    >
      {/* Avatar */}
      <div className="relative shrink-0">
        <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white shadow-sm bg-wash">
          <div className="w-full h-full flex items-center justify-center text-[15px] font-bold text-ink">{initials}</div>
        </div>
      </div>

      {/* Info */}
      <div className="min-w-0">
        <p className="text-[13px] font-bold text-ink tracking-[-0.01em] leading-tight">{name}</p>
        <p className="text-[11px] text-ink-3 mt-0.5 leading-snug">{specialty}</p>
      </div>

      {/* Active indicator */}
      {active && (
        <div className="ml-auto shrink-0 w-4 h-4 rounded-full bg-fill flex items-center justify-center">
          <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
            <path d="M1.5 4L3.2 5.7L6.5 2.3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}
    </button>
  );
}