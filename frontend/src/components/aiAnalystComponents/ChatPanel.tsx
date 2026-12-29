// components/aiAnalystComponents/ChatPanel.tsx
"use client";

import { useEffect, useRef } from "react";
import { Message } from "./ChatMessage";
import ChatMessage from "./ChatMessage";
import SuggestionChips from "./SuggestionChips";
import ChatInput from "./ChatInput";
import { Sparkles } from "lucide-react";

interface ChatPanelProps {
  messages: Message[];
  suggestions: string[];
  onSend: (text: string) => void;
  thinking?: boolean;
}

export default function ChatPanel({ messages, suggestions, onSend, thinking = false }: ChatPanelProps) {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Show the start of the newest message, so a long list of picks does not hide the answer.
    const list = listRef.current;
    const last = list?.querySelector<HTMLElement>("[data-message]:last-of-type");
    if (list && last) list.scrollTo({ top: last.offsetTop - list.offsetTop - 16, behavior: "smooth" });
  }, [messages, thinking]);

  return (
    <section className="flex flex-col rounded-2xl border border-[#E7E3DC] bg-white h-[560px] md:h-[680px] overflow-hidden">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-[#E7E3DC] bg-[#9CAF88]/10">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#9CAF88] text-white">
          <Sparkles className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <h2 className="text-[14px] font-bold text-[#000000]">Modano stylist</h2>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-[11.5px] text-[#6A6A66]">Picks from the pieces in the shop</span>
          </div>
        </div>
      </div>

      <div ref={listRef} className="flex-1 overflow-y-auto space-y-4 px-5 py-5 min-h-0">
        {messages.map((m) => (
          <div key={m.id} data-message>
            <ChatMessage message={m} />
          </div>
        ))}
        {thinking && <p className="text-[12.5px] text-[#6A6A66]">Looking through the shop…</p>}
      </div>
      <SuggestionChips suggestions={suggestions} onSelect={onSend} />
      <div className="border-t border-[#E7E3DC]">
        <ChatInput onSend={onSend} disabled={thinking} />
      </div>
    </section>
  );
}