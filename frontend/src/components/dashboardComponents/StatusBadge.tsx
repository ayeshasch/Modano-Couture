export type StatusVariant = "active" | "pending" | "warning" | "muted";

interface StatusBadgeProps {
  label: string;
  variant?: StatusVariant;
}

const variantStyles: Record<StatusVariant, { dot: string; text: string }> = {
  active:  { dot: "bg-[#9CAF88]", text: "text-[#6a8a5a]" },
  pending: { dot: "bg-[#b0aca5]", text: "text-[#9a9a94]" },
  warning: { dot: "bg-[#E8A84C]", text: "text-[#a87a34]" },
  muted:   { dot: "bg-[#d0cdc8]", text: "text-[#b0aca5]" },
};

export default function StatusBadge({ label, variant = "active" }: StatusBadgeProps) {
  const styles = variantStyles[variant];
  return (
    <div className="flex items-center gap-1.5">
      <span className={`w-1.5 h-1.5 rounded-full ${styles.dot}`} />
      <span className={`text-[9px] font-semibold tracking-[0.12em] uppercase ${styles.text}`}>
        {label}
      </span>
    </div>
  );
}
