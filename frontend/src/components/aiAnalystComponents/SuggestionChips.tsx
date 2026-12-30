import { ArrowRight, Briefcase, Palette, Shirt, SlidersHorizontal } from "lucide-react";

const SUGGESTIONS = [
  { text: "Formal dress in my colours", icon: Palette },
  { text: "Casual outfit under PKR 8000", icon: SlidersHorizontal },
  { text: "Modano exclusive prints", icon: Shirt },
  { text: "Smart blazer for work", icon: Briefcase },
];

/** Ready-made questions: full rows beside the conversation, or a slim line above the composer. */
export default function SuggestionChips({
  slim = false,
  disabled,
  onSelect,
}: {
  slim?: boolean;
  disabled: boolean;
  onSelect: (text: string) => void;
}) {
  if (slim) {
    return (
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 lg:hidden">
        {SUGGESTIONS.map(({ text }) => (
          <button
            key={text}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(text)}
            className="min-h-10 shrink-0 cursor-pointer rounded-full bg-wash px-4 text-[14px] text-ink disabled:opacity-60"
          >
            {text}
          </button>
        ))}
      </div>
    );
  }
  return (
    <ul className="space-y-2.5">
      {SUGGESTIONS.map(({ text, icon: Icon }) => (
        <li key={text}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onSelect(text)}
            className="group flex min-h-[52px] w-full cursor-pointer items-center gap-4 rounded-full bg-wash px-5 text-left text-[15px] text-ink transition-colors duration-300 hover:bg-sage/30 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Icon className="h-[18px] w-[18px] shrink-0 text-moss" strokeWidth={1.5} aria-hidden />
            <span className="flex-1">{text}</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-500 ease-settle group-hover:translate-x-1" strokeWidth={1.5} aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}
