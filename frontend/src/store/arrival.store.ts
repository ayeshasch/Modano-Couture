import { create } from "zustand";

/**
 * The passage from signing in to the dashboard.
 * greeting: the greeting covers the screen. settling: it is turning into the dashboard.
 */
type ArrivalState = {
  phase: "idle" | "greeting" | "settling";
  begin: () => void;
  settle: () => void;
  finish: () => void;
};

export const useArrivalStore = create<ArrivalState>((set) => ({
  phase: "idle",
  begin: () => set({ phase: "greeting" }),
  settle: () => set({ phase: "settling" }),
  finish: () => set({ phase: "idle" }),
}));
