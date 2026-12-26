interface MetaTagProps {
  label: string;
}

export default function MetaTag({ label }: MetaTagProps) {
  return (
    <span className="text-[9px] font-semibold tracking-[0.1em] uppercase text-[#7a7a74] bg-[#F5F2EC] border border-black/[0.06] rounded-full px-2.5 py-1">
      {label}
    </span>
  );
}
