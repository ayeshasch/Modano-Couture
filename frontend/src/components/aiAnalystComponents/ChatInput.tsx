// components/aiAnalystComponents/ChatInput.tsx
"use client";

import { useState } from "react";
import { Mic, Send } from "lucide-react";

export default function ChatInput({ onSend }: { onSend: (text: string) => void }) {
  const [value, setValue] = useState("");
  const submit = () => {
    const t = value.trim();
    if (!t) return;
    onSend(t);
    setValue("");
  };

  return (
    <div className="flex items-center gap-3 px-5 py-4">
      <button aria-label="Voice input" className="flex h-8 w-8 flex-shrink-0 items-center justify-center text-[#9B9690] hover:text-[#5C7A4E]">
        <Mic className="h-4 w-4" />
      </button>
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="Type your styling request..."
        className="flex-1 bg-transparent text-[13px] text-[#000000] placeholder:text-[#9B9690] focus:outline-none"
      />
      <button
        onClick={submit}
        aria-label="Send message"
        className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#9CAF88] text-white transition-colors hover:bg-[#86A073]"
      >
        <Send className="h-4 w-4" />
      </button>
    </div>
  );
}