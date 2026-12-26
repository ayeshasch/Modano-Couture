// components/colorPalleteCompoenets/seasonData.ts
export interface SeasonInfo {
  name: string;
  accuracy: number;
  undertone: string;
  contrast: string;
  seasonType: string;
  avatarUrl: string;
  swatches: { name: string; hex: string }[];
  avoid: { name: string; hex: string }[];
}

export const SEASON_DATA: Record<string, SeasonInfo> = {
  "Warm Autumn": {
    name: "Warm Autumn",
    accuracy: 96,
    undertone: "Golden warm",
    contrast: "Medium-high",
    seasonType: "True Autumn",
    avatarUrl: "https://randomuser.me/api/portraits/women/65.jpg",
    swatches: [
      { name: "Terracotta", hex: "#C85C46" },
      { name: "Olive green", hex: "#6F7F66" },
      { name: "Burnt sienna", hex: "#E07A5F" },
      { name: "Soft ivory", hex: "#F2E9E1" },
      { name: "Sage forest", hex: "#4B5B42" },
      { name: "Mustard gold", hex: "#D9A95B" },
      { name: "Rich rust", hex: "#8F3A27" },
      { name: "Tawny brown", hex: "#7E5844" },
      { name: "Warm taupe", hex: "#B8A18F" },
      { name: "Plum couture", hex: "#5C3E4C" },
      { name: "Clay earth", hex: "#A87262" },
      { name: "Copper shimmer", hex: "#C28D5A" },
    ],
    avoid: [
      { name: "Vibrant cyan", hex: "#00F9FF" },
      { name: "Neon magenta", hex: "#FF00E6" },
      { name: "Icy lilac", hex: "#E3D3FF" },
      { name: "Electric blue", hex: "#0033FF" },
    ],
  },
  "Cool Summer": {
    name: "Cool Summer",
    accuracy: 94,
    undertone: "Rosy cool",
    contrast: "Low-medium",
    seasonType: "True Summer",
    avatarUrl: "https://randomuser.me/api/portraits/women/12.jpg",
    swatches: [
      { name: "Powder blue", hex: "#A8C4D4" },
      { name: "Dusty rose", hex: "#C9A0A8" },
      { name: "Soft lavender", hex: "#B7AED1" },
      { name: "Slate gray", hex: "#7A8B96" },
      { name: "Cool mint", hex: "#9FC4B8" },
      { name: "Mauve", hex: "#9C7C8C" },
      { name: "Sky blue", hex: "#7FA8C9" },
      { name: "Soft white", hex: "#F0F1ED" },
      { name: "Cocoa gray", hex: "#8B8178" },
      { name: "Plum mist", hex: "#83738D" },
      { name: "Periwinkle", hex: "#8C9BC4" },
      { name: "Silver sage", hex: "#A9B3A6" },
    ],
    avoid: [
      { name: "Neon orange", hex: "#FF6A00" },
      { name: "Golden yellow", hex: "#FFD200" },
      { name: "Burnt rust", hex: "#A6431A" },
      { name: "Warm khaki", hex: "#A89968" },
    ],
  },
  "Bright Spring": {
    name: "Bright Spring",
    accuracy: 92,
    undertone: "Clear warm",
    contrast: "High",
    seasonType: "True Spring",
    avatarUrl: "https://randomuser.me/api/portraits/women/44.jpg",
    swatches: [
      { name: "Coral red", hex: "#FF6F5E" },
      { name: "Turquoise", hex: "#3FC1C9" },
      { name: "Sunny yellow", hex: "#FFD93D" },
      { name: "Grass green", hex: "#7AC74F" },
      { name: "Hot pink", hex: "#FF5DA2" },
      { name: "Aqua blue", hex: "#3BA7DB" },
      { name: "Tangerine", hex: "#FF914D" },
      { name: "Bright violet", hex: "#9B6FE0" },
      { name: "Lime", hex: "#B6E04A" },
      { name: "Clear teal", hex: "#2FB6A3" },
      { name: "Watermelon", hex: "#FF4D6D" },
      { name: "Cobalt", hex: "#3D5AFE" },
    ],
    avoid: [
      { name: "Muddy olive", hex: "#7A7256" },
      { name: "Dusty brown", hex: "#8B7765" },
      { name: "Faded beige", hex: "#D8CFC0" },
      { name: "Charcoal gray", hex: "#4A4A4A" },
    ],
  },
  "Deep Winter": {
    name: "Deep Winter",
    accuracy: 95,
    undertone: "Cool deep",
    contrast: "Very high",
    seasonType: "True Winter",
    avatarUrl: "https://randomuser.me/api/portraits/women/28.jpg",
    swatches: [
      { name: "Deep black", hex: "#1A1A1A" },
      { name: "Crimson", hex: "#A30B37" },
      { name: "Emerald", hex: "#0B5345" },
      { name: "Royal blue", hex: "#1A3FA0" },
      { name: "Pure white", hex: "#FAFAFA" },
      { name: "Plum", hex: "#4A1E45" },
      { name: "Charcoal", hex: "#2E2E2E" },
      { name: "Magenta", hex: "#9B1B5A" },
      { name: "Ice blue", hex: "#6FB7D9" },
      { name: "Forest green", hex: "#1B4332" },
      { name: "Burgundy", hex: "#5E1A22" },
      { name: "Silver gray", hex: "#9CA3A8" },
    ],
    avoid: [
      { name: "Pastel peach", hex: "#FFD9C2" },
      { name: "Light beige", hex: "#E8DCC8" },
      { name: "Muted yellow", hex: "#D9C97A" },
      { name: "Camel tan", hex: "#C9A876" },
    ],
  },
};