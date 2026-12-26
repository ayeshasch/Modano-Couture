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
    <div className="rounded-2xl border border-[#E7E3DC] bg-white p-5">
      <div className="flex items-center gap-2 mb-2">
        <ScanFace className="h-4 w-4 text-[#9CAF88]" />
        <h2 className="text-[14px] font-bold text-[#000000]">Face scanning</h2>
      </div>
      <p className="text-[11.5px] text-[#9B9690] leading-relaxed mb-3">
        Upload a selfie or full-body portrait for colour analysis. Photos are checked, stripped of location metadata and kept private.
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
            ? "border-[#9CAF88] bg-[#9CAF88]/10"
            : hasUpload
              ? "border-[#9CAF88] border-solid bg-[#9CAF88]/5"
              : "border-[#E7E3DC] hover:border-[#9CAF88] hover:bg-[#9CAF88]/5")
        }
      >
        <div className={"w-9 h-9 rounded-full flex items-center justify-center " + (hasUpload ? "bg-[#EAF3DE]" : "bg-[#F7F5F1]")}>
          {uploading ? (
            <Loader2 className="h-4 w-4 text-[#9CAF88] animate-spin" />
          ) : hasUpload ? (
            <Check className="h-4 w-4 text-[#5C7A4E]" />
          ) : (
            <Upload className="h-4 w-4 text-[#9CAF88]" />
          )}
        </div>
        <span className={"text-[12.5px] font-bold " + (hasUpload ? "text-[#5C7A4E]" : "text-[#000000]")}>
          {uploading ? "Uploading photo…" : uploadedName ? uploadedName : "Upload your photo"}
        </span>
        <span className="text-[10.5px] text-[#9B9690]">
          {uploading
            ? "Verifying image and removing metadata…"
            : hasUpload
              ? "Uploaded securely - tap to replace"
              : "JPEG or PNG - up to 5 MB"}
        </span>
      </button>

      {error && (
        <p role="alert" className="mt-2.5 rounded-lg bg-red-50 px-3 py-2 text-[11px] text-red-600">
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
