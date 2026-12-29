// components/aiAnalystComponents/ChatInput.tsx
"use client";

import { useState } from "react";
import { Send } from "lucide-react";

export default function ChatInput({
  onSend,
  disabled = false,
}: {
  onSend: (text: string) => void;
  disabled?: boolean;
}) {
  const [value, setValue] = useState("");
  const submit = () => {
    const t = value.trim();
    if (!t || disabled) return;
    onSend(t);
    setValue("");
  };

  return (
    <div className="flex items-center gap-3 px-5 py-4">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="What are you dressing for?"
        aria-label="Message to the stylist"
        maxLength={300}
        className="flex-1 bg-transparent text-[13px] text-[#000000] placeholder:text-[#9B9690] focus:outline-none"
      />
      <button
        onClick={submit}
        aria-label="Send message"
        disabled={disabled}
        className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#3D4A35] text-white transition-colors hover:bg-[#2f3a29] disabled:opacity-50"
      >
        <Send className="h-4 w-4" />
      </button>
    </div>
  );
}