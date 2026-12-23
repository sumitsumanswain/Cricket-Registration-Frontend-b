import axios from "axios";

const productionApiUrl = "https://cricket-registration-backend-d.onrender.com";
const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const apiUrl = configuredApiUrl || (import.meta.env.PROD ? productionApiUrl : "");

export const API_BASE_URL = apiUrl
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const requestId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  config.headers.set("x-request-id", requestId);
  config.metadata = { requestId, startedAt: performance.now() };
  console.info(`[API ${requestId}] ${config.method?.toUpperCase()} ${config.url} started`);
  return config;
});

api.interceptors.response.use(
  (response) => {
    const metadata = response.config.metadata;
    const durationMs = metadata ? Math.round(performance.now() - metadata.startedAt) : undefined;
    console.info(`[API ${metadata?.requestId || response.headers["x-request-id"] || "unknown"}] ${response.config.method?.toUpperCase()} ${response.config.url} completed in ${durationMs ?? "?"}ms with ${response.status}`);
    return response;
  },
  (error) => {
    const config = error.config || {};
    const metadata = config.metadata;
    const durationMs = metadata ? Math.round(performance.now() - metadata.startedAt) : undefined;
    console.warn(`[API ${metadata?.requestId || "unknown"}] ${config.method?.toUpperCase() || "REQUEST"} ${config.url || "unknown"} failed after ${durationMs ?? "?"}ms`, error.code || error.response?.status || error.message);
    return Promise.reject(error);
  },
);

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
