import { api } from "@/config/ApiConfig";

export interface TailorRequest {
  id: string;
  garment_type: string;
  measurements_note: string;
  budget_pkr: number;
  status: string;
  created_at: string;
}

export async function listTailorRequests(): Promise<TailorRequest[]> {
  return (await api.get<{ items: TailorRequest[] }>("/tailor-requests")).data.items;
}

export async function sendTailorRequest(
  payload: Pick<TailorRequest, "garment_type" | "measurements_note" | "budget_pkr">,
): Promise<void> {
  await api.post("/tailor-requests", payload);
}
