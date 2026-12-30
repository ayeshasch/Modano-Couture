import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { buttonClass, type ButtonLook, type ButtonSize } from "./buttonStyles";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  look?: ButtonLook;
  size?: ButtonSize;
  icon?: ReactNode;
  busy?: boolean;
};

/** While busy the icon turns into a spinner of the same size, so nothing moves. */
export default function Button({ look, size, icon, busy, className, children, type = "button", ...rest }: Props) {
  return (
    <button type={type} aria-busy={busy || undefined} className={buttonClass(look, size, className)} {...rest}>
      {busy ? <Loader2 className="h-[1.1em] w-[1.1em] animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

/** Icon-only, always with a name for screen readers. */
export function IconButton({
  label,
  look = "quiet",
  busy,
  children,
  className = "",
  ...rest
}: Omit<Props, "icon" | "size"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-40 ${
        look === "remove" ? "text-ink-2 hover:bg-danger-wash hover:text-danger" : "text-ink-2 hover:bg-sunken hover:text-ink"
      } ${className}`}
      {...rest}
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : children}
    </button>
  );
}
