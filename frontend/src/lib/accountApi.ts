import API from "@/config/ApiConfig";

export interface AccountDeletionResponse {
  deleted: boolean;
  profile_deleted: boolean;
  photos_deleted: number;
  garment_images_deleted: number;
  products_deleted: number;
  thrift_listings_deleted: number;
  blobs_deleted: number;
}

export async function deleteAccount(): Promise<AccountDeletionResponse> {
  const response = await API.delete<AccountDeletionResponse>("/account");
  return response.data;
}
