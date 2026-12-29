"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/layout/Header";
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
      router.replace("/sign-in");
    }
  }, [status, router]);

  if (status !== "authenticated") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F4]">
        <div className="flex flex-col items-center gap-3 text-[#6A6A66]">
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-[#E7E3DC] border-t-[#3D4A35]" />
          <p className="text-[12.5px]">
            {status === "unauthenticated" ? "Redirecting to sign in…" : "Checking your session…"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#1E1E1E]">
      <Sidebar />

      <div className="transition-all duration-300 ease-in-out xl:ml-64">
        <Header />

        <main className="min-h-[calc(100vh-64px)]">
          <div className="max-w-full">{children}</div>
        </main>
      </div>
    </div>
  );
}
