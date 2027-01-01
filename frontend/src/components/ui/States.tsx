import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import Button from "./Button";

export function Loading({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-3 py-10 text-[15px] text-ink-2">
      <Loader2 className="h-[18px] w-[18px] animate-spin text-moss" aria-hidden /> {children}
    </p>
  );
}

/** Holds the space that pictures will fill, so nothing jumps when they arrive. */
export function TileSkeletons({ count, className }: { count: number; className: string }) {
  return (
    <div className={className} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <div className="skeleton aspect-square rounded-2xl" />
          <div className="skeleton mt-3 h-4 w-3/4 rounded" />
          <div className="skeleton mt-2 h-3.5 w-1/3 rounded" />
        </div>
      ))}
    </div>
  );
}

/** A part of the page that could not be loaded, with a way to try again. */
export function Problem({
  children,
  onRetry,
  retryLabel = "Try again",
}: {
  children: ReactNode;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-danger-wash px-5 py-4 text-[15px] text-danger">
      <p>{children}</p>
      {onRetry && (
        <Button look="danger" size="sm" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </div>
  );
}

/** Something the person just did that needs correcting. */
export function ErrorNote({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p role="alert" className={`reveal rounded-xl bg-danger-wash px-4 py-3 text-[14.5px] leading-relaxed text-danger ${className}`}>
      {children}
    </p>
  );
}

export function Empty({ title, children, action, className = "" }: { title: string; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col items-start border-y border-line py-12 ${className}`}>
      <p className="font-serif text-[26px] italic leading-tight text-ink">{title}</p>
      {children && <p className="mt-2 max-w-[52ch] text-[15px] leading-relaxed text-ink-2">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
