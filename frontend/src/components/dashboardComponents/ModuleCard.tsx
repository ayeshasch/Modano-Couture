import StatusBadge, { type StatusVariant } from "./StatusBadge";
import MetaTag from "./MetaTag";

interface ModuleCardProps {
  iconBg: string;
  iconColor: string;
  icon: string;
  title: string;
  description: string;
  tags: readonly string[];
  status: { label: string; variant?: StatusVariant };
  ctaLabel?: string;
  onClick?: () => void;
}

export default function ModuleCard({ iconBg, iconColor, title, description, tags, status, ctaLabel = "Launch studio", onClick }: ModuleCardProps) {
  return (
    <button
      onClick={onClick}
      className="
        group relative w-full text-left bg-white rounded-[20px]
        border border-black/[0.06] p-5 flex flex-col overflow-hidden cursor-pointer
        transition-all duration-200 ease-out
        hover:-translate-y-[2px] hover:border-[#9CAF88]/30
        hover:shadow-[0_8px_28px_rgba(0,0,0,0.06)]
        focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#9CAF88]
      "
    >
      <span className="absolute top-0 left-0 right-0 h-[2px] bg-[#9CAF88] opacity-0 group-hover:opacity-100 transition-opacity duration-200" aria-hidden="true" />

      <div className="flex items-start justify-between mb-3.5">
        <div className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0" style={{ background: iconBg }}>
          <CardIcon name={title} color={iconColor} />
        </div>
        <StatusBadge label={status.label} variant={status.variant} />
      </div>

      <h3 className="text-[14px] font-bold text-[#111110] leading-snug tracking-[-0.01em] mb-1.5">{title}</h3>
      <p className="text-[11.5px] text-[#8C8880] leading-[1.65] mb-3.5 flex-1">{description}</p>
      <div className="flex flex-wrap gap-1.5 mb-3.5">
        {tags.map((tag) => <MetaTag key={tag} label={tag} />)}
      </div>
      <div className="flex items-center justify-between pt-3 border-t border-black/[0.05]">
        <span className="text-[9px] font-bold tracking-[0.13em] uppercase text-[#4A4A47] group-hover:text-[#5A7245] transition-colors duration-200">
          {ctaLabel}
        </span>
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[#CCC] group-hover:text-[#9CAF88] group-hover:translate-x-[2px] group-hover:-translate-y-[2px] transition-all duration-200" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
      </div>
    </button>
  );
}

function CardIcon({ name, color }: { name: string; color: string }) {
  if (name.includes("Avatar")) return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>;
  if (name.includes("Colour")) return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="8" height="8" rx="2"/><rect x="14" y="2" width="8" height="8" rx="2"/><rect x="2" y="14" width="8" height="8" rx="2"/><rect x="14" y="14" width="8" height="8" rx="2"/></svg>;
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>;
}
