import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import DemoDoor from "@/components/landing/DemoDoor";
import Rise from "@/components/landing/Rise";
import { PREVIEW } from "@/lib/tour";

/** Picture on one side, form on the other. Used by sign-up and password reset. */
export default function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-svh bg-[#F7F5F0] text-[#181917] lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden bg-[#EFECE4] lg:block">
        <Image src="/img/editorial-gown.jpg" alt="" fill priority sizes="70vw" className="object-cover object-[46%_30%]" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0F110F]/80 to-transparent" />
        <p className="absolute bottom-10 left-10 font-serif italic text-[#F7F5F0]">
          <Rise text="Enchanté" className="text-[clamp(4rem,9vw,9rem)] leading-none tracking-[-0.05em]" />
        </p>
      </div>
      <div className="flex flex-col px-5 py-5">
        <Link href="/sign-in" className="inline-flex min-h-11 items-center self-start font-serif text-[26px] italic tracking-[-0.02em]">
          Modano
        </Link>
        <div className="flex flex-1 flex-col justify-center">{PREVIEW ? <DemoDoor /> : children}</div>
      </div>
    </div>
  );
}
