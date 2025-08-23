
import axios from 'axios';

const BASE_URL_API = import.meta.env.VITE_BASE_URL_API;

export const instance = axios.create({
    withCredentials: true,
    baseURL: BASE_URL_API,
});

// Request interceptor to add token to headers
instance.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor to handle auth errors
instance.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Clear invalid token
            localStorage.removeItem('token');
            
            // Only redirect if not already on login page
            if (window.location.pathname !== '/' && window.location.pathname !== '/login') {
                console.warn('Authentication failed, redirecting to login');
                window.location.href = '/';
            }
        }
        return Promise.reject(error);
    }
);
