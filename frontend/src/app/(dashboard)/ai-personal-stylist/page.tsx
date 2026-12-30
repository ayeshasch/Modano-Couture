// app/ai-personal-stylist/page.tsx
"use client";

import { useState } from "react";
import AvatarPanel from "@/components/aiAnalystComponents/AvatarPanel";
import type { Message } from "@/components/aiAnalystComponents/ChatMessage";
import ChatPanel from "@/components/aiAnalystComponents/ChatPanel";
import SuggestionChips from "@/components/aiAnalystComponents/SuggestionChips";
import { Page, PageHeading, SectionTitle } from "@/components/ui/Page";
import { getApiErrorMessage } from "@/config/ApiConfig";
import { askStylist } from "@/lib/aiApi";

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

  const ask = (text: string) => {
    void handleSend(text);
  };

  return (
    <Page className="!pb-10">
      <PageHeading
        sweep
        label="Your style companion"
        title="Personal Stylist"
        intro="Outfit ideas and picks from the shop, tailored to you."
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-10 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start xl:grid-cols-[360px_minmax(0,1fr)]">
        <div className="lg:order-2">
          <ChatPanel messages={messages} onSend={ask} thinking={thinking}>
            {messages.length === 1 && <SuggestionChips slim disabled={thinking} onSelect={ask} />}
          </ChatPanel>
        </div>
        <div className="space-y-9">
          <AvatarPanel />
          <section aria-label="Try these" className="hidden lg:block">
            <SectionTitle>Try these</SectionTitle>
            <SuggestionChips disabled={thinking} onSelect={ask} />
          </section>
        </div>
      </div>
    </Page>
  );
}
