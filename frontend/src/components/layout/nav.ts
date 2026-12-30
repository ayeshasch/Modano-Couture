import { LayoutGrid, Palette, Recycle, Scissors, ShoppingBag, ShoppingCart, Sparkles, Store, User2, Wallet, WandSparkles } from "lucide-react";
import type { ComponentType } from "react";
import Hanger from "./Hanger";

export type NavIcon = ComponentType<{ className?: string; strokeWidth?: number }>;
export type NavItem = { path: string; label: string; icon: NavIcon };

export const ATELIER: NavItem[] = [
  { path: "/dashboard", label: "Overview", icon: LayoutGrid },
  { path: "/avatar", label: "Avatar Studio", icon: User2 },
  { path: "/try-on", label: "Virtual Try-On", icon: WandSparkles },
  { path: "/wardrobe", label: "Wardrobe", icon: Hanger },
  { path: "/color-palette", label: "Colour Palette", icon: Palette },
  { path: "/ai-personal-stylist", label: "AI Stylist", icon: Sparkles },
];

export const SHOP: NavItem[] = [
  { path: "/brands", label: "Shop", icon: ShoppingBag },
  { path: "/seller", label: "Seller Studio", icon: Store },
  { path: "/thrift", label: "Thrift Archive", icon: Recycle },
  { path: "/tailor", label: "Bespoke Tailor", icon: Scissors },
  { path: "/cart", label: "Cart", icon: ShoppingCart },
  { path: "/wallet", label: "Wallet", icon: Wallet },
];
