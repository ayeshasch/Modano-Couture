"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { Chip } from "@/components/ui/Segmented";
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

  if (soldOut) return <p className="border-t border-line pt-3 text-[14.5px] text-ink-2">Sold out</p>;

  return (
    <div className="space-y-3">
      {sizes.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={`Size for ${name}`}>
          {sizes.map((option) => (
            <Chip
              key={option}
              active={size === option}
              className="!min-h-9 !min-w-9 !px-2"
              onClick={() => {
                setSize(option);
                setError("");
              }}
            >
              {option}
            </Chip>
          ))}
          <button
            type="button"
            onClick={() => {
              void findSize();
            }}
            disabled={checking}
            className="ml-1 inline-flex min-h-9 cursor-pointer items-center gap-1.5 text-[14px] text-moss underline decoration-sage/60 underline-offset-4 hover:text-ink"
          >
            {checking && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
            My size
          </button>
        </div>
      )}
      {note && <p className="reveal text-[13.5px] leading-snug text-ink-2">{note}</p>}
      {error && (
        <p role="alert" className="reveal text-[14px] text-danger">
          {error}
        </p>
      )}
      <Button
        look="outline"
        size="sm"
        className={`w-full ${state === "added" ? "!border-sage bg-wash" : ""}`}
        onClick={() => {
          void add();
        }}
        busy={state === "adding"}
        disabled={state === "adding"}
        icon={state === "added" && <Check className="h-4 w-4 text-moss" strokeWidth={1.8} aria-hidden />}
      >
        {state === "added" ? "Added to cart" : "Add to cart"}
      </Button>
    </div>
  );
}
