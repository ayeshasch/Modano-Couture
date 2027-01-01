"use client";

import { useState } from "react";
import { ImagePlus, SendHorizontal } from "lucide-react";

export default function ChatInput({
  onSend,
  onAttach,
  disabled = false,
}: {
  onSend: (text: string) => void;
  /** Opens the chooser for a picture of clothes. */
  onAttach: () => void;
  disabled?: boolean;
}) {
  const [value, setValue] = useState("");

  return (
    <form
      className="flex items-center gap-2 rounded-full border border-line bg-canvas p-1.5 transition-[border-color,box-shadow] duration-200 focus-within:border-moss focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--sage)_24%,transparent)]"
      onSubmit={(event) => {
        event.preventDefault();
        const text = value.trim();
        if (!text || disabled) return;
        onSend(text);
        setValue("");
      }}
    >
      <button
        type="button"
        aria-label="Attach a picture of clothes"
        title="Attach a picture of clothes"
        disabled={disabled}
        onClick={onAttach}
        className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-moss transition-colors duration-300 hover:bg-wash disabled:cursor-not-allowed disabled:opacity-50"
      >
        <ImagePlus className="h-5 w-5" strokeWidth={1.5} />
      </button>
      <input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="What are you dressing for?"
        aria-label="Message to the stylist"
        maxLength={300}
        className="min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-3"
      />
      <button
        type="submit"
        aria-label="Send message"
        disabled={disabled}
        className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-key text-on-key transition-colors duration-300 hover:bg-key-hover disabled:cursor-not-allowed disabled:opacity-50"
      >
        <SendHorizontal className="h-[18px] w-[18px]" strokeWidth={1.6} />
      </button>
    </form>
  );
}
