import axios from "axios";

// Keep local development compatible with the Vite /api proxy while requiring
// an explicit Vercel backend origin for production deployments.
const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
if (import.meta.env.PROD && !configuredApiUrl) {
  throw new Error("VITE_API_URL must be configured for the production frontend.");
}

export const API_BASE_URL = (configuredApiUrl || "")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  withCredentials: true,
});

export function getApiErrorMessage(error, fallback = "Something went wrong.") {
  const response = error?.response?.data;
  if (typeof response === "string" && response.trim()) return response;
  if (typeof response?.message === "string" && response.message.trim()) {
    return response.message;
  }
  if (typeof response?.error === "string" && response.error.trim()) {
    return response.error;
  }
  if (typeof response?.error?.message === "string" && response.error.message.trim()) {
    return response.error.message;
  }
  if (typeof error?.message === "string" && error.message.trim()) {
    return error.message;
  }
  return fallback;
}
