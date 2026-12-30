"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { LogOut, X } from "lucide-react";
import { settle } from "@/lib/motion";
import { useUIStore } from "@/store/sidebar.store";
import { getUserDisplayName, getUserInitials, useAuthStore } from "@/store/auth.store";
import { ATELIER, SHOP, type NavItem } from "./nav";
import Rail from "./Rail";

function NavList({ items, pathname, onGo }: { items: NavItem[]; pathname: string; onGo: () => void }) {
  return (
    <ul>
      {items.map(({ path, label, icon: Icon }) => {
        const active = pathname === path;
        return (
          <li key={path}>
            <Link
              href={path}
              onClick={onGo}
              aria-current={active ? "page" : undefined}
              className={`mx-3 flex min-h-12 items-center gap-4 rounded-xl px-4 text-[16px] ${active ? "bg-rail-on" : "text-[#F4F0E4]/85"}`}
            >
              <Icon className="h-5 w-5 shrink-0" strokeWidth={1.5} />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** The slim rail on larger screens, and a labelled drawer where there is no pointer. */
export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const still = useReducedMotion();
  const { sidebarOpen, setSidebarOpen } = useUIStore();
  const user = useAuthStore((state) => state.user);
  const signOut = useAuthStore((state) => state.signOut);
  const close = () => setSidebarOpen(false);

  const handleLogout = async () => {
    await signOut();
    setSidebarOpen(false);
    router.replace("/sign-in");
  };

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setSidebarOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [sidebarOpen, setSidebarOpen]);

  return (
    <>
      <Rail onSignOut={() => void handleLogout()} />

      <AnimatePresence>
        {sidebarOpen && (
          <motion.div key="shade" className="fixed inset-0 z-[55] bg-black/40" onClick={close} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} />
        )}
        {sidebarOpen && (
          <motion.div
            key="drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="fixed inset-y-0 left-0 z-[56] flex w-[min(19rem,86vw)] flex-col bg-rail text-[#F4F0E4]"
            initial={still ? { opacity: 0 } : { x: "-100%" }}
            animate={still ? { opacity: 1 } : { x: 0 }}
            exit={still ? { opacity: 0 } : { x: "-100%" }}
            transition={settle(0.6)}
          >
            <div className="flex h-16 shrink-0 items-center justify-between pl-7 pr-3">
              <span className="font-serif text-[28px] italic leading-none tracking-[-0.03em]">Modano</span>
              <button type="button" autoFocus onClick={close} aria-label="Close menu" className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-rail-on">
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>
            <nav aria-label="All pages" className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-2">
              <NavList items={ATELIER} pathname={pathname} onGo={close} />
              <div className="mx-7 my-3 h-px bg-white/15" />
              <NavList items={SHOP} pathname={pathname} onGo={close} />
            </nav>
            <div className="flex shrink-0 items-center gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Link href="/profile" onClick={close} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#8E9E7F] text-[14px] font-semibold text-[#181917]">{getUserInitials(user)}</span>
                <span className="min-w-0">
                  <span className="block truncate text-[15px]">{getUserDisplayName(user)}</span>
                  <span className="block text-[12.5px] text-[#D8DFD1]/80">Profile and settings</span>
                </span>
              </Link>
              <button type="button" onClick={() => void handleLogout()} aria-label="Sign out" title="Sign out" className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-rail-on">
                <LogOut className="h-[18px] w-[18px]" strokeWidth={1.5} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
