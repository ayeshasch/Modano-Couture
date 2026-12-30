export type StatusVariant = "active" | "pending" | "warning" | "muted";

interface StatusBadgeProps {
  label: string;
  variant?: StatusVariant;
}

const variantStyles: Record<StatusVariant, { dot: string; text: string }> = {
  active:  { dot: "bg-sage", text: "text-moss" },
  pending: { dot: "bg-[#85857E]", text: "text-ink-3" },
  warning: { dot: "bg-[#E8A84C]", text: "text-notice" },
  muted:   { dot: "bg-[#d0cdc8]", text: "text-ink-3" },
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
