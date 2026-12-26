// components/aiAnalystComponents/ChatMessage.tsx
export interface Message {
  id: string;
  role: "stylist" | "user";
  text: string;
  time: string;
}

export default function ChatMessage({ message }: { message: Message }) {
  const isStylist = message.role === "stylist";
  return (
    <div className="flex flex-col items-start gap-1.5">
      {isStylist && (
        <span className="text-[10px] font-medium uppercase tracking-wide text-[#9B9690]">
          Stylist · {message.time}
        </span>
      )}
      <div
        className={
          isStylist
            ? "max-w-[85%] rounded-2xl rounded-tl-sm bg-[#9CAF8820] px-4 py-3 text-[13px] leading-relaxed text-[#000000]"
            : "ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-[#9CAF88] px-4 py-3 text-[13px] leading-relaxed text-white"
        }
      >
        {message.text}
      </div>
    </div>
  );
}