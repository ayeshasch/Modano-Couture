"use client";
import { useState } from "react";

export default function ProfileStylingCTA() {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  function handleRegenerate() {
    setLoading(true);
    setTimeout(() => { setLoading(false); setDone(true); setTimeout(() => setDone(false), 3000); }, 1800);
  }

  return (
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 md:gap-6">
      <div className="flex flex-wrap gap-4 md:gap-6">
        {[
          { label: "Palette match", value: "96%" },
          { label: "Last calibrated", value: "Jun 14" },
          { label: "Season", value: "Warm Autumn" },
        ].map(({ label, value }) => (
          <div key={label}>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9B9690] mb-0.5">{label}</p>
            <p className="text-[13px] font-bold text-[#1a1a18]">{value}</p>
          </div>
        ))}
      </div>
      <button
        onClick={handleRegenerate}
        disabled={loading || done}
        className={`shrink-0 px-5 py-2.5 rounded-xl text-[11px] font-bold uppercase tracking-[0.14em] transition-all duration-200 flex items-center justify-center gap-2
          ${done ? "bg-[#3D5233] text-white" : "bg-[#1a2417] text-white hover:bg-[#3D5233]"} disabled:opacity-80`}
      >
        {loading ? (
          <><svg className="animate-spin" width="11" height="11" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="rgba(255,255,255,0.2)" strokeWidth="2.5" /><path d="M12 2a10 10 0 0110 10" stroke="white" strokeWidth="2.5" strokeLinecap="round" /></svg>Regenerating…</>
        ) : done ? "Profile updated" : "Regenerate profile"}
      </button>
    </div>
  );
}