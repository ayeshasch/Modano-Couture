// OrderForm.tsx

const FABRICS = ["Premium Silk Satin", "Chiffon Georgette", "Raw Silk", "Organza", "Lawn Cotton", "Velvet", "Linen Blend", "Brocade"];
const OCCASIONS = ["Wedding Festivity", "Formal Office Wear", "Casual Everyday", "Eid & Festive", "Party & Evening", "Engagement Ceremony", "Casual Brunch"];

const ChevronIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

interface OrderFormProps {
  fabric: string; onFabricChange: (v: string) => void;
  occasion: string; onOccasionChange: (v: string) => void;
  details: string; onDetailsChange: (v: string) => void;
  metrics: string;
}

export default function OrderForm({ fabric, onFabricChange, occasion, onOccasionChange, details, onDetailsChange, metrics }: OrderFormProps) {
  return (
    <div className="space-y-4">
      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9B9690]">Your request</p>

      {/* Dropdowns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {[
          { label: "Fabric", value: fabric, onChange: onFabricChange, options: FABRICS },
          { label: "Occasion", value: occasion, onChange: onOccasionChange, options: OCCASIONS },
        ].map(({ label, value, onChange, options }) => (
          <div key={label} className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9B9690]">{label}</p>
            <div className="relative">
              <select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="w-full appearance-none bg-[#F7F5F1] border border-[#e8e2d9] rounded-xl px-4 py-2.5 text-[13px] text-[#1a1a18] font-medium outline-none cursor-pointer hover:border-[#9CAF88] focus:border-[#3D5233] transition-colors"
              >
                {options.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9B9690] pointer-events-none"><ChevronIcon /></span>
            </div>
          </div>
        ))}
      </div>

      {/* Textarea */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9B9690]">What you want</p>
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#9B9690] bg-[#F5F2EE] px-2.5 py-1 rounded-lg whitespace-nowrap">{metrics}</p>
        </div>
        <textarea
          value={details}
          onChange={(e) => onDetailsChange(e.target.value)}
          placeholder="Describe your custom garment — drape style, color, neckline, embellishments..."
          aria-label="Describe the piece"
          maxLength={330}
          rows={4}
          className="w-full bg-[#F7F5F1] border border-[#e8e2d9] rounded-xl px-4 py-3.5 text-[13px] text-[#1a1a18] placeholder:text-[#c0b8b0] outline-none resize-none hover:border-[#9CAF88] focus:border-[#3D5233] transition-colors leading-relaxed"
        />
      </div>
    </div>
  );
}