export interface Tailor {
  id: string;
  name: string;
  specialty: string;
  tier: string;           // "MASTER DRAPER" | "BESPOKE EXPERT" | "RISING TALENT"
  rating: number;
  avatarUrl?: string;     // optional real image, falls back to initials
  initials: string;
}

export interface OrderFormData {
  tailorId: string;
  fabric: string;
  occasion: string;
  details: string;
  allocatedCash: number;
}
