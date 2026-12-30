import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";

const BOX =
  "w-full rounded-xl border border-line bg-surface text-[15px] text-ink outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-ink-3 hover:border-sage focus:border-moss focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--sage)_24%,transparent)] disabled:cursor-not-allowed disabled:opacity-60 read-only:bg-transparent aria-[invalid=true]:border-danger";

export function Input({ className = "", ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${BOX} min-h-11 px-3.5 ${className}`} {...rest} />;
}

export function Textarea({ className = "", ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${BOX} resize-y px-3.5 py-3 leading-relaxed ${className}`} {...rest} />;
}

export function Select({ className = "", children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={`relative block ${className}`}>
      <select className={`${BOX} min-h-11 cursor-pointer appearance-none truncate pl-3.5 pr-10`} {...rest}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-2" strokeWidth={1.6} aria-hidden />
    </span>
  );
}

/** A label above its control. Give `htmlFor` when the control has its own id. */
export function Field({
  label,
  htmlFor,
  hint,
  children,
  className = "",
}: {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const text = "mb-1.5 block text-[14px] text-ink-2";
  return (
    <div className={className}>
      {htmlFor ? (
        <>
          <label htmlFor={htmlFor} className={text}>
            {label}
          </label>
          {children}
        </>
      ) : (
        <label className="block">
          <span className={text}>{label}</span>
          {children}
        </label>
      )}
      {hint && <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-3">{hint}</p>}
    </div>
  );
}

export function Checkbox({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-relaxed text-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-[3px] h-[18px] w-[18px] shrink-0 cursor-pointer accent-key"
      />
      <span>{children}</span>
    </label>
  );
}

/** A slim slider whose line fills up to the handle. */
export function Range({ className = "", ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  const min = Number(rest.min ?? 0);
  const max = Number(rest.max ?? 100);
  const done = max > min ? ((Number(rest.value) - min) / (max - min)) * 100 : 0;
  return (
    <input
      type="range"
      className={`range ${className}`}
      style={{ "--done": `${Math.max(0, Math.min(100, done))}%` } as React.CSSProperties}
      {...rest}
    />
  );
}
