import type { ReactNode } from "react";

/** Every garment picture in the app: one proportion, one ground, one quiet movement. */
export default function GarmentPicture({
  src,
  alt,
  children,
  cover = false,
  className = "",
}: {
  src: string;
  alt: string;
  /** Small labels or actions that sit on the picture. */
  children?: ReactNode;
  /** The member's own photos fill the frame; catalogue drawings are shown whole. */
  cover?: boolean;
  className?: string;
}) {
  return (
    <div className={`group/picture relative aspect-square overflow-hidden rounded-2xl bg-paper dark:brightness-[0.93] ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img
        src={src}
        alt={alt}
        loading="lazy"
        className={`h-full w-full transition-transform duration-700 ease-settle motion-safe:group-hover/picture:scale-[1.035] ${cover ? "object-cover" : "object-contain"}`}
      />}
      {children}
    </div>
  );
}

/** A label on a picture. The ground stays light in both themes, so the ink stays dark. */
export const pictureLabel = "rounded-full bg-[#FDFCFA]/90 px-2.5 py-1 text-[13px] leading-snug text-[#181917]";
