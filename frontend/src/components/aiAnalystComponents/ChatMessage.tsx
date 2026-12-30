import Link from "next/link";
import { Sparkles } from "lucide-react";
import AddToCart from "@/components/brandsComponents/AddToCart";
import { tryOnLink, type StylistItem } from "@/lib/aiApi";
import { formatPkr } from "@/lib/commerceApi";

export interface Message {
  id: string;
  role: "stylist" | "user";
  text: string;
  time: string;
  items?: StylistItem[];
}

export default function ChatMessage({ message }: { message: Message }) {
  const isStylist = message.role === "stylist";
  return (
    <div className="flex flex-col items-start gap-1.5">
      {isStylist && <span className="text-[11px] text-ink-2">Stylist · {message.time}</span>}
      <div
        className={
          isStylist
            ? "max-w-[85%] rounded-2xl rounded-tl-sm bg-wash px-4 py-3 text-[13px] leading-relaxed text-ink"
            : "ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-fill px-4 py-3 text-[13px] leading-relaxed text-white"
        }
      >
        {message.text}
      </div>
      {message.items && message.items.length > 0 && (
        <ul className="mt-1.5 grid w-full gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {message.items.map((item) => (
            <li key={item.id} className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.image_url} alt={item.name} className="h-40 w-full bg-paper object-contain" />
              <div className="flex flex-1 flex-col gap-2 p-3">
                <div>
                  <p className="text-[12.5px] font-semibold leading-snug text-ink">{item.name}</p>
                  <p className="text-[12px] text-ink-2">{formatPkr(item.price_minor)}</p>
                  <p className="mt-1 text-[11.5px] leading-snug text-ink-2">{item.reason}</p>
                </div>
                <div className="mt-auto space-y-2">
                  <Link
                    href={tryOnLink("product", item.id)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-sage py-2 text-[12px] font-semibold text-ink hover:bg-wash"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Try on
                  </Link>
                  <AddToCart productId={item.id} name={item.name} sizes={item.sizes} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
