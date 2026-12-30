// components/aiAnalystComponents/SuggestionChips.tsx
export default function SuggestionChips({ suggestions, onSelect }: { suggestions: string[]; onSelect: (s: string) => void }) {
  return (
    <div className="flex gap-2 overflow-x-auto px-5 pb-3">
      {suggestions.map((s) => (
        <button
          key={s}
          onClick={() => onSelect(s)}
          className="flex-shrink-0 rounded-full border border-sage/40 bg-sage/10 px-3 py-1.5 text-[11px] font-medium text-moss transition-colors hover:bg-sage/20"
        >
          {s}
        </button>
      ))}
    </div>
  );
}