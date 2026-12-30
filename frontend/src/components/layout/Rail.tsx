"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, LogOut } from "lucide-react";
import { settle } from "@/lib/motion";
import { useArrivalStore } from "@/store/arrival.store";
import { getUserDisplayName, getUserInitials, useAuthStore } from "@/store/auth.store";
import { ATELIER, SHOP, type NavItem } from "./nav";

type Open = { path: string; top: number; height: number };
const PROFILE = "/profile";

/**
 * The slim side menu. Pointing at an item (or reaching it with the keyboard) lets that
 * one item run out over the page; nothing else moves. The running part is drawn outside
 * the scrolling list, because a list that scrolls would cut it off.
 */
export default function Rail({ onSignOut }: { onSignOut: () => void }) {
  const pathname = usePathname();
  const still = useReducedMotion();
  const user = useAuthStore((state) => state.user);
  const covered = useArrivalStore((state) => state.phase === "greeting");
  const [open, setOpen] = useState<Open | null>(null);
  const closing = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const show = useCallback((path: string, cell: HTMLElement) => {
    clearTimeout(closing.current);
    const box = cell.getBoundingClientRect();
    setOpen({ path, top: box.top, height: box.height });
  }, []);
  const hide = useCallback(() => {
    clearTimeout(closing.current);
    // Long enough to cross from the icon to its extension, too short to notice.
    closing.current = setTimeout(() => setOpen(null), 70);
  }, []);
  const keep = useCallback(() => clearTimeout(closing.current), []);

  useEffect(() => {
    const close = (event: KeyboardEvent) => event.key === "Escape" && setOpen(null);
    const drop = () => setOpen(null);
    window.addEventListener("keydown", close);
    window.addEventListener("resize", drop);
    return () => {
      window.removeEventListener("keydown", close);
      window.removeEventListener("resize", drop);
      clearTimeout(closing.current);
    };
  }, []);

  const cell = (path: string) => ({
    // A finger has no "pointing at": a tap goes straight to the page.
    onPointerEnter: (event: React.PointerEvent<HTMLElement>) => event.pointerType !== "touch" && show(path, event.currentTarget),
    onPointerLeave: hide,
    onFocus: (event: React.FocusEvent<HTMLElement>) => event.currentTarget.matches(":focus-visible") && show(path, event.currentTarget),
    onBlur: hide,
    onClick: () => setOpen(null),
  });

  const item = ({ path, label, icon: Icon }: NavItem, order: number) => {
    const active = pathname === path;
    const lit = open?.path === path;
    return (
      <li key={path}>
        <motion.div initial={false} animate={{ opacity: covered ? 0 : 1, x: covered && !still ? -10 : 0 }} transition={settle(0.7, covered ? 0 : 0.75 + order * 0.035)}>
          <Link
            href={path}
            aria-label={label}
            aria-current={active ? "page" : undefined}
            {...cell(path)}
            className="group relative flex h-[var(--cell)] w-full items-center justify-center text-[#F4F0E4] outline-none"
          >
            {active && (
              <motion.span layoutId="rail-here" transition={still ? { duration: 0 } : settle(0.6)} className="absolute inset-y-[3px] left-1/2 -ml-[27px] w-[54px] rounded-xl bg-rail-on" />
            )}
            <span
              className={`absolute inset-y-[3px] left-1/2 -ml-[27px] w-[54px] rounded-xl transition-colors duration-200 group-focus-visible:ring-2 group-focus-visible:ring-[#E4D5B8] ${lit ? "bg-[#4A4F3B]" : ""}`}
            />
            <Icon className={`relative h-[22px] w-[22px] transition-opacity duration-200 ${active || lit ? "" : "opacity-80"}`} strokeWidth={1.5} />
          </Link>
        </motion.div>
      </li>
    );
  };

  const target = open && [...ATELIER, ...SHOP].find((entry) => entry.path === open.path);

  return (
    <>
      <aside data-rail className="fixed inset-y-0 left-0 z-50 hidden w-[var(--rail-width)] flex-col bg-rail text-[#F4F0E4] md:flex">
        <Link href="/dashboard" aria-label="Modano, overview" className="flex h-[clamp(56px,10svh,84px)] shrink-0 items-center justify-center rounded-xl font-serif text-[36px] italic leading-none tracking-[-0.04em] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E4D5B8]">
          M.
        </Link>
        <nav aria-label="Main" onScroll={() => setOpen(null)} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <ul>{ATELIER.map(item)}</ul>
          <div className="mx-auto my-[clamp(5px,1.1svh,12px)] h-px w-[54px] bg-white/20" />
          <ul>{SHOP.map((entry, i) => item(entry, i + ATELIER.length))}</ul>
        </nav>
        <Link
          href={PROFILE}
          aria-label={`${getUserDisplayName(user)}, profile and settings`}
          aria-current={pathname === PROFILE ? "page" : undefined}
          {...cell(PROFILE)}
          className="group flex h-[clamp(56px,10svh,80px)] shrink-0 items-center justify-center outline-none"
        >
          <span className={`flex h-10 w-10 items-center justify-center rounded-full bg-[#8E9E7F] text-[15px] font-semibold text-[#181917] ring-offset-4 ring-offset-[var(--rail)] transition-shadow duration-200 group-focus-visible:ring-2 group-focus-visible:ring-[#E4D5B8] ${open?.path === PROFILE || pathname === PROFILE ? "ring-1 ring-[#8E9E7F]" : ""}`}>
            {getUserInitials(user)}
          </span>
        </Link>
      </aside>

      <AnimatePresence>
        {open && (
          <motion.div
            key={open.path}
            data-testid="rail-extension"
            onPointerEnter={keep}
            onPointerLeave={hide}
            className="fixed left-[calc(var(--rail-width)-1px)] z-50 hidden md:block"
            style={{ top: open.top + (open.path === PROFILE ? (open.height - 56) / 2 : 1), height: open.path === PROFILE ? 56 : open.height - 2 }}
            initial={still ? { opacity: 0 } : { clipPath: "inset(-12px 100% -24px 0px)" }}
            animate={still ? { opacity: 1 } : { clipPath: "inset(-12px -24px -24px 0px)" }}
            exit={still ? { opacity: 0 } : { clipPath: "inset(-12px 100% -24px 0px)", transition: { duration: 0.24, ease: [0.5, 0, 0.75, 0.4] } }}
            transition={settle(0.5)}
          >
            <div className="flex h-full items-center rounded-r-xl bg-rail text-[#F4F0E4] shadow-[0_8px_18px_-10px_rgba(15,17,10,0.55)] dark:ring-1 dark:ring-inset dark:ring-white/10">
              {target ? (
                <Link href={target.path} tabIndex={-1} aria-hidden onClick={() => setOpen(null)} className="group flex h-full w-[232px] items-center gap-4 pl-4 pr-5">
                  <target.icon className="h-5 w-5 shrink-0" strokeWidth={1.5} />
                  <Slip className="flex-1 whitespace-nowrap text-[15px]">{target.label}</Slip>
                  <Slip late>
                    <ArrowRight className="h-[18px] w-[18px] transition-transform duration-300 group-hover:translate-x-0.5" strokeWidth={1.4} />
                  </Slip>
                </Link>
              ) : (
                <>
                  <Link href={PROFILE} tabIndex={-1} aria-hidden onClick={() => setOpen(null)} className="flex h-full max-w-[260px] flex-col justify-center pl-5 pr-4">
                    <Slip className="truncate text-[15px] leading-tight">{getUserDisplayName(user)}</Slip>
                    <Slip className="whitespace-nowrap text-[12.5px] leading-tight text-[#D8DFD1]/80">Profile and settings</Slip>
                  </Link>
                  <button type="button" tabIndex={-1} onClick={onSignOut} title="Sign out" aria-label="Sign out" className="mr-2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-rail-on">
                    <LogOut className="h-[18px] w-[18px]" strokeWidth={1.5} />
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/** Words travel out with the edge that uncovers them. */
function Slip({ children, className = "", late = false }: { children: React.ReactNode; className?: string; late?: boolean }) {
  const still = useReducedMotion();
  return (
    <motion.span className={`block ${className}`} initial={still ? false : { opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={settle(0.5, late ? 0.1 : 0.04)}>
      {children}
    </motion.span>
  );
}
