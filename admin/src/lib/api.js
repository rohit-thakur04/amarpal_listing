import axios from "axios";

const base = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export const api = axios.create({
  baseURL: `${base}/api`,
  withCredentials: true, // send the login cookie
  timeout: 60_000, // free servers can take ~50s to wake up
});

/** Turn any error into a short, friendly sentence. */
export function errorMessage(err) {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.code === "ECONNABORTED") return "The server is taking too long. Please try again in a minute.";
  if (err?.message === "Network Error") return "Cannot reach the server. Check your internet connection.";
  if (err?.name === "CanceledError") return "Cancelled.";
  return err?.message || "Something went wrong. Please try again.";
}

// When the login expires, send the user back to the login page.
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => (onUnauthorized = fn);
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err?.config?.url || "";
    if (err?.response?.status === 401 && !url.startsWith("/auth/")) onUnauthorized();
    return Promise.reject(err);
  }
);
