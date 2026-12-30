/** One hierarchy of buttons. `key` is the single most important action on a page. */
const LOOK = {
  key: "bg-key text-on-key hover:bg-key-hover disabled:bg-sunken disabled:text-ink-2",
  primary: "bg-fill text-white hover:bg-fill-hover disabled:bg-sunken disabled:text-ink-2",
  outline: "border border-line bg-transparent text-ink hover:border-sage hover:bg-wash disabled:opacity-50",
  quiet: "text-ink-2 hover:bg-sunken hover:text-ink disabled:opacity-50",
  remove: "text-ink-2 hover:bg-danger-wash hover:text-danger disabled:opacity-50",
  danger: "border border-danger-line text-danger hover:bg-danger-wash disabled:opacity-50",
  destroy: "bg-[#A8322B] text-white hover:bg-[#8F2822] disabled:opacity-50",
} as const;
const SIZE = {
  lg: "min-h-[52px] gap-2.5 px-7 text-[16px]",
  md: "min-h-11 gap-2 px-5 text-[15px]",
  sm: "min-h-10 gap-1.5 px-3.5 text-[14px]",
} as const;

export type ButtonLook = keyof typeof LOOK;
export type ButtonSize = keyof typeof SIZE;

/** For links that act as buttons. */
export function buttonClass(look: ButtonLook = "primary", size: ButtonSize = "md", extra = "") {
  return `inline-flex cursor-pointer items-center justify-center whitespace-nowrap rounded-full font-medium transition-[background-color,border-color,color,transform] duration-300 ease-settle active:scale-[0.985] disabled:cursor-not-allowed disabled:active:scale-100 ${LOOK[look]} ${SIZE[size]} ${extra}`;
}

/** An underlined link in running text. */
export const linkClass =
  "font-medium text-ink underline decoration-sage underline-offset-4 transition-colors hover:decoration-ink";
