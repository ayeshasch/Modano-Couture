import Link from "next/link";
import { buttonClass } from "@/components/ui/buttonStyles";

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-start justify-center bg-canvas px-6 text-ink sm:px-[12vw]">
      <p className="label-caps">Page not found</p>
      <h1 className="mt-3 max-w-[14ch] font-serif text-[clamp(2.6rem,6vw,5rem)] italic leading-[1.02] tracking-[-0.02em]">
        This piece is not on the rail.
      </h1>
      <p className="mt-4 max-w-[48ch] text-[16px] leading-relaxed text-ink-2">The page may have moved, or the address may be mistyped.</p>
      <Link href="/dashboard" className={buttonClass("key", "lg", "mt-8")}>
        Back to the overview
      </Link>
    </main>
  );
}
