import { useState, useEffect, useCallback, useRef } from 'react';
import { instance } from '../services/axios';
import { toast } from 'react-toastify';
import { errorToastObject, successToastObject } from '../utils/toastObject';

// Cache utility functions - extracted to reduce duplication
const createCacheHelpers = (cacheRef, opts) => {
  return {
    isValid: (timestamp) => 
      opts.useCache && timestamp > 0 && (Date.now() - timestamp < opts.cacheTime),
    
    invalidate: () => {
      cacheRef.current = {
        ...cacheRef.current,
        timestamp: 0,
        singleUsers: {},
        storeUsers: {},
        storesTimestamp: 0
      };
    },
    
    invalidateUser: (userId) => {
      if (cacheRef.current.singleUsers[userId]) {
        delete cacheRef.current.singleUsers[userId];
      }
    }
  };
};

// API request handler with consistent error handling
const apiRequest = async (requestFn, errorMessage, setError = null) => {
  try {
    const response = await requestFn();
    return response;
  } catch (error) {
    console.error(errorMessage, error);
    if (setError) setError(error);
    toast.error(error.response?.data?.message || errorMessage, errorToastObject);
    throw error;
  }
};

// FormData builder utility
const buildFormData = (data, id = null) => {
  const formData = new FormData();
  
  if (id !== null) {
    formData.append('id', id);
  }
  
  // Add all form fields to FormData
  Object.keys(data).forEach(key => {
    if (key !== 'profile_img' || typeof data[key] !== 'object') {
      formData.append(key, data[key]);
    }
  });
  
  // Add profile image if it exists and is a File object
  if (data.profile_img && data.profile_img instanceof File) {
    formData.append('profile_img', data.profile_img);
  }
  
  return formData;
};

/**
 * Enhanced hook for managing collaborator data with caching, pagination, and comprehensive API operations
 * @param {Object} options - Configuration options
 * @param {boolean} options.initialFetch - Whether to fetch data on mount
 * @param {number} options.pageSize - Number of items per page
 * @param {number} options.cacheTime - Cache duration in milliseconds
 * @param {boolean} options.useCache - Whether to use caching
 * @param {boolean} options.checkAdminOnLoad - Whether to check admin status on load
 * @returns {Object} - Hook API with state and methods
 */
