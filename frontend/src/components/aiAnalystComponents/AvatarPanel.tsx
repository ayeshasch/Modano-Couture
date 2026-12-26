// components/aiAnalystComponents/AvatarPanel.tsx
"use client";

import { useRef } from "react";
import { Plus, Upload } from "lucide-react";

interface AvatarPanelProps {
  photoUrl: string | null;
  onUpload: (file: File) => void;
  triedOutfits: string[];
}

export default function AvatarPanel({ photoUrl, onUpload, triedOutfits }: AvatarPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUpload(file);
  };

  return (
    <section className="flex flex-col rounded-2xl border border-[#E7E3DC] bg-white min-h-[420px] md:min-h-[600px]">
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#E7E3DC]">
        <div>
          <h2 className="text-[14px] font-bold text-[#000000]">Your avatar</h2>
          <p className="text-[11px] text-[#9B9690] mt-0.5">
            {photoUrl ? "Outfit applied" : "No outfit applied yet"}
          </p>
        </div>
        <button
          onClick={() => inputRef.current?.click()}
          className="flex items-center gap-1.5 rounded-full border border-[#E7E3DC] px-3 py-1.5 text-[11px] font-medium text-[#6A6A66] transition-colors hover:border-[#9CAF88] hover:text-[#5C7A4E]"
        >
          <Upload className="h-3 w-3" /> Upload
        </button>
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      </div>

      <div className="flex-1 p-5">
        {photoUrl ? (
          <img src={photoUrl} alt="Your avatar" className="h-[320px] md:h-[500px] w-full rounded-xl object-contain" />
        ) : (
          <button
            onClick={() => inputRef.current?.click()}
            className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-xl bg-[#9CAF8820] text-center"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#5C7A4E] border border-[#E7E3DC]">
              <Plus className="h-4 w-4" />
            </span>
            <span className="text-[13px] font-bold text-[#000000]">Add your photo</span>
            <span className="max-w-[200px] text-[11px] leading-relaxed text-[#9B9690]">
              Upload a full-length photo and I&apos;ll style outfits onto it as we chat.
            </span>
          </button>
        )}
      </div>

      <div className="border-t border-[#E7E3DC] px-5 py-3">
        <p className="text-[10px] font-medium uppercase tracking-wide text-[#9B9690] mb-2">
          Tried outfits
        </p>
        {triedOutfits.length === 0 ? (
          <p className="text-[11px] text-[#9B9690]">Items you try on appear here</p>
        ) : (
          <div className="flex gap-2 overflow-x-auto">
            {triedOutfits.map((item, i) => (
              <div
                key={i}
                title={item}
                className="h-12 w-12 flex-shrink-0 rounded-lg bg-[#9CAF88]/15 border border-[#E7E3DC]"
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}