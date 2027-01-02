import axios, {
  AxiosError,
  AxiosInstance,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";
import { getFirebaseAuth } from "@/lib/firebase";
import { PREVIEW, tourAdapter } from "@/lib/tour";
import { useAuthStore } from "@/store/auth.store";

const configuredBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:5000/api/v1";
const baseURL = configuredBase.endsWith("/") ? configuredBase.slice(0, -1) : configuredBase;

const API: AxiosInstance = axios.create({
  baseURL,
  withCredentials: false,
  timeout: 90000,
  ...(PREVIEW && { adapter: tourAdapter }),
});

// A free online server sleeps when nobody visits. Call it as soon as the site opens,
// so it is already waking while the person reads the first page.
if (typeof window !== "undefined" && baseURL.startsWith("https://")) {
  void fetch(`${new URL(baseURL).origin}/health`, { mode: "no-cors" }).catch(() => undefined);
}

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

    if (typeof window !== "undefined" && !PREVIEW) {
      const currentUser = getFirebaseAuth().currentUser;
      if (currentUser && !config.headers.Authorization) {
        try {
          const token = await currentUser.getIdToken();
          config.headers.Authorization = `Bearer ${token}`;
        } catch (error) {
          const code = (error as { code?: string }).code;
          // The sign-in service being away says nothing about the person's sign-in.
          if (code === "auth/network-request-failed") {
            throw new AxiosError("Sign-in service unreachable", AxiosError.ERR_NETWORK, config);
          }
          await useAuthStore.getState().endSession();
          throw error;
        }
      }
    }

    return config;
  },
  (error: AxiosError) => Promise.reject(error),
);

API.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError<ErrorEnvelope>) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      const sent = String(error.config?.headers?.Authorization ?? "").replace("Bearer ", "");
      const current = await getFirebaseAuth().currentUser?.getIdToken().catch(() => null);
      // A late answer to an older sign-in must not end a newer one.
      if (!current || current === sent) await useAuthStore.getState().endSession();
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
