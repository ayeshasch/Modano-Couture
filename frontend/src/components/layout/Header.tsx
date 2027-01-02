"use client";

import { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LogOut, User2, ChevronDown, Menu, Moon, ShoppingCart } from "lucide-react";
import { settle } from "@/lib/motion";
import { PREVIEW } from "@/lib/tour";
import { useThemeStore } from "@/store/theme.store";
import { usePathname, useRouter } from "next/navigation";
import { useUIStore } from "@/store/sidebar.store";
import { getUserDisplayName, getUserInitials, useAuthStore } from "@/store/auth.store";
import { getCart } from "@/lib/commerceApi";
import { useCartStore } from "@/store/cart.store";
import Link from "next/link";

const TITLES: Record<string, string> = {
    "/dashboard": "Overview",
    "/avatar": "Avatar Studio",
    "/try-on": "Virtual Try-On",
    "/color-palette": "Colour Palette",
    "/ai-personal-stylist": "Personal Stylist",
    "/brands": "Shop",
    "/seller": "Seller Studio",
    "/tailor": "Bespoke Tailor",
};

export default function Header() {
    const [showUser, setShowUser] = useState(false);
    const userRef = useRef<HTMLDivElement>(null);
    const pathname = usePathname();
    const router = useRouter();
    const { toggleSidebar } = useUIStore();
    const theme = useThemeStore((state) => state.theme);
    const toggleTheme = useThemeStore((state) => state.toggle);
    const user = useAuthStore((state) => state.user);
    const signOut = useAuthStore((state) => state.signOut);
    const fullName = getUserDisplayName(user);
    const email = user?.email ?? "";

    async function handleLogout() {
        try {
            await signOut();
        } catch {
            useAuthStore.getState().clearAuth();
        } finally {
            router.replace("/sign-in");
        }
    }

    const count = useCartStore((state) => state.count);
    const setFromCart = useCartStore((state) => state.setFromCart);
    const uid = user?.uid;
    useEffect(() => {
        if (!uid) return;
        // Only the badge depends on this; the cart page reports real loading errors.
        getCart().then(setFromCart).catch(() => undefined);
    }, [uid, setFromCart]);

    const pageTitle =
        TITLES[pathname ?? ""] ??
        pathname
            ?.split("/")
            .filter(Boolean)
            .at(-1)
            ?.replace(/-/g, " ")
            ?.replace(/\b\w/g, (c) => c.toUpperCase()) ?? "Dashboard";

    useEffect(() => {
        function handleClick(e: MouseEvent) {
            if (!userRef.current?.contains(e.target as Node)) setShowUser(false);
        }
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, []);

    // The header is part of the page until something slides under it.
    const [scrolled, setScrolled] = useState(false);
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 8);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    return (
        <header className={`sticky top-0 z-40 flex h-16 items-center justify-between border-b pl-3 pr-3 transition-colors duration-300 sm:pr-6 md:pl-8 lg:pl-12 lg:pr-8 ${scrolled ? "border-line bg-canvas" : "border-transparent"}`}>
            <div className="flex items-center gap-1">
                <button
                    type="button"
                    onClick={toggleSidebar}
                    aria-label="Open menu"
                    className="flex h-11 w-11 items-center justify-center rounded-lg text-ink-2 hover:bg-sunken hover:text-ink md:hidden [@media(hover:none)]:flex"
                >
                    <Menu size={20} strokeWidth={1.5} />
                </button>
                <span className="text-[16px] text-ink">{pageTitle}</span>
                {PREVIEW && (
                    <span className="ml-3 text-[13.5px] text-ink-3">
                        Demo<span className="hidden sm:inline"> account. Look around freely, nothing is saved.</span>
                    </span>
                )}
            </div>

            <div className="flex items-center gap-2">
                <Link
                    href="/cart"
                    aria-label={count > 0 ? `Cart, ${count} items` : "Cart"}
                    className="relative flex h-11 w-11 items-center justify-center rounded-lg text-ink transition-colors hover:bg-sunken"
                >
                    <ShoppingCart size={22} strokeWidth={1.5} />
                    {count > 0 && (
                        <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-fill px-1 text-[11px] font-semibold text-white">
                            {count}
                        </span>
                    )}
                </Link>

                <div className="mx-1 h-7 w-px bg-line sm:mx-2" />

                <div className="relative" ref={userRef}>
                    <button
                        type="button"
                        onClick={() => { setShowUser((p) => !p); }}
                        aria-expanded={showUser}
                        aria-label={`Account: ${fullName}`}
                        className="flex min-h-11 items-center gap-3 rounded-lg px-1.5 transition-colors hover:bg-sunken"
                    >
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-fill text-[14px] font-medium text-white">
                            {getUserInitials(user)}
                        </span>
                        <span className="hidden max-w-[14rem] truncate text-[16px] text-ink sm:block">{fullName}</span>
                        <ChevronDown size={16} strokeWidth={1.5} className={`text-ink-2 transition-transform duration-300 ${showUser ? "rotate-180" : ""}`} />
                    </button>

                    <AnimatePresence>
                    {showUser && (
                        <motion.div
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4, transition: { duration: 0.15 } }}
                            transition={settle(0.35)}
                            className="absolute right-0 mt-2 w-60 rounded-xl border border-line bg-surface p-1.5 shadow-[0_12px_28px_-18px_rgba(15,17,10,0.5)]"
                        >
                            <p className="truncate px-3 pb-2 pt-2 text-[13px] text-ink-3">{email}</p>
                            <Link
                                href="/profile"
                                onClick={() => setShowUser(false)}
                                className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-[15px] text-ink hover:bg-sunken"
                            >
                                <User2 size={17} strokeWidth={1.5} className="text-ink-3" />
                                View profile
                            </Link>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={theme === "dark"}
                                onClick={toggleTheme}
                                className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-[15px] text-ink hover:bg-sunken"
                            >
                                <Moon size={17} strokeWidth={1.5} className="text-ink-3" />
                                Dark mode
                                <span className={`ml-auto flex h-5 w-9 items-center rounded-full px-0.5 transition-colors ${theme === "dark" ? "bg-sage" : "bg-line"}`}>
                                    <span className={`h-4 w-4 rounded-full bg-white transition-transform duration-300 ${theme === "dark" ? "translate-x-4" : ""}`} />
                                </span>
                            </button>
                            <div className="mx-3 my-1 h-px bg-line" />
                            <button
                                type="button"
                                onClick={() => { void handleLogout(); }}
                                className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-[15px] text-danger hover:bg-danger-wash"
                            >
                                <LogOut size={17} strokeWidth={1.5} />
                                Log out
                            </button>
                        </motion.div>
                    )}
                    </AnimatePresence>
                </div>
            </div>
        </header>
    );
}
