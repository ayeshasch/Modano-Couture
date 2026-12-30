import type { ReactNode } from "react";

/** Every signed-in page shares these margins, so titles line up with the header. */
export function Page({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative mx-auto w-full max-w-[1560px] px-4 pb-20 pt-3 sm:px-6 md:px-8 md:pt-4 lg:pl-12 lg:pr-8 ${className}`}>
      {children}
    </div>
  );
}

/** One faint fold of light. Only the pages without a picture of their own use it. */
function Sweep() {
  return (
    <svg
      viewBox="0 0 900 260"
      preserveAspectRatio="none"
      aria-hidden
      className="pointer-events-none absolute -right-8 -top-20 -z-10 hidden h-[290px] w-[64%] md:block"
    >
      <defs>
        <linearGradient id="page-sweep" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="var(--sage)" stopOpacity="0.2" />
          <stop offset="1" stopColor="var(--sage)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M0 232 C 170 214 290 120 420 0 L 640 0 C 500 90 250 214 0 232 Z" fill="url(#page-sweep)" opacity="0.55" />
      <path d="M90 236 C 300 196 400 92 520 0 L 900 0 C 720 60 430 190 90 236 Z" fill="url(#page-sweep)" />
    </svg>
  );
}

export function PageHeading({
  label,
  title,
  intro,
  sweep = false,
  children,
}: {
  label: string;
  title: string;
  intro?: ReactNode;
  sweep?: boolean;
  /** Actions that belong to the whole page. */
  children?: ReactNode;
}) {
  return (
    <header className="relative isolate mb-7 flex flex-col gap-5 md:mb-9 md:flex-row md:items-end md:justify-between">
      {sweep && <Sweep />}
      <div className="min-w-0">
        <p className="label-caps">{label}</p>
        <h1 className="mt-2 font-serif text-[clamp(2.5rem,3.9vw,3.75rem)] leading-[1.02] text-ink">{title}</h1>
        {intro && <p className="mt-2.5 max-w-[68ch] text-[16px] leading-relaxed text-ink-2">{intro}</p>}
      </div>
      {children && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{children}</div>}
    </header>
  );
}

/** Section titles: the serif for editorial sections, the sans for working ones. */
export function SectionTitle({
  children,
  note,
  plain = false,
  id,
}: {
  children: ReactNode;
  note?: ReactNode;
  plain?: boolean;
  id?: string;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2
        id={id}
        className={plain ? "text-[17px] font-medium text-ink" : "font-serif text-[26px] italic leading-tight tracking-[-0.01em] text-ink"}
      >
        {children}
      </h2>
      {note && <span className="text-[14px] text-ink-2">{note}</span>}
    </div>
  );
}
