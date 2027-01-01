"use client";

import { useEffect, useRef } from "react";
import { Sparkles } from "lucide-react";
import ChatInput from "./ChatInput";
import ChatMessage, { type Message, type Wearing } from "./ChatMessage";

interface ChatPanelProps {
  messages: Message[];
  wearing: Wearing;
  /** Where the stylist looks, shown under the title. */
  sources: React.ReactNode;
  onSend: (text: string) => void;
  onAttach: () => void;
  thinking?: boolean;
  /** Quick questions on phones, where the side column is further down. */
  children?: React.ReactNode;
}

export default function ChatPanel({ messages, wearing, sources, onSend, onAttach, thinking = false, children }: ChatPanelProps) {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Show the start of the newest message, so a long list of picks does not hide the answer.
    const list = listRef.current;
    const last = list?.querySelector<HTMLElement>("[data-message]:last-of-type");
    if (list && last) list.scrollTo({ top: last.offsetTop - list.offsetTop - 16, behavior: "smooth" });
  }, [messages.length, thinking]);

  return (
    <section
      aria-label="Conversation"
      className="flex h-[clamp(500px,calc(100svh-220px),620px)] flex-col overflow-hidden rounded-[24px] bg-surface lg:h-[clamp(560px,calc(100svh-268px),820px)]"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-5 py-4 sm:px-7">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-key text-on-key" aria-hidden>
          <Sparkles className="h-5 w-5" strokeWidth={1.4} />
        </span>
        <div>
          <h2 className="text-[17px] font-medium text-ink">Modano Stylist</h2>
          <p className="text-[14.5px] text-ink-2">Shows every idea on your own avatar</p>
        </div>
        <div className="-mx-2 min-w-0 max-w-full xl:ml-auto">{sources}</div>
      </div>

      <div ref={listRef} aria-live="polite" className="min-h-0 flex-1 space-y-7 overflow-y-auto px-5 py-6 sm:px-7">
        {messages.map((message) => (
          <div key={message.id} data-message>
            <ChatMessage message={message} wearing={wearing} />
          </div>
        ))}
        {thinking && <p className="reveal text-[15px] text-ink-2">Working on it…</p>}
      </div>
      <div className="max-h-[75%] shrink-0 space-y-3 overflow-y-auto px-4 pb-4 pt-2 sm:px-6 sm:pb-6">
        {children}
        <ChatInput onSend={onSend} onAttach={onAttach} disabled={thinking} />
      </div>
    </section>
  );
}
