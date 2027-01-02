"use client";

import { useRouter } from "next/navigation";
import { useArrivalStore } from "@/store/arrival.store";

/** Opens the shared demo account with the same greeting a member gets. */
export function useOpenDemo() {
  const router = useRouter();
  return () => {
    router.prefetch("/dashboard");
    useArrivalStore.getState().begin();
  };
}

/** Takes the place of the sign-in form on the preview website. */
export default function DemoDoor() {
  const open = useOpenDemo();
  return (
    <div className="mx-auto w-full max-w-[380px] px-2 py-12">
      <h2 className="font-serif text-[44px] italic leading-[1.02] tracking-[-0.03em]">Step inside</h2>
      <p className="mt-4 text-[17px] leading-relaxed text-stone-600">
        Open the demo account and look at every page: the fitting room, your colours, the stylist, the shop and pre-loved pieces.
      </p>
      <p className="mt-3 text-[15px] leading-relaxed text-stone-600">No sign-in needed. Changes are not saved.</p>
      <button
        type="button"
        onClick={open}
        className="mt-7 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[#0F110F] px-7 text-[16px] text-[#F7F5F0] transition-colors hover:bg-[#2b2e2a]"
      >
        Open the demo account
      </button>
    </div>
  );
}
