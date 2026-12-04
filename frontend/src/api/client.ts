
import axios from 'axios';

const API_ORIGIN = (
  import.meta.env.VITE_API_URL || ''
).replace(/\/+$/, '');

const api = axios.create({
  baseURL: API_ORIGIN
    ? `${API_ORIGIN}/api/v1`
    : '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sentinel_token');

  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Handle unauthorized responses
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('sentinel_token');
      localStorage.removeItem('sentinel_user');
      localStorage.removeItem('sentinel_user_type');

      if (!window.location.pathname.includes('/login')) {
        if (window.location.pathname.startsWith('/employee')) {
          window.location.href = '/employee/login';
        } else {
          window.location.href = '/login';
        }
      }
    }

    return Promise.reject(err);
  }
);

export default api;
