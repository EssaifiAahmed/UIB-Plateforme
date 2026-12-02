import axios from 'axios';

const PRODUCTION_ERP_API_URL = 'https://api-erp-uib-prod-bfezahabdudcddhb.spaincentral-01.azurewebsites.net/api';

const getDefaultErpApiUrl = () => {
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  return host === 'localhost' || host === '127.0.0.1' ? 'http://localhost:3005/api' : PRODUCTION_ERP_API_URL;
};

const ERP_API_URL = (import.meta.env.VITE_ERP_API_URL || getDefaultErpApiUrl()).replace(/\/$/, '');

export const erpApi = axios.create({
  baseURL: ERP_API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const clearExpiredSession = () => {
  localStorage.removeItem("is_logged_in");
  localStorage.removeItem("access_token");
  localStorage.removeItem("logged_user_email");
  localStorage.removeItem("logged_user_name");
  localStorage.removeItem("logged_user_phone");
  localStorage.removeItem("logged_user_roles");
  localStorage.removeItem("logged_user_compte_id");
  localStorage.removeItem("logged_user_personne_id");
  localStorage.removeItem("logged_user_role_principal");
  window.dispatchEvent(new Event("auth-change"));
};

const isJwtExpired = (token: string) => {
  try {
    const payload = JSON.parse(atob(token.split(".")[1] || ""));
    return typeof payload.exp === "number" && payload.exp * 1000 <= Date.now();
  } catch {
    return false;
  }
};

const redirectToLogin = () => {
  if (window.location.pathname !== "/login-register") {
    window.location.href = "/login-register";
  }
};

// Intercepteur pour injecter le token JWT de façon réactive
erpApi.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      if (isJwtExpired(token)) {
        clearExpiredSession();
        redirectToLogin();
        return Promise.reject(new Error("Session expirée."));
      }
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

erpApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401 && localStorage.getItem("access_token")) {
      clearExpiredSession();
      redirectToLogin();
    }
    return Promise.reject(error);
  },
);
