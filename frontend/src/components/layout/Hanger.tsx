/** A clothes hanger, drawn to match the lucide icons, which have none. */
export default function Hanger({ className, strokeWidth = 1.6 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M9.4 6.6a2.6 2.6 0 1 1 3.7 2.35c-.7.33-1.1.85-1.1 1.55v.6" />
      <path d="M12 11.1 21 16.6c1.2.75.7 2.4-.7 2.4H3.7c-1.4 0-1.9-1.65-.7-2.4Z" />
    </svg>
  );
}
