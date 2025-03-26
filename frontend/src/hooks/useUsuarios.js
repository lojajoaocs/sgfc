import { useState, useEffect, useCallback, useRef } from 'react';
import { instance } from '../services/axios';
import { toast } from 'react-toastify';
import { errorToastObject, successToastObject } from '../utils/toastObject';

export const useColaboradores = (options = {}) => {
    // Default options
    const defaultOptions = {
        initialFetch: true,
        pageSize: 50,
        cacheTime: 5 * 60 * 1000, // 5 minutes
        useCache: true // Allow disabling cache for backward compatibility
    };
    
    const opts = { ...defaultOptions, ...options };
    
    // State
    const [colaboradores, setColaboradores] = useState([]);
    const [isLoading, setIsLoading] = useState(opts.initialFetch);
    const [error, setError] = useState(null);
    const [pagination, setPagination] = useState({
        page: 1,
        pageSize: opts.pageSize,
        totalItems: 0,
        totalPages: 1
    });
    
    // Cache reference
    const cacheRef = useRef({
        timestamp: 0,
        data: [],
        singleUsers: {} // Cache for individual user fetches
    });
    
    // Check if cache is valid
    const isCacheValid = useCallback(() => {
        if (!opts.useCache) return false;
        
        return (
            cacheRef.current.timestamp > 0 &&
            Date.now() - cacheRef.current.timestamp < opts.cacheTime
        );
    }, [opts.cacheTime, opts.useCache]);
    
    // Fetch all collaborators with optional pagination and filtering
    const fetchColaboradores = useCallback(async (params) => {
        // For backward compatibility: treat undefined params as a request for fresh data
        const shouldUseCache = params !== undefined && isCacheValid();
        
        // If we should use cache and no specific params, use cached data
        if (shouldUseCache && (!params || Object.keys(params).length === 0)) {
            setColaboradores(cacheRef.current.data);
            return cacheRef.current.data;
        }
        
        setIsLoading(true);
        setError(null);
        
        try {
            // For backward compatibility: if params is undefined or empty, make a simple request
            if (!params || Object.keys(params).length === 0) {
                const response = await instance.get('user/all');
                setColaboradores(response.data);
                console.log('Users',response.data);
                
                if (opts.useCache) {
                    cacheRef.current = {
                        ...cacheRef.current,
                        timestamp: Date.now(),
                        data: response.data
                    };
                }
                
                return response.data;
            }
            
            // Build query parameters for pagination and filtering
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
            const url = `user/all${query ? `?${query}` : ''}`;
            
            const response = await instance.get(url);
            
            // Handle paginated response or simple array response
            if (response.data.items && response.data.pagination) {
                setColaboradores(response.data.items);
                setPagination(response.data.pagination);
                
                // Update cache if this is a full fetch
                if (opts.useCache && !params.search && !params.filter) {
                    cacheRef.current = {
                        ...cacheRef.current,
                        timestamp: Date.now(),
                        data: response.data.items
                    };
                }
                
                return response.data.items;
            } else {
                setColaboradores(response.data);
                
                // Update cache if this is a full fetch
                if (opts.useCache && !params.search && !params.filter) {
                    cacheRef.current = {
                        ...cacheRef.current,
                        timestamp: Date.now(),
                        data: response.data
                    };
                }
                
                return response.data;
            }
        } catch (error) {
            console.error('Failed to fetch colaboradores:', error);
            setError(error);
            toast.error('Falha ao carregar colaboradores', errorToastObject);
            return [];
        } finally {
            setIsLoading(false);
        }
    }, [isCacheValid, opts.useCache]);
    
    // Fetch a single user by ID
    const fetchColaboradorById = useCallback(async (id) => {
        // Check cache first
        if (cacheRef.current.singleUsers[id] && 
            Date.now() - cacheRef.current.singleUsers[id].timestamp < opts.cacheTime) {
            return cacheRef.current.singleUsers[id].data;
        }
        
        try {
            const response = await instance.post('user/profile/id/', { id });
            
            // Cache the result
            cacheRef.current.singleUsers[id] = {
                timestamp: Date.now(),
                data: response.data
            };
            
            return response.data;
        } catch (error) {
            console.error(`Failed to fetch colaborador with ID ${id}:`, error);
            toast.error('Falha ao carregar dados do colaborador', errorToastObject);
            throw error;
        }
    }, [opts.cacheTime]);
    
    // Create a new user
    const createColaborador = useCallback(async (userData) => {
        try {
            const formData = new FormData();
            
            // Add all form fields to FormData
            Object.keys(userData).forEach(key => {
                if (key !== 'profile_img' || typeof userData[key] !== 'object') {
                    formData.append(key, userData[key]);
                }
            });
            
            // Add profile image if it exists and is a File object
            if (userData.profile_img && userData.profile_img instanceof File) {
                formData.append('profile_img', userData.profile_img);
            }
            
            const response = await instance.post('user/create', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
            
            // Invalidate cache
            cacheRef.current.timestamp = 0;
            
            // Refresh the list
            fetchColaboradores();
            
            toast.success('Colaborador criado com sucesso', successToastObject);
            return response.data;
        } catch (error) {
            console.error('Failed to create colaborador:', error);
            toast.error(error.response?.data?.message || 'Falha ao criar colaborador', errorToastObject);
            throw error;
        }
    }, [fetchColaboradores]);
    
    // Update an existing user
    const updateColaborador = useCallback(async (id, userData) => {
        try {
            const formData = new FormData();
            formData.append('id', id);
            
            // Add all form fields to FormData
            Object.keys(userData).forEach(key => {
                if (key !== 'profile_img' || typeof userData[key] !== 'object') {
                    formData.append(key, userData[key]);
                }
            });
            
            // Add profile image if it exists and is a File object
            if (userData.profile_img && userData.profile_img instanceof File) {
                formData.append('profile_img', userData.profile_img);
            }
            
            const response = await instance.put('user/update/id', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
            
            // Invalidate caches
            cacheRef.current.timestamp = 0;
            if (cacheRef.current.singleUsers[id]) {
                delete cacheRef.current.singleUsers[id];
            }
            
            // Refresh the list
            fetchColaboradores();
            
            toast.success('Colaborador atualizado com sucesso', successToastObject);
            return response.data;
        } catch (error) {
            console.error('Failed to update colaborador:', error);
            toast.error(error.response?.data?.message || 'Falha ao atualizar colaborador', errorToastObject);
            throw error;
        }
    }, [fetchColaboradores]);
    
    // Update user password
    const updateColaboradorPassword = useCallback(async (id, passwordData) => {
        try {
            const response = await instance.put('user/update-password/id', {
                id,
                currentPassword: passwordData.currentPassword,
                newPassword: passwordData.newPassword
            });
            
            toast.success('Senha atualizada com sucesso', successToastObject);
            return response.data;
        } catch (error) {
            console.error('Failed to update password:', error);
            toast.error(error.response?.data?.message || 'Falha ao atualizar senha', errorToastObject);
            throw error;
        }
    }, []);
    
    // Delete a user
    const deleteColaborador = useCallback(async (id) => {
        try {
            await instance.delete(`user/delete/${id}`);
            
            // Invalidate caches
            cacheRef.current.timestamp = 0;
            if (cacheRef.current.singleUsers[id]) {
                delete cacheRef.current.singleUsers[id];
            }
            
            // Refresh the list
            fetchColaboradores();
            
            toast.success('Colaborador excluído com sucesso', successToastObject);
            return true;
        } catch (error) {
            console.error('Failed to delete colaborador:', error);
            toast.error(error.response?.data?.message || 'Falha ao excluir colaborador', errorToastObject);
            throw error;
        }
    }, [fetchColaboradores]);
    
    // Function to get colaboradores not already assigned to a specific meta
    const getAvailableColaboradoresForMeta = useCallback(async (metaId) => {
        if (!metaId) return colaboradores;
        
        try {
            const response = await instance.post('meta-individual/available-user', { meta_id: metaId });
            return response.data;
        } catch (error) {
            console.error('Failed to fetch available colaboradores:', error);
            toast.error('Falha ao carregar colaboradores disponíveis', errorToastObject);
            return colaboradores;
        }
    }, [colaboradores]);
    
    // Initial fetch
    useEffect(() => {
        if (opts.initialFetch) {
            fetchColaboradores();
        }
    }, [fetchColaboradores, opts.initialFetch]);
    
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
        fetchColaboradorById,
        createColaborador,
        updateColaborador,
        updateColaboradorPassword,
        deleteColaborador
    };
    
    // If the caller is using the new API (passing options), return the full API
    // Otherwise, return just the backward compatible properties
    return Object.keys(options).length > 0 ? fullReturn : backwardCompatibleReturn;
};
