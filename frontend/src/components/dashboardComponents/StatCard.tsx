type Accent = "sage" | "amber" | "blue" | "purple";

interface StatCardProps {
  label: string;
  value: string;
  sub?: string;
  subColor?: "green" | "red" | string;
  accent: Accent;
}

const accentBorder: Record<Accent, string> = {
  sage: "after:bg-[#9CAF88]",
  amber: "after:bg-[#E8A84C]",
  blue: "after:bg-[#5BA3C9]",
  purple: "after:bg-[#9B6FD4]",
};

export default function StatCard({ label, value, sub, subColor, accent }: StatCardProps) {
  return (
    <div
      className={`
        relative bg-white border border-black/[0.06] rounded-2xl px-5 py-[18px] overflow-hidden
        after:content-[''] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[3px] after:rounded-b-2xl
        ${accentBorder[accent]}
      `}
    >
      <p className="text-[10px] font-bold tracking-[0.13em] uppercase text-[#B0ACA5] mb-2.5">{label}</p>
      <p className="text-[26px] font-bold text-[#111110] tracking-[-0.03em] leading-none">{value}</p>
      {sub && (
        <p className="text-[11px] text-[#9B9690] mt-1.5">
          {subColor === "green" && <span className="text-[#7A9267]">{sub.split(" ").slice(0, 2).join(" ")}</span>}
          {subColor === "red" && <span className="text-[#C0503A]">{sub.split(" ").slice(0, 2).join(" ")}</span>}
          {subColor ? " " + sub.split(" ").slice(2).join(" ") : sub}
        </p>
      )}
    </div>
  );
}
