// components/aiAnalystComponents/SuggestionChips.tsx
export default function SuggestionChips({ suggestions, onSelect }: { suggestions: string[]; onSelect: (s: string) => void }) {
  return (
    <div className="flex gap-2 overflow-x-auto px-5 pb-3">
      {suggestions.map((s) => (
        <button
          key={s}
          onClick={() => onSelect(s)}
          className="flex-shrink-0 rounded-full border border-[#8E9E7F]/40 bg-[#8E9E7F]/10 px-3 py-1.5 text-[11px] font-medium text-[#5C6B52] transition-colors hover:bg-[#8E9E7F]/20"
        >
          {s}
        </button>
      ))}
    </div>
  );
}