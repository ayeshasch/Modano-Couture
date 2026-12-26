// app/ai-analyst/page.tsx
"use client";

import AvatarPanel from "@/components/aiAnalystComponents/AvatarPanel";
import { Message } from "@/components/aiAnalystComponents/ChatMessage";
import ChatPanel from "@/components/aiAnalystComponents/ChatPanel";
import { useState } from "react";

const SUGGESTIONS = ["sage wrap dress", "linen blazer", "white sneakers", "cream silk top"];

const INITIAL_MESSAGES: Message[] = [
  {
    id: "welcome", role: "stylist", time: "11:45 AM",
    text: `Hi! Upload a photo on the left, then tell me what you're looking for — like "find a sage green wrap dress" or "show me a linen blazer." I'll find it and put it on your avatar.`
  },
];

export default function AIFashionStylistPage() {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [triedOutfits, setTriedOutfits] = useState<string[]>([]);
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);

  const handleUpload = (file: File) => setPhotoUrl(URL.createObjectURL(file));

  const handleSend = (text: string) => {
    const time = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    setMessages((p) => [...p, { id: `${Date.now()}-user`, role: "user", time, text }]);
    setTimeout(() => {
      setMessages((p) => [...p, {
        id: `${Date.now()}-stylist`, role: "stylist", time,
        text: photoUrl
          ? `Looking for "${text}" — give me a moment to find options and try them on your avatar.`
          : `Got it — "${text}". Upload a photo first so I can show it on your avatar.`,
      }]);
      setTriedOutfits((p) => [...p, text]);
    }, 600);
  };

  return (
    <main className="bg-[#9CAF8820] rounded-md min-h-screen px-4 py-7 pb-16 md:px-8">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[340px_1fr] md:h-[600px]">
        <AvatarPanel photoUrl={photoUrl} onUpload={handleUpload} triedOutfits={triedOutfits} />
        <ChatPanel messages={messages} suggestions={SUGGESTIONS} onSend={handleSend} />
      </div>
    </main>
  );
}