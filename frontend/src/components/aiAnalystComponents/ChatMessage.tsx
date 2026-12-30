import Link from "next/link";
import { Sparkles } from "lucide-react";
import AddToCart from "@/components/brandsComponents/AddToCart";
import GarmentPicture, { pictureLabel } from "@/components/ui/Garment";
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
  if (message.role === "user") {
    return (
      <div className="reveal flex flex-col items-end">
        <p className="max-w-[80%] rounded-[20px] rounded-br-md bg-fill px-5 py-3 text-[16px] leading-relaxed text-white">{message.text}</p>
        <span className="mt-1.5 text-[13px] text-ink-3">{message.time}</span>
      </div>
    );
  }
  return (
    <div className="reveal flex items-start gap-3.5">
      <span className="mt-1 hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-wash text-moss sm:flex" aria-hidden>
        <Sparkles className="h-4 w-4" strokeWidth={1.5} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="w-fit max-w-[68ch] rounded-[20px] rounded-tl-md bg-wash px-5 py-3.5 text-[16px] leading-relaxed text-ink">{message.text}</p>
        <span className="mt-1.5 block text-[13px] text-ink-3">{message.time === "now" ? "Now" : message.time}</span>
        {message.items && message.items.length > 0 && (
          <ul className="mt-5 grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
            {message.items.map((item) => (
              <li key={item.id} className="flex flex-col">
                <GarmentPicture src={item.image_url} alt={item.name}>
                  <Link
                    href={tryOnLink("product", item.id)}
                    className={`absolute bottom-3 right-3 inline-flex min-h-9 items-center px-3.5 transition-colors hover:bg-white ${pictureLabel}`}
                  >
                    Try on
                  </Link>
                </GarmentPicture>
                <p className="mt-3 text-[15.5px] leading-snug text-ink">{item.name}</p>
                <p className="mt-0.5 text-[15px] text-ink-2">{formatPkr(item.price_minor)}</p>
                <p className="mb-4 mt-1.5 text-[14px] leading-relaxed text-ink-2">{item.reason}</p>
                <div className="mt-auto">
                  <AddToCart productId={item.id} name={item.name} sizes={item.sizes} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
