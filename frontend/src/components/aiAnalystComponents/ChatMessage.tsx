import Link from "next/link";
import { Sparkles } from "lucide-react";
import ChatDesign from "./ChatDesign";
import ChatLook, { type Look } from "./ChatLook";
import AddToCart from "@/components/brandsComponents/AddToCart";
import { linkClass } from "@/components/ui/buttonStyles";
import GarmentPicture, { pictureLabel } from "@/components/ui/Garment";
import { tryOnLink, type DesignSketch, type AiImage, type StylistItem, type WardrobePick } from "@/lib/aiApi";
import { formatPkr } from "@/lib/commerceApi";

export interface Message {
  id: string;
  role: "stylist" | "user";
  text: string;
  time: string;
  items?: StylistItem[];
  design?: DesignSketch | null;
  colours?: { name: string; hex: string }[];
  wardrobe?: WardrobePick[];
  look?: Look;
}

export interface Wearing {
  avatar: AiImage | null;
  adult: boolean;
  /** `agreed` is set when they have just confirmed who is in the photo. */
  onWear: (messageId: string, piece: Look["piece"], agreed?: boolean) => void;
}

export default function ChatMessage({ message, wearing }: { message: Message; wearing: Wearing }) {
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
        {message.colours && message.colours.length > 0 && (
          <ul aria-label="Colours that suit you" className="mt-4 flex flex-wrap gap-x-5 gap-y-2.5 text-[14px] text-ink-2">
            {message.colours.map((colour) => (
              <li key={colour.hex} className="flex items-center gap-2">
                <span className="h-6 w-6 rounded-md ring-1 ring-inset ring-black/10" style={{ background: colour.hex }} />
                {colour.name}
              </li>
            ))}
          </ul>
        )}
        {message.wardrobe && message.wardrobe.length > 0 && (
          <ul aria-label="From your wardrobe" className="mt-5 grid max-w-[560px] grid-cols-2 gap-x-5 gap-y-6 sm:grid-cols-3">
            {message.wardrobe.map((piece) => (
              <li key={piece.id}>
                <GarmentPicture src={piece.image_url} alt={piece.title} cover />
                <p className="mt-3 text-[15.5px] leading-snug text-ink">{piece.title}</p>
                <p className="mt-1 text-[14px] leading-relaxed text-ink-2">{piece.reason}</p>
                <button
                  type="button"
                  disabled={!wearing.avatar || !wearing.adult || message.look?.busy}
                  onClick={() => wearing.onWear(message.id, { garment_source: "wardrobe", garment_id: piece.id })}
                  className={`mt-1 min-h-10 cursor-pointer text-[14.5px] disabled:cursor-default disabled:opacity-50 ${linkClass}`}
                >
                  See it on me
                </button>
              </li>
            ))}
          </ul>
        )}
        {message.look && (
          <ChatLook
            look={message.look}
            avatar={wearing.avatar}
            adult={wearing.adult}
            onAgree={() => message.look && wearing.onWear(message.id, message.look.piece, true)}
            onWear={() => message.look && wearing.onWear(message.id, message.look.piece)}
          />
        )}
        {message.design && <ChatDesign design={message.design} />}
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
