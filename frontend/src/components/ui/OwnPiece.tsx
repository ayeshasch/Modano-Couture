import type { ReactNode } from "react";
import Button from "./Button";
import GarmentPicture, { pictureLabel } from "./Garment";

export const OWN_GRID = "grid grid-cols-1 gap-x-6 gap-y-9 min-[480px]:grid-cols-2 xl:grid-cols-3";

/** One of the member's own listings, with its state and what can be done with it. */
export default function OwnPiece({
  testId,
  image,
  name,
  state,
  price,
  lines,
  note,
  locked,
  editing,
  archiving,
  onEdit,
  onArchive,
}: {
  testId: string;
  image: string;
  name: string;
  state: string;
  price: string;
  lines: ReactNode[];
  note?: ReactNode;
  /** Archived and sold pieces cannot change any more. */
  locked: boolean;
  editing: boolean;
  archiving: boolean;
  onEdit: () => void;
  onArchive: () => void;
}) {
  return (
    <li data-testid={testId} className="reveal flex flex-col">
      <GarmentPicture
        src={image}
        alt={`Garment image for ${name}`}
        cover
        className={`${locked ? "opacity-60" : ""} ${editing ? "outline-2 outline-offset-[3px] outline-moss" : ""}`}
      >
        <span className={`absolute left-3 top-3 ${pictureLabel}`}>{state}</span>
      </GarmentPicture>
      <h3 className="mt-3.5 break-words text-[16px] leading-snug text-ink">{name}</h3>
      <p className="mt-1 text-[15px] tabular-nums text-ink">{price}</p>
      {lines.map((line, index) => (
        <p key={index} className="mt-0.5 text-[14px] leading-relaxed text-ink-2">
          {line}
        </p>
      ))}
      {note}
      <div className="-ml-3 mt-auto flex gap-1 pt-2.5">
        <Button look="quiet" size="sm" disabled={locked} onClick={onEdit}>
          Edit
        </Button>
        <Button look="remove" size="sm" disabled={locked || archiving} busy={archiving} onClick={onArchive}>
          {archiving ? "Archiving…" : "Archive"}
        </Button>
      </div>
    </li>
  );
}
