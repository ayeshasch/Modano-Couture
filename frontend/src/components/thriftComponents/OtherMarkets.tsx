"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Chip } from "@/components/ui/Segmented";
import { Field, Input } from "@/components/ui/Field";
import { SectionTitle } from "@/components/ui/Page";

const NEAR = [
  {
    name: "Google",
    note: "Second-hand results from many shops at once",
    link: (q: string) => `https://www.google.com/search?q=${encodeURIComponent(`second hand ${q} Pakistan`)}`,
  },
  {
    name: "OLX Pakistan",
    note: "People selling near you",
    link: (q: string) => `https://www.olx.com.pk/items/q-${encodeURIComponent(q.replace(/\s+/g, "-"))}`,
  },
  {
    name: "SWAG KICKS",
    note: "Pre-loved branded shoes and some clothes",
    link: (q: string) => `https://www.swag-kicks.com/search?q=${encodeURIComponent(q)}`,
  },
];
const ABROAD = [
  {
    name: "eBay",
    note: "Used clothes from many countries",
    link: (q: string) => `https://www.ebay.com/sch/11450/i.html?_nkw=${encodeURIComponent(q)}&LH_ItemCondition=3000`,
  },
  {
    name: "Vestiaire Collective",
    note: "Pre-owned designer brands",
    link: (q: string) => `https://www.vestiairecollective.com/search/?q=${encodeURIComponent(q)}`,
  },
  {
    name: "Vinted",
    note: "Everyday clothes sold by other people",
    link: (q: string) => `https://www.vinted.com/catalog?search_text=${encodeURIComponent(q)}`,
  },
];
const IDEAS = ["Denim jacket", "Silk saree", "Wool coat", "Leather bag"];

/** Takes the same search to other second-hand shops. Their pieces are never copied into Modano. */
export default function OtherMarkets({ initial = "" }: { initial?: string }) {
  const [text, setText] = useState(initial);
  const words = text.trim().toLowerCase();

  const group = (title: string, shops: typeof NEAR) => (
    <section aria-label={title}>
      <SectionTitle>{title}</SectionTitle>
      <ul className="divide-y divide-line border-y border-line">
        {shops.map((shop) => {
          const body = (
            <>
              <span className="flex-1">
                <span className="block text-[17px] text-ink">{shop.name}</span>
                <span className="mt-0.5 block text-[14.5px] text-ink-2">{shop.note}</span>
              </span>
              <ArrowUpRight className="h-5 w-5 shrink-0 text-moss" strokeWidth={1.5} aria-hidden />
            </>
          );
          return (
            <li key={shop.name}>
              {words ? (
                <a
                  href={shop.link(words)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[72px] items-center gap-4 py-3.5 transition-colors hover:bg-wash"
                >
                  {body}
                  <span className="sr-only">Opens in a new tab</span>
                </a>
              ) : (
                <div className="flex min-h-[72px] items-center gap-4 py-3.5 opacity-55">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );

  return (
    <div className="page-in">
      <div className="max-w-[640px]">
        <Field label="What are you looking for?" htmlFor="other-markets">
          <Input
            id="other-markets"
            type="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Denim jacket"
            maxLength={80}
          />
        </Field>
        <div className="mt-3 flex flex-wrap gap-2">
          {IDEAS.map((idea) => (
            <Chip key={idea} active={words === idea.toLowerCase()} onClick={() => setText(idea)}>
              {idea}
            </Chip>
          ))}
        </div>
      </div>
      <div className="mt-10 grid gap-x-14 gap-y-10 lg:grid-cols-2">
        {group("In Pakistan", NEAR)}
        {group("From abroad", ABROAD)}
      </div>
      <p className="mt-8 max-w-[80ch] text-[14px] leading-relaxed text-ink-2">
        These are separate shops with their own prices, payment and delivery. Modano is not connected to them, and your
        wallet works only here. Check that a shop abroad delivers to you.
      </p>
    </div>
  );
}
