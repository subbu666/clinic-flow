import axios, { AxiosError } from "axios";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";

/**
 * Centralized Axios instance.
 * baseURL points to VITE_API_BASE_URL (e.g. http://localhost:5000/api)
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// ── Request interceptor: attach JWT from Zustand store ──────────────────────
api.interceptors.request.use(
  (config) => {
    const token = useAuth.getState().token;
    if (token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// ── Response interceptor: global error handling ──────────────────────────────
api.interceptors.response.use(
  (res) => res,
  (error: AxiosError<{ message?: string; success?: boolean }>) => {
    const status = error.response?.status;
    const message = error.response?.data?.message || error.message || "Something went wrong";

    if (status === 401) {
      useAuth.getState().logout();
      toast.error("Session expired. Please log in again.");
    } else if (status === 403) {
      toast.error("You don't have permission to perform this action.");
    } else if (status && status >= 500) {
      toast.error("Server error. Please try again later.");
    } else if (!error.response) {
      toast.error("Network error. Check your connection.");
    }
    // 4xx errors (400, 404, etc.) are thrown as-is so callers can handle them
    return Promise.reject(error);
  },
);

export default api;
