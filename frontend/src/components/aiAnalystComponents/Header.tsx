export default function Header() {
  return (
    <header className="flex flex-col gap-4 border-b border-primary-soft pb-6 md:flex-row md:items-center md:justify-between">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary-dark">
          + Atelier AI Styling Engine
        </p>
        <h1 className="mt-2 font-serif text-3xl text-foreground">
          AI Fashion Stylist
        </h1>
        <p className="mt-1 text-sm text-foreground/60">
          Ask me to find an outfit, a colour, or a vibe — I&apos;ll show it on
          your avatar.
        </p>
      </div>
      <button className="rounded-full border border-primary-soft px-4 py-2 font-mono text-xs uppercase tracking-wider text-foreground/70 transition-colors hover:border-primary hover:text-primary-dark md:self-auto">
        Upload a photo to begin
      </button>
    </header>
  );
}
