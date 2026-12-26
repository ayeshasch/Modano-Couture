interface ActivityItem {
  iconBg: string;
  iconColor: string;
  icon: React.ReactNode;
  title: string;
  meta: string;
  time: string;
}

const ITEMS: ActivityItem[] = [
  {
    iconBg: "#9CAF8820", iconColor: "#9CAF88",
    icon: <UserIcon />,
    title: "Avatar calibration updated",
    meta: "New measurements synced · 165 cm frame",
    time: "9:14 AM",
  },
  {
    iconBg: "#9CAF8820", iconColor: "#9CAF88",
    icon: <PaletteIcon />,
    title: "Colour harmony scan complete",
    meta: "Ivory silk blouse — 94% palette match",
    time: "8:50 AM",
  },
  {
    iconBg: "#9CAF8820", iconColor: "#9CAF88",
    icon: <HeartIcon />,
    title: "3 new pieces saved to wishlist",
    meta: "Luxury Atelier Brands · couture drop",
    time: "Yesterday",
  },
  {
    iconBg: "#9CAF8820", iconColor: "#9CAF88",
    icon: <ChatIcon />,
    title: "AI Stylist — occasion advice",
    meta: '"A garden wedding in October…" · 6 outfits suggested',
    time: "Yesterday",
  },
  {
    iconBg: "#9CAF8820", iconColor: "#9CAF88",
    icon: <RefreshIcon />,
    title: "6 thrift listings expiring soon",
    meta: "Sustainable Archive · act before they go",
    time: "2 days ago",
  },
];

export default function ActivityFeed() {
  return (
    <div className="bg-white border border-black/[0.06] rounded-[20px] p-[22px]">
      <div className="flex items-center justify-between mb-[18px]">
        <span className="text-[13px] font-bold text-[#111110] tracking-[-0.01em]">Recent activity</span>
        <button className="text-[10px] font-bold tracking-[0.13em] uppercase text-[#9CAF88] hover:text-[#6A8A5A] transition-colors">
          View all
        </button>
      </div>
      <div>
        {ITEMS.map((item, i) => (
          <div
            key={i}
            className={`flex items-start gap-3 py-2.5 ${i < ITEMS.length - 1 ? "border-b border-black/[0.04]" : ""}`}
          >
            <div
              className="w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0"
              style={{ background: item.iconBg }}
            >
              <span style={{ color: item.iconColor }}>{item.icon}</span>
            </div>
            <div className="flex-1">
              <p className="text-[12px] font-semibold text-[#1a1a18] mb-0.5">{item.title}</p>
              <p className="text-[11px] text-[#9B9690]">{item.meta}</p>
            </div>
            <p className="text-[10px] text-[#C0BDB8] font-bold tracking-[0.04em] whitespace-nowrap pt-0.5">{item.time}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function UserIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" /></svg>; }
function PaletteIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><circle cx="8" cy="14" r="1" fill="currentColor" /><circle cx="12" cy="9" r="1" fill="currentColor" /><circle cx="16" cy="14" r="1" fill="currentColor" /></svg>; }
function HeartIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>; }
function ChatIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>; }
function RefreshIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" /><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" /></svg>; }
