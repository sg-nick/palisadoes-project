import axios from "axios";

// The public frontend runs on GitHub Pages, where localhost would point to
// the visitor's own device. Use the Render service as the production default;
// local development can still override it with REACT_APP_BACKEND_URL.
const BASE = (process.env.REACT_APP_BACKEND_URL || "https://palisadoes-api.onrender.com").replace(/\/$/, "");
export const API = `${BASE}/api`;

export const api = axios.create({ baseURL: API });

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem("pali_admin_token");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (
      err.response?.status === 401 &&
      window.location.pathname.startsWith("/admin") &&
      window.location.pathname !== "/admin/login"
    ) {
      localStorage.removeItem("pali_admin_token");
      localStorage.removeItem("pali_admin_username");
      window.location.assign("/admin/login");
    }
    return Promise.reject(err);
  }
);
