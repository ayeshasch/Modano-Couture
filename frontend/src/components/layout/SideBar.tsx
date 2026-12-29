"use client";

import { useRouter, usePathname } from "next/navigation";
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
  ShoppingCart,
  WandSparkles,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useUIStore } from "@/store/sidebar.store";
import { getUserDisplayName, getUserInitials, useAuthStore } from "@/store/auth.store";

type NavItem = { path: string; label: string; icon: LucideIcon };

const mainNav: NavItem[] = [
  { path: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { path: "/avatar", label: "Avatar Studio", icon: User2 },
  { path: "/try-on", label: "Virtual Try-On", icon: WandSparkles },
  { path: "/wardrobe", label: "Wardrobe", icon: Shirt },
  { path: "/color-palette", label: "Colour Palette", icon: Palette },
  { path: "/ai-personal-stylist", label: "AI Stylist", icon: MessageCircle },
];

const storeNav: NavItem[] = [
  { path: "/brands", label: "Shop", icon: ShoppingBag },
  { path: "/seller", label: "Seller Studio", icon: Store },
  { path: "/thrift", label: "Thrift Archive", icon: Recycle },
  { path: "/tailor", label: "Bespoke Tailor", icon: Scissors },
  { path: "/cart", label: "Cart", icon: ShoppingCart },
  { path: "/wallet", label: "Wallet", icon: Wallet },
];

function NavList({
  items,
  pathname,
  onNav,
}: {
  items: NavItem[];
  pathname: string;
  onNav: (path: string) => void;
}) {
  return (
    <ul className="space-y-0.5">
      {items.map(({ path, label, icon: Icon }) => {
        const active = pathname === path;
        return (
          <li key={path}>
            <button
              onClick={() => onNav(path)}
              className={`group relative flex w-[calc(100%-1rem)] items-center gap-3 mx-2 rounded-lg px-3 py-2.5 text-[14px] tracking-[0.01em] transition-colors ${
                active
                  ? "bg-white/10 font-medium text-[#F7F5F0]"
                  : "font-normal text-[#D8DFD1]/80 hover:bg-white/5 hover:text-[#F7F5F0]"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? "text-[#E4D5B8]" : "text-[#D8DFD1]/60 group-hover:text-[#D8DFD1]"
                }`}
                strokeWidth={1.6}
              />
              <span>{label}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const { sidebarOpen, setSidebarOpen } = useUIStore();
  const user = useAuthStore((state) => state.user);
  const signOut = useAuthStore((state) => state.signOut);

  const displayName = getUserDisplayName(user);
  const initials = getUserInitials(user);

  const handleNav = (path: string) => {
    router.push(path);
    setSidebarOpen(false);
  };

  const handleLogout = async () => {
    await signOut();
    setSidebarOpen(false);
    router.replace("/sign-in");
  };

  return (
    <>
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 xl:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-50 flex h-screen w-64 flex-col bg-[#0F110F] text-[#F7F5F0] transition-transform duration-300 ease-in-out ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full xl:translate-x-0"
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <button
            onClick={() => handleNav("/dashboard")}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="font-serif text-[28px] italic leading-none tracking-[-0.03em] text-[#F7F5F0]">Modano</span>
          </button>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded p-1 text-[#D8DFD1] hover:bg-white/10 xl:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-5">
          <p className="mb-2 px-5 text-[12px] text-[#F7F5F0]/60">
            Atelier
          </p>
          <NavList items={mainNav} pathname={pathname} onNav={handleNav} />

          <p className="mb-2 mt-6 px-5 text-[12px] text-[#F7F5F0]/60">
            Shop
          </p>
          <NavList items={storeNav} pathname={pathname} onNav={handleNav} />
        </nav>

        {/* Profile Footer */}
        <div className="border-t border-white/10 p-4">
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={() => handleNav("/profile")}
              className="flex min-w-0 items-center gap-2.5 text-left hover:opacity-85"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#8E9E7F] text-[11px] font-semibold text-[#181917]">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-medium text-[#F7F5F0]">
                  {displayName}
                </p>
                <p className="text-[10.5px] text-[#D8DFD1]/70">Profile &amp; Settings</p>
              </div>
            </button>
            <button
              onClick={() => {
                void handleLogout();
              }}
              className="rounded p-1.5 text-[#D8DFD1]/70 hover:bg-white/10 hover:text-[#F7F5F0]"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
