"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, MessageCircle, Palette, ShoppingBag, WandSparkles } from "lucide-react";

const ITEMS = [
  { path: "/dashboard", label: "Home", icon: LayoutDashboard },
  { path: "/try-on", label: "Try on", icon: WandSparkles },
  { path: "/color-palette", label: "Colours", icon: Palette },
  { path: "/ai-personal-stylist", label: "Stylist", icon: MessageCircle },
  { path: "/brands", label: "Shop", icon: ShoppingBag },
];

/** Thumb-reach shortcuts on phones. Everything else is in the menu. */
export default function MobileNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Shortcuts"
      className="fixed inset-x-0 bottom-0 z-30 flex justify-around bg-[#0F110F] px-2 pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-1.5 sm:hidden"
    >
      {ITEMS.map(({ path, label, icon: Icon }) => {
        const active = pathname === path;
        return (
          <Link
            key={path}
            href={path}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-12 min-w-14 flex-col items-center justify-center gap-1 text-[12px] ${active ? "text-[#E4D5B8]" : "text-[#F7F5F0]/75"}`}
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
