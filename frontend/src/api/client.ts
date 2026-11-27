import axios from 'axios';

const api = axios.create({
  baseURL: '/api/v1',  // All API calls go through /api/v1/* prefix
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sentinel_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('sentinel_token');
      // Only redirect if not already on login page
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
