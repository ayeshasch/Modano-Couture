"use client";

import { useRef, useState, type ReactNode } from "react";
import { Check, ImagePlus, Loader2 } from "lucide-react";

/** Opens the file chooser and takes a dropped picture. The caller checks the file. */
export function useFilePicker(onFile: (file: File) => void, busy: boolean, accept = "image/jpeg,image/png") {
  const ref = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const input = (label: string) => (
    <input
      ref={ref}
      type="file"
      accept={accept}
      aria-label={label}
      className="hidden"
      onChange={(event) => {
        const file = event.target.files?.[0];
        if (file) onFile(file);
        event.target.value = "";
      }}
    />
  );
  return {
    over,
    open: () => ref.current?.click(),
    input,
    drop: {
      onDragOver: (event: React.DragEvent) => {
        event.preventDefault();
        setOver(true);
      },
      onDragLeave: () => setOver(false),
      onDrop: (event: React.DragEvent) => {
        event.preventDefault();
        setOver(false);
        const file = event.dataTransfer.files?.[0];
        if (file && !busy) onFile(file);
      },
    },
  };
}

/** The upload surface used wherever a picture is added. */
export default function Upload({
  label,
  title,
  hint,
  busy = false,
  done = false,
  onFile,
  className = "",
}: {
  label: string;
  title: ReactNode;
  hint: ReactNode;
  busy?: boolean;
  done?: boolean;
  onFile: (file: File) => void;
  className?: string;
}) {
  const picker = useFilePicker(onFile, busy);
  const Icon = busy ? Loader2 : done ? Check : ImagePlus;
  return (
    <>
      <button
        type="button"
        onClick={picker.open}
        disabled={busy}
        {...picker.drop}
        className={`flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed px-5 py-7 text-center transition-colors duration-300 disabled:cursor-wait ${
          picker.over ? "border-moss bg-wash" : "border-sage/70 hover:border-moss hover:bg-wash/60"
        } ${className}`}
      >
        <Icon className={`mb-1.5 h-6 w-6 text-moss ${busy ? "animate-spin" : ""}`} strokeWidth={1.4} aria-hidden />
        <span className="text-[15px] font-medium text-ink">{title}</span>
        <span className="text-[13.5px] leading-snug text-ink-2">{hint}</span>
      </button>
      {picker.input(label)}
    </>
  );
}
