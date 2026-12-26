// TailorSelector.tsx
import TailorCard from "./TailorCard";
import type { Tailor } from "./types";

interface TailorSelectorProps {
  tailors: Tailor[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export default function TailorSelector({ tailors, selectedId, onSelect }: TailorSelectorProps) {
  return (
    <div className="space-y-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9B9690]">Choose Your Tailor</p>
      <div className="flex flex-col gap-2.5 md:flex-row">
        {tailors.map((tailor) => (
          <TailorCard key={tailor.id} {...tailor} active={selectedId === tailor.id} onClick={() => onSelect(tailor.id)} />
        ))}
      </div>
    </div>
  );
}