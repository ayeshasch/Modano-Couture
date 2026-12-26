"use client";

import { useRouter, usePathname } from "next/navigation";
import Image from "next/image";
import {
    X,
    LayoutDashboard,
    User2,
    Shirt,
    Palette,
    MessageCircle,
    ShoppingBag,
    Store,
    Recycle,
    Wallet,
    Scissors,
    LogOut,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useUIStore } from "@/store/sidebar.store";
import { getUserDisplayName, getUserInitials, useAuthStore } from "@/store/auth.store";

type NavItem = { path: string; label: string; icon: LucideIcon; badge?: string; dot?: boolean };

const mainNav: NavItem[] = [
    { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { path: "/avatar", label: "Avatar", icon: User2 },
    { path: "/wardrobe", label: "Wardrobe", icon: Shirt },
    { path: "/color-palette", label: "Color Palette", icon: Palette },
    { path: "/ai-personal-stylist", label: "AI Stylist", icon: MessageCircle, dot: true },
];

const storeNav: NavItem[] = [
    { path: "/brands", label: "Brands", icon: ShoppingBag },
    { path: "/seller", label: "Seller Studio", icon: Store },
    { path: "/thrift", label: "Thrift", icon: Recycle },
    { path: "/tailor", label: "Tailor", icon: Scissors },
    { path: "/wallet", label: "Wallet", icon: Wallet },
];

function NavList({ items, pathname, onNav }: {
    items: NavItem[];
    pathname: string;
    onNav: (path: string) => void;
}) {
    return (
        <ul className="space-y-0.5">
            {items.map(({ path, label, icon: Icon, badge, dot }) => {
                const active = pathname === path;
                return (
                    <li key={path}>
                        <button
                            onClick={() => onNav(path)}
                            className={`group relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors
                                ${active
                                    ? "text-stone-900"
                                    : "text-stone-500 hover:bg-stone-50 hover:text-stone-800"
                                }`}
                            style={active ? { backgroundColor: "#9CAF8820" } : {}}
                        >
                            {active && (
                                <span
                                    className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-r"
                                    style={{ backgroundColor: "#9CAF88" }}
                                />
                            )}
                            <Icon
                                size={15}
                                style={active ? { color: "#9CAF88" } : {}}
                                className={!active ? "text-stone-400 group-hover:text-stone-600" : ""}
                            />
                            {label}
                            {badge && (
                                <span className="ml-auto rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-500 truncate max-w-[80px]">
                                    {badge}
                                </span>
                            )}
                            {dot && (
                                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-green-500" />
                            )}
                        </button>
                    </li>
                );
            })}
        </ul>
    );
}

export default function Sidebar() {
    const { sidebarOpen, setSidebarOpen } = useUIStore();
    const router = useRouter();
    const pathname = usePathname();
    const user = useAuthStore((state) => state.user);
    const signOut = useAuthStore((state) => state.signOut);
    const fullName = getUserDisplayName(user);
    const email = user?.email ?? "";

    const handleNav = (path: string) => {
        router.push(path);
        if (window.innerWidth < 1280) setSidebarOpen(false);
    };

    async function handleLogout() {
        try {
            await signOut();
        } catch {
            useAuthStore.getState().clearAuth();
        } finally {
            router.replace("/sign-in");
        }
    }

    return (
        <>
            <aside
                className={`fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-stone-100 bg-white transition-transform duration-300
                    ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} xl:translate-x-0`}
                style={{ width: 232 }}
            >
                {/* Logo */}
                <div className="flex items-center gap-2.5 border-b border-stone-100 px-4 py-4">
                    <div
                        className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-lg"
                        style={{ backgroundColor: "#9CAF88" }}
                    >
                        <Image src="/logo.png" alt="Modano" width={28} height={28} className="object-contain" />
                    </div>
                    <div>
                        <p className="text-[14px] font-semibold leading-none tracking-tight text-stone-900">Modano</p>
                        <p className="mt-0.5 text-[11px] leading-none text-stone-400">Couture AI</p>
                    </div>
                    <button
                        onClick={() => setSidebarOpen(false)}
                        className="ml-auto flex h-6 w-6 items-center justify-center rounded-md text-stone-400 hover:bg-stone-100 hover:text-stone-600 xl:hidden"
                    >
                        <X size={14} />
                    </button>
                </div>

                {/* Nav */}
                <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
                    <div>
                        <p className="mb-1 px-2 text-[10px] font-medium uppercase tracking-widest text-stone-400">
                            Styling Suite
                        </p>
                        <NavList items={mainNav} pathname={pathname} onNav={handleNav} />
                    </div>

                    <div>
                        <p className="mb-1 px-2 text-[10px] font-medium uppercase tracking-widest text-stone-400">
                            Storefront
                        </p>
                        <NavList items={storeNav} pathname={pathname} onNav={handleNav} />
                    </div>
                </nav>

                {/* User footer */}
                <div className="border-t border-stone-100 p-3 space-y-0.5">
                    <button className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-stone-50">
                        <div
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                            style={{ backgroundColor: "#9CAF88" }}
                        >
                            {user?.photoURL ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={user.photoURL} alt={fullName} className="h-7 w-7 shrink-0 rounded-full object-cover" />
                            ) : (
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white" style={{ backgroundColor: "#9CAF88" }}>
                                    {getUserInitials(user)}
                                </span>
                            )}
                        </div>
                        <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium text-stone-800">{fullName}</p>
                            <p className="truncate text-[11px] text-stone-400">{email}</p>
                        </div>
                    </button>
                    <button
                        type="button"
                        onClick={() => { void handleLogout(); }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium text-red-400 transition-colors hover:bg-red-50 hover:text-red-500"
                    >
                        <LogOut size={13} />
                        Log out
                    </button>
                </div>
            </aside>

            {/* Mobile overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-30 bg-black/40 xl:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}
        </>
    );
}