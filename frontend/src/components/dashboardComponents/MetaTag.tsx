interface MetaTagProps {
  label: string;
}

export default function MetaTag({ label }: MetaTagProps) {
  return (
    <span className="text-[9px] font-semibold tracking-[0.1em] uppercase text-ink-2 bg-sunken border border-line/[0.06] rounded-full px-2.5 py-1">
      {label}
    </span>
  );
}
