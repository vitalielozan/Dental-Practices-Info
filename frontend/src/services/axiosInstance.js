// axiosInstance.js
import axios from 'axios';
import { BASE_URL, API_PATHS } from './apiPaths.js';

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

let tokenProvider = () => null;

export function setTokenProvider(provider) {
  tokenProvider = provider;
}

// Request Interceptor
axiosInstance.interceptors.request.use(
  (config) => {
    const accessToken = tokenProvider();
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    } else {
      delete config.headers.Authorization;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const { status } = error.response;
      if (status === 401 && error.config?.url !== API_PATHS.AUTH.LOGIN) {
        console.error('Unauthorized, redirecting to login...');
        window.location.href = '/login';
      } else if (status === 500) {
        console.error('Server error. Please try again later');
      }
    } else if (error.code === 'ECONNABORTED') {
      console.error('Request timeout. Please try again');
    } else {
      console.error('Network error:', error.message);
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
