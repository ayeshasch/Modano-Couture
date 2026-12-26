import TransactionRow, { Transaction } from "./TransactionRow";

export default function TransactionsList({ transactions }: { transactions: Transaction[] }) {
  return (
    <section className="rounded-2xl border border-[#e8e2d9] bg-white p-4 md:p-5">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-[13.5px] font-bold text-[#1a1a18] tracking-[-0.01em]">Transactions</h2>
        <button className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#3D5233] hover:opacity-70 transition-opacity">
          View all
        </button>
      </div>
      <div>
        {transactions.map((tx) => (
          <TransactionRow key={tx.id} tx={tx} />
        ))}
      </div>
    </section>
  );
}