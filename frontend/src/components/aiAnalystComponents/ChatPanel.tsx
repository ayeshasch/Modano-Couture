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
}

export default function ChatPanel({ messages, suggestions, onSend }: ChatPanelProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <section className="flex flex-col rounded-2xl border border-[#E7E3DC] bg-white h-[480px] md:h-[600px] overflow-hidden">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-[#E7E3DC] bg-[#9CAF88]/10">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#9CAF88] text-white">
          <Sparkles className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <h2 className="text-[14px] font-bold text-[#000000]">Your AI Stylist</h2>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#9CAF88]" />
            <span className="text-[11px] text-[#9B9690]">Online</span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 px-5 py-5 min-h-0">
        {messages.map((m) => <ChatMessage key={m.id} message={m} />)}
        <div ref={bottomRef} />
      </div>
      <SuggestionChips suggestions={suggestions} onSelect={onSend} />
      <div className="border-t border-[#E7E3DC]">
        <ChatInput onSend={onSend} />
      </div>
    </section>
  );
}