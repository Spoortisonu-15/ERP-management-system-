import axios from 'axios';
import { toast } from 'react-toastify';

const baseURL = (typeof process !== 'undefined' && process.env?.VITE_API_URL) || '/api';

const axiosInstance = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

let storeRef = null;
export const injectStore = (store) => {
  storeRef = store;
};

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('erp_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isAuthRoute = error.config?.url?.includes('/login') || error.config?.url?.includes('/register');

    if (status === 401 && !isAuthRoute) {
      localStorage.removeItem('erp_token');
      localStorage.removeItem('erp_user');
      if (storeRef) {
        storeRef.dispatch({ type: 'auth/logout' });
      }
      toast.error('Session expired. Please log in again.');
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
