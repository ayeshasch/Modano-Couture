// components/avatarComponents/FaceScanCard.tsx
"use client";

import { useRef, useState } from "react";
import { ScanFace, Upload, Check, Loader2 } from "lucide-react";

interface FaceScanCardProps {
  onUpload?: (file: File) => void;
  uploading?: boolean;
  uploadedName?: string | null;
  error?: string | null;
}

export default function FaceScanCard({
  onUpload,
  uploading = false,
  uploadedName = null,
  error = null,
}: FaceScanCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const accept = (file: File) => {
    if (uploading) return;
    onUpload?.(file);
  };

  const hasUpload = Boolean(uploadedName) && !uploading;

  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex items-center gap-2 mb-2">
        <ScanFace className="h-4 w-4 text-moss" />
        <h2 className="text-[14px] font-bold text-ink">Your photo</h2>
      </div>
      <p className="text-[11.5px] text-ink-3 leading-relaxed mb-3">
        A clear photo from head to knees works best. Location details are removed and it stays private to you.
      </p>

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) accept(f);
        }}
        className={
          "w-full border-[1.5px] border-dashed rounded-xl py-6 px-4 flex flex-col items-center gap-2 transition-colors disabled:cursor-wait " +
          (dragging
            ? "border-sage bg-sage/10"
            : hasUpload
              ? "border-sage border-solid bg-sage/5"
              : "border-line hover:border-sage hover:bg-sage/5")
        }
      >
        <div className={"w-9 h-9 rounded-full flex items-center justify-center " + (hasUpload ? "bg-wash" : "bg-canvas")}>
          {uploading ? (
            <Loader2 className="h-4 w-4 text-moss animate-spin" />
          ) : hasUpload ? (
            <Check className="h-4 w-4 text-moss" />
          ) : (
            <Upload className="h-4 w-4 text-moss" />
          )}
        </div>
        <span className={"text-[12.5px] font-bold " + (hasUpload ? "text-moss" : "text-ink")}>
          {uploading ? "Uploading photo…" : uploadedName ? uploadedName : "Upload your photo"}
        </span>
        <span className="text-[10.5px] text-ink-3">
          {uploading
            ? "Verifying image and removing metadata…"
            : hasUpload
              ? "Uploaded securely - tap to replace"
              : "JPEG or PNG - up to 5 MB"}
        </span>
      </button>

      {error && (
        <p role="alert" className="mt-2.5 rounded-lg bg-danger-wash px-3 py-2 text-[11px] text-danger">
          {error}
        </p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) accept(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}
