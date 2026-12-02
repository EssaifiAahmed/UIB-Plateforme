import axios from 'axios';
import { API_URL } from '../lib/api';

export const financeApi = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to inject token
financeApi.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export const getDossiersFinanciers = async () => {
  const response = await financeApi.get('/finance/dossiers');
  // API returns { data: [...] }
  return response.data.data;
};
