"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/layout/Header";
import MobileNav from "@/components/layout/MobileNav";
import Sidebar from "@/components/layout/SideBar";
import { useAuthStore } from "@/store/auth.store";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const status = useAuthStore((state) => state.status);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(useAuthStore.getState().error ? "/sign-in#enter" : "/sign-in");
    }
  }, [status, router]);

  if (status !== "authenticated") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F5F0]">
        <div className="flex flex-col items-center gap-3 text-[#5F605B]">
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-[#E2DED4] border-t-[#181917]" />
          <p className="text-[12.5px]">
            {status === "unauthenticated" ? "Redirecting to sign in…" : "Checking your session…"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#181917]">
      <Sidebar />

      <div className="transition-all duration-300 ease-in-out xl:ml-64">
        <Header />

        <main className="min-h-[calc(100vh-64px)] pb-20 sm:pb-0">
          <div className="max-w-full">{children}</div>
        </main>
        <MobileNav />
      </div>
    </div>
  );
}
