// app/ai-personal-stylist/page.tsx
"use client";

import AvatarPanel from "@/components/aiAnalystComponents/AvatarPanel";
import { Message } from "@/components/aiAnalystComponents/ChatMessage";
import ChatPanel from "@/components/aiAnalystComponents/ChatPanel";
import { api, getApiErrorMessage } from "@/config/ApiConfig";
import { useState } from "react";

const SUGGESTIONS = ["sage wrap dress", "linen blazer", "white sneakers", "cream silk top"];

const INITIAL_MESSAGES: Message[] = [
  {
    id: "welcome",
    role: "stylist",
    time: "Now",
    text: `Hi! Tell me what you're looking for — like "olive linen kurta" or "formal evening dress" — and I'll search MODANO's catalog using Gemini RAG and recommend real items.`,
  },
];

export default function AIFashionStylistPage() {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [triedOutfits, setTriedOutfits] = useState<string[]>([]);
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);

  const handleUpload = (file: File) => setPhotoUrl(URL.createObjectURL(file));

  const handleSend = async (text: string) => {
    const time = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    setMessages((p) => [...p, { id: `${Date.now()}-user`, role: "user", time, text }]);

    try {
      const res = await api.post<{
        advice: string;
        model?: string;
        items?: Array<{ name?: string; brand?: string; price_minor?: number }>;
      }>("/stylist", { message: text });

      const replyTime = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      setMessages((p) => [
        ...p,
        {
          id: `${Date.now()}-stylist`,
          role: "stylist",
          time: replyTime,
          text: res.data.advice,
        },
      ]);
      setTriedOutfits((p) => [...p, text]);
    } catch (err) {
      const replyTime = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      setMessages((p) => [
        ...p,
        {
          id: `${Date.now()}-stylist-err`,
          role: "stylist",
          time: replyTime,
          text: `Stylist error: ${getApiErrorMessage(err, "Could not reach AI stylist.")}`,
        },
      ]);
    }
  };

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-5 py-7 pb-16 sm:px-9">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[340px_1fr] md:h-[640px]">
        <AvatarPanel photoUrl={photoUrl} onUpload={handleUpload} triedOutfits={triedOutfits} />
        <ChatPanel messages={messages} suggestions={SUGGESTIONS} onSend={handleSend} />
      </div>
    </main>
  );
}
