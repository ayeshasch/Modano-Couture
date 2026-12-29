import axios, {
  AxiosError,
  AxiosInstance,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";
import { getFirebaseAuth } from "@/lib/firebase";
import { useAuthStore } from "@/store/auth.store";

const configuredBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:5000/api/v1";
const baseURL = configuredBase.endsWith("/") ? configuredBase.slice(0, -1) : configuredBase;

const API: AxiosInstance = axios.create({
  baseURL,
  withCredentials: false,
  timeout: 90000,
});

type ErrorEnvelope = {
  error?: {
    code?: string;
    message?: string;
  };
};

API.interceptors.request.use(
  async (config: InternalAxiosRequestConfig): Promise<InternalAxiosRequestConfig> => {
    const isFormData = typeof FormData !== "undefined" && config.data instanceof FormData;

    if (isFormData) {
      delete config.headers["Content-Type"];
    } else if (!config.headers["Content-Type"]) {
      config.headers["Content-Type"] = "application/json";
    }

    if (typeof window !== "undefined") {
      try {
        const currentUser = getFirebaseAuth().currentUser;
        if (currentUser && !config.headers.Authorization) {
          const token = await currentUser.getIdToken();
          config.headers.Authorization = `Bearer ${token}`;
        }
      } catch {
        // Request proceeds unauthenticated; the API returns 401 if auth is required.
      }
    }

    return config;
  },
  (error: AxiosError) => Promise.reject(error),
);

API.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError<ErrorEnvelope>) => {
    const status = error.response?.status;

    if (status === 401 && typeof window !== "undefined") {
      useAuthStore.getState().clearAuth();
      const path = window.location.pathname;
      if (!path.includes("/sign-in") && !path.includes("/sign-up")) {
        window.location.assign("/sign-in");
      }
    }

    return Promise.reject(error);
  },
);

export function getApiErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (axios.isAxiosError(error)) {
    const envelope = error.response?.data as ErrorEnvelope | undefined;
    if (envelope?.error?.message) return envelope.error.message;
    if (error.code === "ECONNABORTED") return "The request timed out. Please retry.";
    if (!error.response) return "Cannot reach the server. Check that the backend is running.";
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export default API;
export { API as api };
