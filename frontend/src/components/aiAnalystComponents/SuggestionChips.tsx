import { ArrowRight, CalendarHeart, Palette, PencilLine, Shirt, SlidersHorizontal, type LucideIcon } from "lucide-react";
import type { StylistSource } from "@/lib/aiApi";

const SUGGESTIONS: Record<StylistSource, { text: string; icon: LucideIcon }[]> = {
  idea: [
    { text: "Put a red saree with a gold border on me", icon: PencilLine },
    { text: "Which colours suit my face?", icon: Palette },
    { text: "Suggest something for a wedding", icon: CalendarHeart },
    { text: "Show me in a navy suit", icon: Shirt },
  ],
  wardrobe: [
    { text: "Make me an outfit from my wardrobe", icon: Shirt },
    { text: "Something of mine for the office", icon: CalendarHeart },
    { text: "Which of my trousers should I wear?", icon: PencilLine },
    { text: "What do I own in olive?", icon: Palette },
  ],
  shop: [
    { text: "Formal dress under PKR 20000", icon: SlidersHorizontal },
    { text: "Modano exclusive prints", icon: Shirt },
    { text: "Which shop pieces are in my colours?", icon: Palette },
    { text: "Casual kurta", icon: PencilLine },
  ],
};

/** Ready-made questions: full rows beside the conversation, or a slim line above the composer. */
export default function SuggestionChips({
  source,
  slim = false,
  disabled,
  onSelect,
}: {
  source: StylistSource;
  slim?: boolean;
  disabled: boolean;
  onSelect: (text: string) => void;
}) {
  if (slim) {
    return (
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 lg:hidden">
        {SUGGESTIONS[source].map(({ text }) => (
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
      {SUGGESTIONS[source].map(({ text, icon: Icon }) => (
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
