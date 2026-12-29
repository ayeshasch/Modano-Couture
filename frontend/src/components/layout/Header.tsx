"use client";

import { useState, useRef, useEffect } from "react";
import { LogOut, User2, ChevronDown, Menu, ShoppingCart } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useUIStore } from "@/store/sidebar.store";
import { getUserDisplayName, getUserInitials, useAuthStore } from "@/store/auth.store";
import { getCart } from "@/lib/commerceApi";
import { useCartStore } from "@/store/cart.store";
import Link from "next/link";

const TITLES: Record<string, string> = {
    "/dashboard": "Overview",
    "/avatar": "Avatar studio",
    "/try-on": "Virtual try-on",
    "/color-palette": "Colour palette",
    "/ai-personal-stylist": "Personal stylist",
    "/brands": "Shop",
    "/seller": "Seller studio",
    "/tailor": "Bespoke tailor",
};

export default function Header() {
    const [showUser, setShowUser] = useState(false);
    const userRef = useRef<HTMLDivElement>(null);
    const pathname = usePathname();
    const router = useRouter();
    const { toggleSidebar } = useUIStore();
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

    return (
        <header className="sticky top-0 z-50 flex h-14 items-center justify-between border-b border-stone-200 bg-white px-5">

            {/* Left */}
            <div className="flex items-center gap-2 text-sm">
                <button
                    onClick={toggleSidebar}
                    className="mr-1 flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-800 xl:hidden"
                >
                    <Menu size={16} />
                </button>
                                <span className="font-medium text-stone-800">{pageTitle}</span>
            </div>

            {/* Right */}
            <div className="flex items-center gap-1">

                <Link
                    href="/cart"
                    aria-label={count > 0 ? `Cart, ${count} items` : "Cart"}
                    className="relative flex h-9 w-9 items-center justify-center rounded-lg text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900"
                >
                    <ShoppingCart size={17} />
                    {count > 0 && (
                        <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#3D4A35] px-1 text-[10px] font-semibold text-white">
                            {count}
                        </span>
                    )}
                </Link>

                <div className="mx-1 h-4 w-px bg-stone-200" />

                {/* User menu */}
                <div className="relative" ref={userRef}>
                    <button
                        onClick={() => { setShowUser((p) => !p); }}
                        className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-stone-100"
                    >
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-stone-800 text-[10px] font-semibold text-white">
                            {getUserInitials(user)}
                        </div>
                        <div className="hidden text-left sm:block">
                            <p className="text-[13px] font-medium leading-none text-stone-800">{fullName}</p>
                        </div>
                        <ChevronDown size={12} className="text-stone-400" />
                    </button>

                    {showUser && (
                        <div className="absolute right-0 mt-2 w-48 overflow-hidden rounded-xl border border-stone-200 bg-white p-1 shadow-lg shadow-stone-100">
                            <div className="px-2 py-2 text-[11px] text-stone-400">{email}</div>
                            <div className="my-1 h-px bg-stone-100" />
                            <Link
                                href="/profile"
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-stone-700 hover:bg-stone-100"
                            >
                                <User2 size={13} className="text-stone-400" />
                                View profile
                            </Link>

                            <div className="my-1 h-px bg-stone-100" />

                            <button
                                type="button"
                                onClick={() => { void handleLogout(); }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-red-500 hover:bg-red-50"
                            >
                                <LogOut size={13} />
                                Log out
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}