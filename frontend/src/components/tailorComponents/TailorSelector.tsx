import { Check } from "lucide-react";
import type { Tailor } from "./types";

export default function TailorSelector({
  tailors,
  selectedId,
  onSelect,
}: {
  tailors: Tailor[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div role="group" aria-label="Tailors" className="space-y-2">
      {tailors.map((tailor) => {
        const active = tailor.id === selectedId;
        return (
          <button
            key={tailor.id}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(tailor.id)}
            className={`flex w-full cursor-pointer items-center gap-4 rounded-2xl px-4 py-4 text-left transition-colors duration-300 ${
              active ? "bg-wash" : "hover:bg-sunken/70"
            }`}
          >
            <span
              aria-hidden
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full font-serif text-[19px] italic transition-colors duration-300 ${
                active ? "bg-key text-on-key" : "bg-sunken text-ink-2"
              }`}
            >
              {tailor.initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16.5px] text-ink">{tailor.name}</span>
              <span className="mt-0.5 block text-[14.5px] leading-snug text-ink-2">{tailor.specialty}</span>
            </span>
            {active && <Check className="h-[18px] w-[18px] shrink-0 text-moss" strokeWidth={1.7} aria-hidden />}
          </button>
        );
      })}
    </div>
  );
}
