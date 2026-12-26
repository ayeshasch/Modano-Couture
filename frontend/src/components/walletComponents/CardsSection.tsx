import { Plus } from "lucide-react";
import PaymentCard, { CardData } from "./PaymentCard";

export default function CardsSection({ cards }: { cards: CardData[] }) {
  return (
    <section className="rounded-2xl border border-[#e8e2d9] bg-white p-4 md:p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-[13.5px] font-bold text-[#1a1a18] tracking-[-0.01em]">Payment cards</h2>
        <button className="flex items-center gap-1.5 rounded-lg border border-[#e8e2d9] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9B9690] transition-all hover:border-[#9CAF88] hover:text-[#3D5233]">
          <Plus className="h-3 w-3" />
          Add card
        </button>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-1">
        {cards.map((card) => (
          <PaymentCard key={card.id} card={card} />
        ))}
        {/* Add new card placeholder */}
        <button className="flex w-52 flex-shrink-0 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#e0dbd3] py-6 transition-colors hover:border-[#9CAF88]">
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-dashed border-[#c8c0b8] text-[#c8c0b8]">
            <Plus className="h-3 w-3" />
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#c0b8b0]">New card</span>
        </button>
      </div>
    </section>
  );
}