export const useColaboradores = (options = {}) => {
  // Default options
  const defaultOptions = {
    initialFetch: true,
    pageSize: 50,
    cacheTime: 5 * 60 * 1000, // 5 minutes
    useCache: true, // Allow disabling cache for backward compatibility
    checkAdminOnLoad: false
  };
  
  const opts = { ...defaultOptions, ...options };
  
  // State
  const [colaboradores, setColaboradores] = useState([]);
  const [isLoading, setIsLoading] = useState(false); // Changed from opts.initialFetch to false to prevent initial loading state
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: opts.pageSize,
    totalItems: 0,
    totalPages: 1
  });
  const [isAdmin, setIsAdmin] = useState(false);
  
  // Refs to track fetch status and prevent loops
  const isFetchingRef = useRef(false);
  const initialFetchDoneRef = useRef(false);
  
  // Cache reference
  const cacheRef = useRef({
    timestamp: 0,
    data: [],
    singleUsers: {}, // Cache for individual user fetches
    storeUsers: {}, // Cache for store users
    isAdminChecked: false,
    isAdminValue: false,
    isAdminTimestamp: 0,
    storesTimestamp: 0,
    stores: [],
    tableDataTimestamp: 0,
    tableData: []
  });
  
  // Create cache helpers
  const cache = createCacheHelpers(cacheRef, opts);
  
  // Check if cache is valid - memoized to prevent recreating on every render
  const isCacheValid = useCallback(() => 
    cache.isValid(cacheRef.current.timestamp), 
    [cache]
  );
  
  // Check if store cache is valid - memoized to prevent recreating on every render
  const isStoreCacheValid = useCallback(() => 
    cache.isValid(cacheRef.current.storesTimestamp), 
    [cache]
  );
  
  // Check if table data cache is valid - memoized to prevent recreating on every render
  const isTableCacheValid = useCallback(() => 
    cache.isValid(cacheRef.current.tableDataTimestamp), 
    [cache]
  );
  
  // Build query parameters for API requests - memoized to prevent recreating on every render
  const buildQueryParams = useCallback((params) => {
    if (!params) return '';
    
    const queryParams = new URLSearchParams();
    
    if (params.page) queryParams.append('page', params.page);
    if (params.pageSize) queryParams.append('pageSize', params.pageSize);
    if (params.search) queryParams.append('search', params.search);
    if (params.filter) {
      Object.entries(params.filter).forEach(([key, value]) => {
        queryParams.append(key, value);
      });
    }
    
    const query = queryParams.toString();
    return query ? `?${query}` : '';
  }, []);
  
  // Fetch all collaborators with optional pagination and filtering
  // Fixed to prevent re-rendering loops by using refs and removing state dependencies
  const fetchColaboradores = useCallback(async (params) => {
    // Prevent concurrent fetches
    if (isFetchingRef.current) return [];
    
    // For backward compatibility: treat undefined params as a request for fresh data
    const shouldUseCache = params !== undefined && isCacheValid();
    
    // If we should use cache and no specific params, use cached data
    if (shouldUseCache && (!params || Object.keys(params).length === 0)) {
      setColaboradores(cacheRef.current.data);
      return cacheRef.current.data;
    }
    
    isFetchingRef.current = true;
    setIsLoading(true);
    setError(null);
    
    try {
      // For backward compatibility: if params is undefined or empty, make a simple request
      if (!params || Object.keys(params).length === 0) {
        const response = await instance.get('user/all');
        
        if (opts.useCache) {
          cacheRef.current = {
            ...cacheRef.current,
            timestamp: Date.now(),
            data: response.data
          };
        }
        
        // Only update state if the component is still mounted
        setColaboradores(response.data);
        isFetchingRef.current = false;
        setIsLoading(false);
        return response.data;
      }
      
      // Build query string for pagination and filtering
      const query = buildQueryParams(params);
      const url = `user/all${query}`;
      
      const response = await instance.get(url);
      
      // Handle paginated response or simple array response
      if (response.data.items && response.data.pagination) {
        // Update cache if this is a full fetch
        if (opts.useCache && !params.search && !params.filter) {
          cacheRef.current = {
            ...cacheRef.current,
            timestamp: Date.now(),
            data: response.data.items
          };
        }
        
        // Only update state if the component is still mounted
        setColaboradores(response.data.items);
        setPagination(response.data.pagination);
        isFetchingRef.current = false;
        setIsLoading(false);
        return response.data.items;
      } else {
        // Update cache if this is a full fetch
        if (opts.useCache && !params.search && !params.filter) {
          cacheRef.current = {
            ...cacheRef.current,
            timestamp: Date.now(),
            data: response.data
          };
        }
        
        // Only update state if the component is still mounted
        setColaboradores(response.data);
        isFetchingRef.current = false;
        setIsLoading(false);
        return response.data;
      }
    } catch (error) {
      console.error('Failed to fetch colaboradores:', error);
      setError(error);
      toast.error('Falha ao carregar colaboradores', errorToastObject);
      isFetchingRef.current = false;
      setIsLoading(false);
      return [];
    }
  }, [isCacheValid, opts.useCache, buildQueryParams]);
  
  // Fetch all users for table display (from userService)
  const fetchAllUsersTable = useCallback(async () => {
    // Check cache first
    if (isTableCacheValid()) {
      return cacheRef.current.tableData;
    }
    
    setIsLoading(true);
    
    return apiRequest(
      async () => {
        const response = await instance.get("user/allTable");
        
        // Cache the result
        if (opts.useCache) {
          cacheRef.current.tableDataTimestamp = Date.now();
          cacheRef.current.tableData = response.data;
        }
        
        setIsLoading(false);
        return response.data;
      },
      'Falha ao carregar tabela de usuários',
      setError
    ).catch(() => {
      setIsLoading(false);
      return [];
    });
  }, [isTableCacheValid, opts.useCache]);
  
  // Fetch a single user by ID
  const fetchColaboradorById = useCallback(async (id) => {
    // Check cache first
    if (cacheRef.current.singleUsers[id] &&
        cache.isValid(cacheRef.current.singleUsers[id].timestamp)) {
      return cacheRef.current.singleUsers[id].data;
    }
    
    return apiRequest(
      async () => {
        const response = await instance.post('user/profile/id', { id });
        
        // Cache the result
        cacheRef.current.singleUsers[id] = {
          timestamp: Date.now(),
          data: response.data
        };
        
        return response.data;
      },
      `Falha ao carregar dados do colaborador ID ${id}`
    );
  }, [cache]);
  
  // Fetch users for a specific store (from userService)
  const fetchStoreUsers = useCallback(async (lojaId) => {
    // Check cache first
    if (cacheRef.current.storeUsers[lojaId] &&
        cache.isValid(cacheRef.current.storeUsers[lojaId].timestamp)) {
      return cacheRef.current.storeUsers[lojaId].data;
    }
    
    return apiRequest(
      async () => {
        const response = await instance.post("loja/all-user-loja/loja", { lojaId });
        
        // Cache the result
        cacheRef.current.storeUsers[lojaId] = {
          timestamp: Date.now(),
          data: response.data
        };
        
        return response.data;
      },
      `Falha ao carregar usuários da loja ID ${lojaId}`
    );
  }, [cache]);
  
  // Fetch all stores (from userService)
  const fetchStores = useCallback(async () => {
    // Check cache first
    if (isStoreCacheValid()) {
      return cacheRef.current.stores;
    }
    
    return apiRequest(
      async () => {
        const response = await instance.get('loja/all');
        
        // Cache the result
        cacheRef.current.storesTimestamp = Date.now();
        cacheRef.current.stores = response.data;
        
        return response.data;
      },
      'Falha ao carregar lojas'
    );
  }, [isStoreCacheValid]);
  
  // Check if current user is admin (from userService)
  const checkIsAdmin = useCallback(async (forceCheck = false) => {
    // Use cached value if available and not forcing a check
    if (!forceCheck && 
        cacheRef.current.isAdminChecked && 
        cache.isValid(cacheRef.current.isAdminTimestamp)) {
      setIsAdmin(cacheRef.current.isAdminValue);
      return cacheRef.current.isAdminValue;
    }
    
    return apiRequest(
      async () => {
        const response = await instance.get('user/current/isAdmin');
        const isAdminValue = response.data.isAdmin || false;
        
        // Update state and cache
        setIsAdmin(isAdminValue);
        cacheRef.current.isAdminChecked = true;
        cacheRef.current.isAdminTimestamp = Date.now();
        cacheRef.current.isAdminValue = isAdminValue;
        
        return isAdminValue;
      },
      'Falha ao verificar status de administrador',
      setError
    ).catch(() => false);
  }, [cache]);
  
  // Create a new user - Fixed to return a flag instead of auto-refreshing
  const createColaborador = useCallback(async (userData) => {
    return apiRequest(
      async () => {
        const formData = buildFormData(userData);
        
        const response = await instance.post('user/create', formData) 
        
        // Invalidate all caches
        cache.invalidate();
        
        // Don't auto-refresh, return a flag instead
        toast.success('Colaborador criado com sucesso', successToastObject);
        return { ...response.data, shouldRefresh: true };
      },
      'Falha ao criar colaborador'
    );
  }, [cache]);
  
  // Update an existing user - Fixed to return a flag instead of auto-refreshing
  const updateColaborador = useCallback(async (id, userData) => {
    return apiRequest(
      async () => {
        const formData = buildFormData(userData, id);
        
        const response = await instance.put('user/update/id', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        
        // Invalidate caches
        cache.invalidate();
        cache.invalidateUser(id);
        
        // Don't auto-refresh, return a flag instead
        toast.success('Colaborador atualizado com sucesso', successToastObject);
        return { ...response.data, shouldRefresh: true };
      },
      'Falha ao atualizar colaborador'
    );
  }, [cache]);
  
    // Update user password
    const updateColaboradorPassword = useCallback(async (id, passwordData) => {
        return apiRequest(
          async () => {
            const response = await instance.put('user/update/id', {
              id,
              currentPassword: passwordData.currentPassword,
              newPassword: passwordData.newPassword
            });
            
            toast.success('Senha atualizada com sucesso', successToastObject);
            return response.data;
          },
          'Falha ao atualizar senha'
        );
      }, []);
      
      // Delete a user - Fixed to return a flag instead of auto-refreshing
      const deleteColaborador = useCallback(async (id) => {
        return apiRequest(
          async () => {
            await instance.delete('user/delete/id', { data: { id } });
            
            // Invalidate caches
            cache.invalidate();
            cache.invalidateUser(id);
            
            // Don't auto-refresh, return a flag instead
            toast.success('Colaborador excluído com sucesso', successToastObject);
            return { success: true, shouldRefresh: true };
          },
          'Falha ao excluir colaborador'
        );
      }, [cache]);
      
      // Function to get colaboradores not already assigned to a specific meta
      const getAvailableColaboradoresForMeta = useCallback(async (metaId) => {
        if (!metaId) return colaboradores;
        
        return apiRequest(
          async () => {
            const response = await instance.post('meta-individual/available-user', { meta_id: metaId });
            return response.data;
          },
          'Falha ao carregar colaboradores disponíveis'
        ).catch(() => colaboradores);
      }, [colaboradores]);
      
      // Update user status (active/inactive) - Fixed to return a flag instead of auto-refreshing
      const updateUserStatus = useCallback(async (userId, status) => {
        return apiRequest(
          async () => {
            const response = await instance.put('user/update/id', { id: userId, ativo: status });
            
            // Invalidate);
            
            // Invalidate caches
            cache.invalidate();
            cache.invalidateUser(userId);
            
            // Don't auto-refresh, return a flag instead
            toast.success('Status do usuário atualizado com sucesso', successToastObject);
            return { ...response.data, shouldRefresh: true };
          },
          'Falha ao atualizar status do usuário'
        );
      }, [cache]);
      
      // Invalidate cache - utility function to force refresh
      const invalidateCache = useCallback(() => {
        cache.invalidate();
      }, [cache]);
      
      // Refresh data - utility function to force refresh
      const refreshData = useCallback(() => {
        invalidateCache();
        return fetchColaboradores();
      }, [fetchColaboradores, invalidateCache]);
      
      // Initial fetch - Fixed to prevent loops using refs
      useEffect(() => {
        // Skip if we've already done the initial fetch or if initialFetch is false
        if (!initialFetchDoneRef.current && opts.initialFetch) {
          let isMounted = true;
          
          // Set the ref to prevent future fetches
          initialFetchDoneRef.current = true;
          
          // Fetch data
          fetchColaboradores()
            .then(() => {
              // Only check admin status if component is still mounted
              if (isMounted && opts.checkAdminOnLoad) {
                checkIsAdmin();
              }
            })
            .catch(error => {
              console.error("Error in initial fetch:", error);
            });
          
          // Cleanup function to prevent state updates after unmount
          return () => {
            isMounted = false;
          };
        }
      }, [fetchColaboradores, checkIsAdmin, opts.initialFetch, opts.checkAdminOnLoad]);
      
      // Return only the properties that were in the original hook
      // to ensure backward compatibility
      const backwardCompatibleReturn = {
        colaboradores,
        isLoading,
        fetchColaboradores,
        getAvailableColaboradoresForMeta
      };
      
      // Return all properties for new usage
      const fullReturn = {
        ...backwardCompatibleReturn,
        error,
        pagination,
        isAdmin,
        fetchColaboradorById,
        createColaborador,
        updateColaborador,
        updateColaboradorPassword,
        deleteColaborador,
        // New methods from userService
        fetchAllUsersTable,
        fetchStoreUsers,
        fetchStores,
        checkIsAdmin,
        updateUserStatus,
        // Utility methods
        invalidateCache,
        refreshData
      };
      
      // If the caller is using the new API (passing options), return the full API
      // Otherwise, return just the backward compatible properties
      return Object.keys(options).length > 0 ? fullReturn : backwardCompatibleReturn;
    };
    
    /**
     * Direct API for user/collaborator operations
     * This provides the same functionality as the hook but for non-component contexts
     */
    export const colaboradorService = {
      // Shared cache for service methods
      _cache: {
        timestamp: 0,
        data: [],
        singleUsers: {},
        storeUsers: {},
        isAdminChecked: false,
        isAdminValue: false,
        isAdminTimestamp: 0,
        storesTimestamp: 0,
        stores: [],
        tableDataTimestamp: 0,
        tableData: [],
        cacheTime: 5 * 60 * 1000 // 5 minutes
      },
      
      // Cache helper methods
      _cacheHelpers: {
        isValid(timestamp) {
          return timestamp > 0 && 
            (Date.now() - timestamp < this._cache.cacheTime);
        },
        
        invalidate() {
          this._cache.timestamp = 0;
          this._cache.singleUsers = {};
          this._cache.storeUsers = {};
          this._cache.storesTimestamp = 0;
          this._cache.tableDataTimestamp = 0;
        },
        
        invalidateUser(userId) {
          if (this._cache.singleUsers[userId]) {
            delete this._cache.singleUsers[userId];
          }
        }
      },
      
      // Check if cache is valid
      _isCacheValid() {
        return this._cacheHelpers.isValid.call(this, this._cache.timestamp);
      },
      
      // Check if store cache is valid
      _isStoreCacheValid() {
        return this._cacheHelpers.isValid.call(this, this._cache.storesTimestamp);
      },
      
      // Check if table data cache is valid
      _isTableCacheValid() {
        return this._cacheHelpers.isValid.call(this, this._cache.tableDataTimestamp);
      },
      
      // Invalidate cache
      _invalidateCache() {
        this._cacheHelpers.invalidate.call(this);
      },
      
      // Build query parameters
      _buildQueryParams(params) {
        if (!params) return '';
        
        const queryParams = new URLSearchParams();
        
        if (params.page) queryParams.append('page', params.page);
        if (params.pageSize) queryParams.append('pageSize', params.pageSize);
        if (params.search) queryParams.append('search', params.search);
        if (params.filter) {
          Object.entries(params.filter).forEach(([key, value]) => {
            queryParams.append(key, value);
          });
        }
        
        const query = queryParams.toString();
        return query ? `?${query}` : '';
      },
      
      // API request handler with consistent error handling
      async _apiRequest(requestFn, errorMessage) {
        try {
          return await requestFn();
        } catch (error) {
          console.error(errorMessage, error);
          toast.error(error.response?.data?.message || errorMessage, errorToastObject);
          throw error;
        }
      },
      
      // Build FormData for file uploads
      _buildFormData(data, id = null) {
        const formData = new FormData();
        
        if (id !== null) {
          formData.append('id', id);
        }
        
        // Add all form fields to FormData
        Object.keys(data).forEach(key => {
          if (key !== 'profile_img' || typeof data[key] !== 'object') {
            formData.append(key, data[key]);
          }
        });
        
        // Add profile image if it exists and is a File object
        if (data.profile_img && data.profile_img instanceof File) {
          formData.append('profile_img', data.profile_img);
        }
        
        return formData;
      },
      
      // Fetch all collaborators
      async getAllColaboradores(params) {
        // Use cache if available and no specific params
        if (this._isCacheValid() && (!params || Object.keys(params).length === 0)) {
          return this._cache.data;
        }
        
        return this._apiRequest(async () => {
          // For simple requests with no params
          if (!params || Object.keys(params).length === 0) {
            const response = await instance.get('user/all');
            
            // Update cache
            this._cache.timestamp = Date.now();
            this._cache.data = response.data;
            
            return response.data;
          }
          
          // Build query string for pagination and filtering
          const query = this._buildQueryParams(params);
          const url = `user/all${query}`;
          
          const response = await instance.get(url);
          
          // Handle paginated response or simple array response
          if (response.data.items && response.data.pagination) {
            // Update cache if this is a full fetch
            if (!params.search && !params.filter) {
              this._cache.timestamp = Date.now();
              this._cache.data = response.data.items;
            }
            
            return response.data.items;
          } else {
            // Update cache if this is a full fetch
            if (!params.search && !params.filter) {
              this._cache.timestamp = Date.now();
              this._cache.data = response.data;
            }
            
            return response.data;
          }
        }, 'Falha ao carregar colaboradores');
      },
      
      // Fetch all users for table display
      async fetchAllUsersTable() {
        // Check cache first
        if (this._isTableCacheValid()) {
          return this._cache.tableData;
        }
        
        return this._apiRequest(async () => {
          const response = await instance.get("user/allTable");
          
          // Cache the result
          this._cache.tableDataTimestamp = Date.now();
          this._cache.tableData = response.data;
          
          return response.data;
        }, 'Falha ao carregar tabela de usuários');
      },
      
      // Fetch a single user by ID
      async getColaboradorById(id) {
        // Check cache first
        if (this._cache.singleUsers[id] &&
            this._cacheHelpers.isValid.call(this, this._cache.singleUsers[id].timestamp)) {
          return this._cache.singleUsers[id].data;
        }
        
        return this._apiRequest(async () => {
          const response = await instance.post('user/profile/id', { id });
          
          // Cache the result
          this._cache.singleUsers[id] = {
            timestamp: Date.now(),
            data: response.data
          };
          
          return response.data;
        }, `Falha ao carregar dados do colaborador ID ${id}`);
      },
      
      // Create a new user
      async createColaborador(userData) {
        return this._apiRequest(async () => {
          const formData = this._buildFormData(userData);
          
          const response = await instance.post('user/create', formData);
          
          // Invalidate cache
          this._invalidateCache();
          
          toast.success('Colaborador criado com sucesso', successToastObject);
          return { ...response.data, shouldRefresh: true };
        }, 'Falha ao criar colaborador');
      },
      
      // Update an existing user
      async updateColaborador(id, userData) {
        return this._apiRequest(async () => {
          const formData = this._buildFormData(userData, id);
          
          const response = await instance.put('user/update/id', formData);
          
          // Invalidate caches
          this._invalidateCache();
          this._cacheHelpers.invalidateUser.call(this, id);
          
          toast.success('Colaborador atualizado com sucesso', successToastObject);
          return { ...response.data, shouldRefresh: true };
        }, 'Falha ao atualizar colaborador');
      },
      
      // Update user password
      async updateColaboradorPassword(id, passwordData) {
        return this._apiRequest(async () => {
          const response = await instance.put('user/update/id', {
            id,
            currentPassword: passwordData.currentPassword,
            newPassword: passwordData.newPassword
          });
          
          toast.success('Senha atualizada com sucesso', successToastObject);
          return response.data;
        }, 'Falha ao atualizar senha');
      },
      
      // Delete a user
      async deleteColaborador(id) {
        return this._apiRequest(async () => {
          await instance.delete('user/delete/id', { data: { id } });
          
          // Invalidate caches
          this._invalidateCache();
          this._cacheHelpers.invalidateUser.call(this, id);
          
          toast.success('Colaborador excluído com sucesso', successToastObject);
          return { success: true, shouldRefresh: true };
        }, 'Falha ao excluir colaborador');
      },
      
      // Function to get colaboradores not already assigned to a specific meta
      async getAvailableColaboradoresForMeta(metaId) {
        if (!metaId) {
          // Get all colaboradores if no metaId is provided
          return this.getAllColaboradores();
        }
        
        return this._apiRequest(async () => {
          const response = await instance.post('meta-individual/available-user', { meta_id: metaId });
          return response.data;
        }, 'Falha ao carregar colaboradores disponíveis');
      },
      
      // Fetch users for a specific store
      async fetchStoreUsers(lojaId) {
        // Check cache first
        if (this._cache.storeUsers[lojaId] &&
            this._cacheHelpers.isValid.call(this, this._cache.storeUsers[lojaId].timestamp)) {
          return this._cache.storeUsers[lojaId].data;
        }
        
        return this._apiRequest(async () => {
          const response = await instance.post("loja/all-user-loja/loja", { lojaId });
          
          // Cache the result
          this._cache.storeUsers[lojaId] = {
            timestamp: Date.now(),
            data: response.data
          };
          
          return response.data;
        }, `Falha ao carregar usuários da loja ID ${lojaId}`);
      },
      
        // Fetch all stores
  async fetchStores() {
    // Check cache first
    if (this._isStoreCacheValid()) {
      return this._cache.stores;
    }
    
    return this._apiRequest(async () => {
      const response = await instance.get('loja/all');
      
      // Cache the result
      this._cache.storesTimestamp = Date.now();
      this._cache.stores = response.data;
      
      return response.data;
    }, 'Falha ao carregar lojas');
  },
  
  // Check if current user is admin
  async checkIsAdmin(forceCheck = false) {
    // Use cached value if available and not forcing a check
    if (!forceCheck && 
        this._cache.isAdminChecked && 
        this._cacheHelpers.isValid.call(this, this._cache.isAdminTimestamp)) {
      return this._cache.isAdminValue;
    }
    
    return this._apiRequest(async () => {
      const response = await instance.get('user/current/isAdmin');
      const isAdminValue = response.data.isAdmin || false;
      
      // Update cache
      this._cache.isAdminChecked = true;
      this._cache.isAdminTimestamp = Date.now();
      this._cache.isAdminValue = isAdminValue;
      
      return isAdminValue;
    }, 'Falha ao verificar status de administrador');
  },
  
  // Update user status (active/inactive)
  async updateUserStatus(userId, status) {
    return this._apiRequest(async () => {
      const response = await instance.patch('user/update/id', {id: userId, ativo: status });
      
      // Invalidate caches
      this._invalidateCache();
      this._cacheHelpers.invalidateUser.call(this, userId);
      
      toast.success('Status do usuário atualizado com sucesso', successToastObject);
      return { ...response.data, shouldRefresh: true };
    }, 'Falha ao atualizar status do usuário');
  },
  
  // Refresh data - utility function to force refresh
  async refreshData() {
    this._invalidateCache();
    return this.getAllColaboradores();
  }
};

// For backward compatibility, export the hook as useUsuarios
export const useUsuarios = useColaboradores;

    
