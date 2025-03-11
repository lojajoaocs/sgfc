import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

// Create axios instance with default config
const createAxiosInstance = (axiosConfig = {}) => {
  const axiosInstance = axios.create({
    baseURL: import.meta.env.VITE_BASE_URL_API || '',
    timeout: 10000, // 10 seconds timeout
    withCredentials: true, // For cookies if needed
    ...axiosConfig,
  });
  
  // Request interceptor for handling tokens, etc.
  axiosInstance.interceptors.request.use(
    (config) => {
      // You can add auth tokens here
      // const token = localStorage.getItem('token');
      // if (token) {
      //   config.headers.Authorization = `Bearer ${token}`;
      // }
      return config;
    },
    (error) => Promise.reject(error)
  );

  // Response interceptor for handling common errors
  axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
      // Handle common errors like 401 (Unauthorized)
      if (error.response && error.response.status === 401) {
        // Handle unauthorized error, e.g., redirect to login
        // window.location.href = '/login';
      }
      return Promise.reject(error);
    }
  );
  
  return axiosInstance;
};

/**
 * Hook for GET requests
 */
export const useGet = (endpoint, options = {}) => {
  const {
    params = {},
    headers = {},
    enabled = true,
    retryCount = 3,
    cacheTime = 300000, // 5 minutes (gcTime in v5)
    staleTime = 0,
    onSuccess = () => {},
    onError = () => {},
    transform = (data) => data,
    axiosConfig = {},
  } = options;
  
  // Build query key based on endpoint and params
  const queryKey = [endpoint, params];
  const axiosInstance = createAxiosInstance(axiosConfig);
  
  // Execute axios request
  const fetchData = async () => {
    try {
      const config = {
        method: 'GET',
        url: endpoint,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        params: Object.keys(params).length > 0 ? params : undefined,
      };

      const response = await axiosInstance(config);
      return transform(response.data);
    } catch (error) {
      // Format error for consistency
      const errorData = {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message,
      };
      throw errorData;
    }
  };
  
  return useQuery({
    queryKey,
    queryFn: fetchData,
    enabled,
    retry: retryCount,
    gcTime: cacheTime,
    staleTime,
    onSuccess,
    onError,
  });
};

/**
 * Base hook for mutation requests (POST, PUT, PATCH, DELETE)
 */
const useMutationBase = (method, endpoint, options = {}) => {
  const {
    headers = {},
    onSuccess = () => {},
    onError = () => {},
    transform = (data) => data,
    axiosConfig = {},
  } = options;
  
  const queryClient = useQueryClient();
  const axiosInstance = createAxiosInstance(axiosConfig);
  
  // Execute axios request
  const fetchData = async (body) => {
    try {
      const config = {
        method,
        url: endpoint,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        data: body,
      };

      const response = await axiosInstance(config);
      return transform(response.data);
    } catch (error) {
      // Format error for consistency
      const errorData = {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message,
      };
      throw errorData;
    }
  };
  
  return useMutation({
    mutationFn: fetchData,
    onSuccess: (data) => {
      // Invalidate relevant queries when mutation succeeds
      queryClient.invalidateQueries({
        queryKey: [endpoint.split('/').filter(Boolean)[0]]
      });
      onSuccess(data);
    },
    onError,
  });
};

/**
 * Hook for POST requests
 */
export const usePost = (endpoint, options = {}) => {
  return useMutationBase('POST', endpoint, options);
};

/**
 * Hook for PUT requests
 */
export const usePut = (endpoint, options = {}) => {
  return useMutationBase('PUT', endpoint, options);
};

/**
 * Hook for PATCH requests
 */
export const usePatch = (endpoint, options = {}) => {
  return useMutationBase('PATCH', endpoint, options);
};

/**
 * Hook for DELETE requests
 */
export const useDelete = (endpoint, options = {}) => {
  return useMutationBase('DELETE', endpoint, options);
};