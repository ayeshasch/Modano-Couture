const STORES = [
  {
    iconBg: "#9CAF8820", iconColor: "#9CAF88",
    name: "Luxury Atelier Brands",
    meta: "Eco-couture · pre-filtered for your season and sizing",
    badge: "14 new", badgeStyle: "bg-[#EAF3DE] text-[#3B6D11]",
  },
  {
    iconBg: "#9CAF8820", iconColor: "#9CAF88",
    name: "Sustainable Thrift Archive",
    meta: "Authenticated pre-loved pieces · aligned with Autumn coordinates",
    badge: "6 expiring", badgeStyle: "bg-[#FAEEDA] text-[#854F0B]",
  },
  {
    iconBg: "#9CAF8820", iconColor: "#9CAF88",
    name: "Bespoke Stitch Atelier",
    meta: "Verified regional tailors · 3 available near you",
    badge: "3 nearby", badgeStyle: "bg-[#F1EFE8] text-[#5F5E5A]",
  },
];

export default function StorefrontList() {
  return (
    <section>
      <div className="flex items-center justify-between mb-3.5">
        <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#B0ACA5]">Storefronts</span>
        <button className="text-[10px] font-bold tracking-[0.13em] uppercase text-[#9CAF88] hover:text-[#6A8A5A] transition-colors">
          Browse all
        </button>
      </div>
      <div className="bg-white border border-black/[0.06] rounded-[20px] px-5 py-[4px]">
        {STORES.map((store, i) => (
          <button
            key={store.name}
            className={`w-full flex items-center gap-3 py-3 text-left hover:opacity-70 transition-opacity ${i < STORES.length - 1 ? "border-b border-black/[0.04]" : ""}`}
          >
            <div className="w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0" style={{ background: store.iconBg }}>
              <StoreIcon name={store.name} color={store.iconColor} />
            </div>
            <div className="flex-1">
              <p className="text-[12px] font-semibold text-[#1a1a18] mb-0.5">{store.name}</p>
              <p className="text-[11px] text-[#9B9690]">{store.meta}</p>
            </div>
            <span className={`text-[9px] font-bold tracking-[0.08em] px-2 py-1 rounded-full shrink-0 ${store.badgeStyle}`}>
              {store.badge}
            </span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#C8C5C0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true"><polyline points="9 18 15 12 9 6" /></svg>
          </button>
        ))}
      </div>
    </section>
  );
}

function StoreIcon({ name, color }: { name: string; color: string }) {
  if (name.includes("Luxury")) return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>;
  if (name.includes("Thrift")) return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" /><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" /></svg>;
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="16" /><line x1="8" y1="12" x2="16" y2="12" /></svg>;
}
