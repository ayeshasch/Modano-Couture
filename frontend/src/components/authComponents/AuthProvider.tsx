"use client";

import { useEffect } from "react";
import Arrival from "@/components/arrival/Arrival";
import { useAuthStore } from "@/store/auth.store";
import { useThemeStore } from "@/store/theme.store";

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const init = useAuthStore((state) => state.init);

  useEffect(() => {
    useThemeStore.getState().read();
    const unsubscribe = init();
    return () => unsubscribe();
  }, [init]);

  return (
    <>
      {children}
      <Arrival />
    </>
  );
}
