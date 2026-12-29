import { Pause, Play } from "lucide-react";

export default function FilmButton({ playing, onToggle }: { playing: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={playing ? "Pause the moving pictures" : "Play the moving pictures"}
      className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#0F110F]/55 text-[#F7F5F0] backdrop-blur-sm transition-colors hover:bg-[#0F110F]/80"
    >
      {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
    </button>
  );
}
