export interface CardData {
  id: string;
  brand: "visa" | "mastercard";
  last4: string;
  expiry: string;
  holder: string;
  isDefault?: boolean;
}

const BrandLogo = ({ brand }: { brand: CardData["brand"] }) => {
  if (brand === "mastercard") {
    return (
      <div className="flex items-center">
        <div className="h-4 w-4 rounded-full bg-red-500/80" />
        <div className="-ml-1.5 h-4 w-4 rounded-full bg-orange-400/80" />
      </div>
    );
  }
  return <span className="text-[13px] font-bold italic tracking-wider text-white/50">VISA</span>;
};

export default function PaymentCard({ card }: { card: CardData }) {
  return (
    <div className="relative flex w-52 flex-shrink-0 flex-col justify-between rounded-xl bg-[#9CAF88] p-4 text-white transition-transform cursor-pointer duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(26,36,23,0.25)]">
      {/* Top row */}
      <div className="flex items-center justify-between">
        <div className="h-6 w-8 rounded-md border border-white/20 bg-gradient-to-br from-white/20 to-white/5" />
        {card.isDefault && (
          <span className="rounded-full bg-[#3D5233]/60 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-[#fff]">
            Default
          </span>
        )}
      </div>

      {/* Number */}
      <p className="mt-5 font-mono text-[13px] tracking-[0.25em] text-white/80">
        ···· ···· ···· {card.last4}
      </p>

      {/* Holder + expiry */}
      <div className="mt-4 flex items-end justify-between">
        <div>
          <p className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-white/80">Holder</p>
          <p className="mt-0.5 text-[12px] text-white/80">{card.holder}</p>
        </div>
        <div className="text-right">
          <p className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-white/380">Exp</p>
          <p className="mt-0.5 text-[12px] text-white/80">{card.expiry}</p>
        </div>
      </div>

      {/* Brand */}
      <div className="mt-3 flex justify-end">
        <BrandLogo brand={card.brand} />
      </div>
    </div>
  );
}