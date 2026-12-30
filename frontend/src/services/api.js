import axios from "axios";

export const SESSION_ENDED = "raveos:session-ended";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("raveos_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Only the session in use counts: a late answer to an older token must not end a new session.
    const token = localStorage.getItem("raveos_token");
    if (error.response?.status === 401 && token && error.config?.headers?.Authorization === `Bearer ${token}`) {
      window.dispatchEvent(new Event(SESSION_ENDED));
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error, fallback = "Something went wrong") {
  const data = error.response?.data;
  const details = data?.details;
  if (Array.isArray(details) && details.length > 0) {
    return details.join(" · ");
  }
  return data?.message || error.message || fallback;
}

export default api;
