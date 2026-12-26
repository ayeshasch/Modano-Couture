"use client";

import WalletSummary from "@/components/walletComponents/WalletSummary";
import CardsSection from "@/components/walletComponents/CardsSection";
import TransactionsList from "@/components/walletComponents/TransactionsList";
import PayoutMethods from "@/components/walletComponents/PayoutMethods";
import { CardData } from "@/components/walletComponents/PaymentCard";
import { Transaction } from "@/components/walletComponents/TransactionRow";
import { PayoutMethod } from "@/components/walletComponents/PayoutMethods";

const CARDS: CardData[] = [
  { id: "card-1", brand: "visa", last4: "4242", expiry: "08/28", holder: "A. Rahman", isDefault: true },
  { id: "card-2", brand: "mastercard", last4: "9981", expiry: "01/27", holder: "A. Rahman" },
];

const TRANSACTIONS: Transaction[] = [
  { id: "tx-1", name: "Client payment — Aurora Studio", date: "Jun 14, 2026 · 4:32 PM", amount: "1,250.00", currency: "$", type: "credit", status: "completed" },
  { id: "tx-2", name: "Subscription — Workspace Pro", date: "Jun 12, 2026 · 9:00 AM", amount: "49.00", currency: "$", type: "debit", status: "completed" },
  { id: "tx-3", name: "Withdrawal to HBL Bank", date: "Jun 10, 2026 · 11:15 AM", amount: "800.00", currency: "$", type: "debit", status: "pending" },
  { id: "tx-4", name: "Client payment — North & Co", date: "Jun 8, 2026 · 2:47 PM", amount: "640.00", currency: "$", type: "credit", status: "completed" },
  { id: "tx-5", name: "Refund — Design assets", date: "Jun 5, 2026 · 6:20 PM", amount: "75.00", currency: "$", type: "debit", status: "failed" },
];

const PAYOUT_METHODS: PayoutMethod[] = [
  { id: "bank-1", bankName: "HBL Bank", accountMask: "8821", isDefault: true },
  { id: "bank-2", bankName: "Meezan Bank", accountMask: "0193" },
];

export default function WalletPage() {
  return (
    <main className="min-h-screen bg-[#9CAF8820] px-4 py-5 md:px-8 md:py-7">
      <div className="max-w-[1200px]">

        {/* Header */}
        <div className="mb-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9B9690] mb-1.5">
            Atelier AI · Wallet
          </p>
          <h1 className="text-[22px] font-bold text-[#1a1a18] tracking-[-0.02em] leading-tight">
            Financial Overview
          </h1>
        </div>

        {/* Layout: stacks on mobile, 2/3 left + 1/3 right from md up */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="col-span-1 md:col-span-2 space-y-4">
            <WalletSummary balance="12,480.50" currency="$" pendingIn="1,250.00" pendingOut="800.00" />
            <CardsSection cards={CARDS} />
            <TransactionsList transactions={TRANSACTIONS} />
          </div>
          <div>
            <PayoutMethods methods={PAYOUT_METHODS} />
          </div>
        </div>

      </div>
    </main>
  );
}