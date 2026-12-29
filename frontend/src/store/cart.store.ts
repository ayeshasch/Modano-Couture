import { create } from "zustand";
import type { CartResponse } from "@/lib/commerceApi";

interface CartState {
  count: number;
  setFromCart: (cart: CartResponse) => void;
  setCount: (count: number) => void;
}

/** Only the badge number lives here. The cart itself always comes from the server. */
export const useCartStore = create<CartState>((set) => ({
  count: 0,
  setFromCart: (cart) => set({ count: cart.item_count }),
  setCount: (count) => set({ count }),
}));
