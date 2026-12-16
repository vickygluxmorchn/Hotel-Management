import axios from "axios";

export const API_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://127.0.0.1:8000/api" : "/api");

export const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("lux_access");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !window.location.pathname.startsWith("/login")) {
      localStorage.clear();
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export function errorMessage(err) {
  const data = err?.response?.data;
  if (!err?.response) return "Cannot reach the server. Make sure the Django backend is running.";
  if (!data) return "Something went wrong. Please try again.";
  if (typeof data === "string") return data;
  if (data.detail) return data.detail;
  const [field, value] = Object.entries(data)[0] || [];
  if (!field) return "Something went wrong. Please try again.";
  const text = Array.isArray(value) ? value[0] : value;
  return field === "non_field_errors" ? String(text) : `${field.replace(/_/g, " ")}: ${text}`;
}
