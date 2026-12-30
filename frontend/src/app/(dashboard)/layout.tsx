"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { MotionConfig } from "framer-motion";
import Header from "@/components/layout/Header";
import MobileNav from "@/components/layout/MobileNav";
import Sidebar from "@/components/layout/SideBar";
import { useArrivalStore } from "@/store/arrival.store";
import { useAuthStore } from "@/store/auth.store";

/** The greeting uncovers the first page itself; every later page fades in. */
function PageIn({ children }: { children: React.ReactNode }) {
  const [soft] = useState(() => useArrivalStore.getState().phase === "idle");
  return <div className={`max-w-full ${soft ? "page-in" : ""}`}>{children}</div>;
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const covered = useArrivalStore((state) => state.phase === "greeting");
  const status = useAuthStore((state) => state.status);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(useAuthStore.getState().error ? "/sign-in#enter" : "/sign-in");
    }
  }, [status, router]);

  if (status !== "authenticated") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <div className="flex flex-col items-center gap-3 text-ink-2">
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-ink" />
          <p className="text-[12.5px]">
            {status === "unauthenticated" ? "Redirecting to sign in…" : "Checking your session…"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div inert={covered} className="min-h-screen bg-canvas text-ink [--cell:clamp(36px,calc((100svh-190px)/12.4),52px)] [--rail-width:88px]">
      <Sidebar />

      <div className="md:ml-[var(--rail-width)]">
        <Header />

        <main className="min-h-[calc(100vh-64px)] pb-20 md:pb-0">
          <MotionConfig reducedMotion="user">
            <PageIn key={pathname}>{children}</PageIn>
          </MotionConfig>
        </main>
        <MobileNav />
      </div>
    </div>
  );
}
