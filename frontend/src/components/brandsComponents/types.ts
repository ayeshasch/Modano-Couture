export type StyleTag = "All" | "Casual" | "Formal" | "Streetwear" | "Couture";

export interface Brand {
  id: string;
  initials: string;
  name: string;
  tagline: string;
}
