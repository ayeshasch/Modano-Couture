"use client";

import { useState } from "react";
import { Check, Loader2, Ruler, ShoppingBag } from "lucide-react";
import { getApiErrorMessage } from "@/config/ApiConfig";
import { getSizeAdvice } from "@/lib/aiApi";
import { addToCart } from "@/lib/commerceApi";
import { useCartStore } from "@/store/cart.store";

/** Size choice, size advice and Add to cart, shared by the shop and the stylist. */
export default function AddToCart({
  productId,
  name,
  sizes,
  soldOut = false,
}: {
  productId: string;
  name: string;
  sizes: string[];
  soldOut?: boolean;
}) {
  const [size, setSize] = useState(sizes.length === 1 ? sizes[0] : "");
  const [state, setState] = useState<"idle" | "adding" | "added">("idle");
  const [checking, setChecking] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const setFromCart = useCartStore((store) => store.setFromCart);

  async function add() {
    if (!size) {
      setError("Choose a size first.");
      return;
    }
    setError("");
    setState("adding");
    try {
      setFromCart(await addToCart(productId, size));
      setState("added");
      setTimeout(() => setState((s) => (s === "added" ? "idle" : s)), 2500);
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not add this to your cart."));
      setState("idle");
    }
  }

  async function findSize() {
    setChecking(true);
    setError("");
    try {
      const advice = await getSizeAdvice(productId);
      setNote(advice.fit_note);
      if (advice.recommended_size && sizes.includes(advice.recommended_size)) {
        setSize(advice.recommended_size);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not work out your size."));
    } finally {
      setChecking(false);
    }
  }

  if (soldOut) {
    return (
      <p className="rounded-lg bg-[#F1EFE8] py-2 text-center text-[12px] font-semibold text-[#5F605B]">
        Sold out
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {sizes.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={`Size for ${name}`}>
          {sizes.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={size === option}
              onClick={() => {
                setSize(option);
                setError("");
              }}
              className={`min-w-8 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                size === option
                  ? "border-[#181917] bg-[#181917] text-white"
                  : "border-[#E0DBD3] bg-white text-[#4a4a42] hover:border-[#8E9E7F]"
              }`}
            >
              {option}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              void findSize();
            }}
            disabled={checking}
            className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-[#5C6B52] hover:text-[#181917]"
          >
            {checking ? <Loader2 className="h-3 w-3 animate-spin" /> : <Ruler className="h-3 w-3" />}
            My size
          </button>
        </div>
      )}
      {note && <p className="text-[11px] leading-snug text-[#5F605B]">{note}</p>}
      {error && (
        <p role="alert" className="text-[11px] text-red-600">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={() => {
          void add();
        }}
        disabled={state === "adding"}
        className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-[12px] font-semibold transition-colors ${
          state === "added" ? "bg-[#ECEDE4] text-[#5C6B52]" : "bg-[#181917] text-white hover:bg-[#2F312C]"
        }`}
      >
        {state === "adding" ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : state === "added" ? (
          <Check className="h-3.5 w-3.5" />
        ) : (
          <ShoppingBag className="h-3.5 w-3.5" />
        )}
        {state === "added" ? "Added to cart" : "Add to cart"}
      </button>
    </div>
  );
}
