// app/ai-personal-stylist/page.tsx
"use client";

import { useEffect, useState } from "react";
import AvatarPanel from "@/components/aiAnalystComponents/AvatarPanel";
import type { Look } from "@/components/aiAnalystComponents/ChatLook";
import type { Message } from "@/components/aiAnalystComponents/ChatMessage";
import ChatPanel from "@/components/aiAnalystComponents/ChatPanel";
import SuggestionChips from "@/components/aiAnalystComponents/SuggestionChips";
import { useAddGarment } from "@/components/studio/AddGarment";
import { Page, PageHeading, SectionTitle } from "@/components/ui/Page";
import Segmented from "@/components/ui/Segmented";
import { getApiErrorMessage } from "@/config/ApiConfig";
import {
  askStylist,
  createTryOn,
  getAiStatus,
  listAiImages,
  savedAvatar,
  type AiImage,
  type StylistSource,
} from "@/lib/aiApi";

const clock = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export default function AIFashionStylistPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "stylist",
      time: "now",
      text: "Ask for any piece, colour or occasion and I will show it on you. It does not have to be in a shop. You can also attach a photo of clothes, even on a model. Choose My wardrobe and I will use only the clothes you own.",
    },
  ]);
  const [thinking, setThinking] = useState(false);
  const [source, setSource] = useState<StylistSource>("idea");
  const [avatar, setAvatar] = useState<AiImage | null>(null);
  const [adult, setAdult] = useState(false);
  const [newest, setNewest] = useState<AiImage | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listAiImages("avatar"), getAiStatus()])
      .then(([items, status]) => {
        if (!cancelled) setAvatar(savedAvatar(items, status.tryon_live));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  /** Puts a piece on the saved avatar and shows it inside that message. */
  const wear = async (messageId: string, piece: Look["piece"], agreed = adult) => {
    if (!avatar || !agreed) return;
    setAdult(true);
    const show = (look: Look) =>
      setMessages((current) => current.map((m) => (m.id === messageId ? { ...m, look } : m)));
    show({ piece, busy: true });
    try {
      const picture = await createTryOn({ avatar_id: avatar.id, ...piece, adult_confirmed: agreed });
      show({ piece, picture });
      setNewest(picture);
    } catch (err) {
      show({ piece, error: getApiErrorMessage(err, "Could not show it on you. Please try again.") });
    }
  };

  const add = (message: Omit<Message, "id" | "time">) => {
    const id = crypto.randomUUID();
    setMessages((current) => [...current, { ...message, id, time: clock() }]);
    return id;
  };

  /** A photo of clothes, also of a model wearing them, goes straight onto the member. */
  const adder = useAddGarment({
    action: "Show it on me",
    onSaved: (saved, note) => {
      const title = saved.title || "This piece";
      add({ role: "user", text: saved.title ? `Show me wearing this: ${title}` : "Show me wearing this" });
      const piece: Look["piece"] = { garment_source: "wardrobe", garment_id: saved.id };
      const id = add({
        role: "stylist",
        text: note || "I saved this piece in your wardrobe.",
        wardrobe: [
          {
            id: saved.id,
            title,
            image_url: saved.url,
            reason: saved.is_separated ? "Separated from your photo by AI" : "From your photo",
          },
        ],
        look: { piece },
      });
      void wear(id, piece);
    },
  });

  const handleSend = async (text: string) => {
    if (thinking) return;
    setThinking(true);
    add({ role: "user", text });
    try {
      const reply = await askStylist(text, source);
      const first = reply.wardrobe[0];
      const piece: Look["piece"] | null = first
        ? { garment_source: "wardrobe", garment_id: first.id }
        : reply.idea
          ? { garment_source: "idea", idea: reply.idea }
          : null;
      const id = add({
        role: "stylist",
        text: reply.advice,
        items: reply.items,
        design: reply.design,
        colours: reply.colours,
        wardrobe: reply.wardrobe,
        look: piece ? { piece } : undefined,
      });
      if (piece && reply.show_on_me) void wear(id, piece);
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
        intro="Describe anything and see it on yourself, or style the clothes you already own."
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-10 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start xl:grid-cols-[360px_minmax(0,1fr)]">
        <div className="lg:order-2">
          <ChatPanel
            messages={messages}
            onSend={ask}
            onAttach={adder.open}
            thinking={thinking}
            wearing={{
              avatar,
              adult,
              onWear: (id, piece, agreed) => {
                void wear(id, piece, agreed);
              },
            }}
            sources={
              <Segmented
                small
                label="Where the stylist looks"
                options={[
                  { id: "idea", label: "Any idea" },
                  { id: "wardrobe", label: "My wardrobe" },
                  { id: "shop", label: "The shop" },
                ]}
                value={source}
                onChange={setSource}
              />
            }
          >
            {adder.panel}
            {messages.length === 1 && <SuggestionChips source={source} slim disabled={thinking} onSelect={ask} />}
          </ChatPanel>
        </div>
        <div className="space-y-9">
          <AvatarPanel newest={newest} />
          <section aria-label="Try these" className="hidden lg:block">
            <SectionTitle>Try these</SectionTitle>
            <SuggestionChips source={source} disabled={thinking} onSelect={ask} />
          </section>
        </div>
      </div>
    </Page>
  );
}
