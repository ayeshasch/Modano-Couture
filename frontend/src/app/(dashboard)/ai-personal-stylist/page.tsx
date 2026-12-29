// app/ai-personal-stylist/page.tsx
"use client";

import { useState } from "react";
import AvatarPanel from "@/components/aiAnalystComponents/AvatarPanel";
import type { Message } from "@/components/aiAnalystComponents/ChatMessage";
import ChatPanel from "@/components/aiAnalystComponents/ChatPanel";
import { getApiErrorMessage } from "@/config/ApiConfig";
import { askStylist } from "@/lib/aiApi";

const SUGGESTIONS = [
  "Formal dress in my colours",
  "Casual outfit under PKR 8000",
  "Modano exclusive prints",
  "Smart blazer for work",
];

const clock = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export default function AIFashionStylistPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "stylist",
      time: "now",
      text: "Tell me the occasion, colour or budget. I will pick pieces from the Modano shop, using your saved colours when you ask for them.",
    },
  ]);
  const [thinking, setThinking] = useState(false);

  const handleSend = async (text: string) => {
    if (thinking) return;
    setThinking(true);
    const add = (message: Omit<Message, "id" | "time">) =>
      setMessages((current) => [...current, { ...message, id: crypto.randomUUID(), time: clock() }]);
    add({ role: "user", text });
    try {
      const reply = await askStylist(text);
      add({ role: "stylist", text: reply.advice, items: reply.items });
    } catch (err) {
      add({ role: "stylist", text: getApiErrorMessage(err, "I could not answer that. Please try again.") });
    } finally {
      setThinking(false);
    }
  };

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-7 pb-16 sm:px-8">
      <h1 className="mb-5 font-serif text-[30px] font-medium tracking-[-0.01em] text-[#1E1E1E]">
        Personal stylist
      </h1>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[300px_1fr] lg:items-start">
        <div className="order-2 lg:order-1">
          <AvatarPanel />
        </div>
        <div className="order-1 lg:order-2">
          <ChatPanel messages={messages} suggestions={SUGGESTIONS} onSend={handleSend} thinking={thinking} />
        </div>
      </div>
    </main>
  );
}
