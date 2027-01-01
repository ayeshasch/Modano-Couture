/** How a piece is worn. The server works it out from the name and category. */
export type Worn = "top" | "layer" | "bottom" | "full" | "extra" | "unknown";

export interface Wearable {
  source: string;
  id: string;
  title: string;
  worn: Worn;
  /** Larger numbers go over smaller ones. */
  place: number;
}

export const MAX_PIECES = 4;

const same = (a: Wearable, b: Wearable) => a.id === b.id && a.source === b.source;
export const isUpper = (piece: Wearable) => piece.worn === "top" || piece.worn === "layer";

/**
 * Add a piece to what is already worn, or take it off again.
 * Trousers replace trousers and a dress replaces a shirt and trousers, but a second top goes over the first.
 */
export function wear<T extends Wearable>(outfit: T[], piece: T): { outfit: T[]; removed: T[] } {
  if (outfit.some((worn) => same(worn, piece))) {
    return { outfit: outfit.filter((worn) => !same(worn, piece)), removed: [] };
  }
  const clashes = (worn: T) => {
    if (piece.worn === "full") return ["full", "bottom", "top"].includes(worn.worn);
    if (piece.worn === "bottom") return ["full", "bottom"].includes(worn.worn);
    return piece.worn === "top" && worn.worn === "full";
  };
  let kept = outfit.filter((worn) => !clashes(worn));
  // Two of a kind can be layered; a third takes the place of the one added last.
  const alike = kept.filter((worn) => worn.worn === piece.worn);
  if (alike.length >= 2) kept = kept.filter((worn) => !same(worn, alike[alike.length - 1]));
  if (kept.length >= MAX_PIECES) kept = kept.slice(0, MAX_PIECES - 1);
  const next = [...kept, piece].sort((a, b) => a.place - b.place);
  return { outfit: next, removed: outfit.filter((worn) => !kept.some((left) => same(left, worn))) };
}

/** Put the innermost upper piece on the outside. */
export function swapLayers<T extends Wearable>(outfit: T[]): T[] {
  const upper = outfit.filter(isUpper);
  const turned = [...upper.slice(1), upper[0]];
  let next = 0;
  return outfit.map((piece) => (isUpper(piece) ? turned[next++] : piece));
}

/** A short word beside each chosen piece. */
export function wornLabel(outfit: Wearable[], piece: Wearable): string {
  const upper = outfit.filter(isUpper);
  if (isUpper(piece) && upper.length > 1) {
    const at = upper.findIndex((worn) => same(worn, piece));
    return at === 0 ? "Underneath" : at === upper.length - 1 ? "On top" : "In between";
  }
  return { top: "Top", layer: "Outer layer", bottom: "Lower half", full: "Whole outfit", extra: "Accessory", unknown: "Piece" }[piece.worn];
}
