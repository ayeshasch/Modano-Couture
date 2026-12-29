export interface Tailor {
  id: string;
  name: string;
  specialty: string;
  initials: string;
}

export interface OrderFormData {
  tailorId: string;
  fabric: string;
  occasion: string;
  details: string;
  allocatedCash: number;
}
