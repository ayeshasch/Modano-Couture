import { create } from "zustand";

export type Theme = "light" | "dark";
const KEY = "modano-theme";

/** Runs before the first paint, so a dark screen never flashes white. */
export const THEME_SCRIPT = `try{if(localStorage.getItem("${KEY}")==="dark")document.documentElement.dataset.theme="dark"}catch(e){}`;

type ThemeState = { theme: Theme; read: () => void; toggle: () => void };

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: "light",
  read: () => set({ theme: document.documentElement.dataset.theme === "dark" ? "dark" : "light" }),
  toggle: () => {
    const theme: Theme = get().theme === "dark" ? "light" : "dark";
    const root = document.documentElement;
    root.classList.add("theme-turning");
    root.dataset.theme = theme;
    localStorage.setItem(KEY, theme);
    set({ theme });
    setTimeout(() => root.classList.remove("theme-turning"), 500);
  },
}));
