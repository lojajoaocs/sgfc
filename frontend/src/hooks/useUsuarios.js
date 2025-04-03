import { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { instance } from '../services/axios';
import { toast } from 'react-toastify';
import { errorToastObject, successToastObject } from '../utils/toastObject';

// Constants
const CACHE_TIME = 5 * 60 * 1000; // 5 minutes

/**
 * Hook for managing user data with caching and API operations
 */
export const useUsuarios = (options = {}) => {
  const queryClient = useQueryClient();

  // Default options
  const opts = useMemo(() => ({
    initialFetch: true,
    pageSize: 50,
    cacheTime: CACHE_TIME,
    useCache: true,
    checkAdminOnLoad: false,
    ...options
  }), [options]);

  // State
  const [isAdmin, setIsAdmin] = useState(false);

  // Cache reference
  const cacheRef = useRef({
    users: { timestamp: 0, data: [] },
    singleUsers: {},
    userRelations: {
      lojas: {},
      pontosExtras: {},
      vendasDiretas: {}
    },
    admin: { timestamp: 0, isAdmin: false },
    tableData: { timestamp: 0, data: [] },
    stores: { timestamp: 0, data: [] }
  });

  // Cache utility functions
  const isCacheValid = useCallback((timestamp) => {
    return opts.useCache && timestamp > 0 && (Date.now() - timestamp < opts.cacheTime);
  }, [opts.useCache, opts.cacheTime]);

  const invalidateCache = useCallback(() => {
    cacheRef.current = {
      users: { timestamp: 0, data: [] },
      singleUsers: {},
      userRelations: {
        lojas: {},
        pontosExtras: {},
        vendasDiretas: {}
      },
      admin: { timestamp: 0, isAdmin: false },
      tableData: { timestamp: 0, data: [] },
      stores: { timestamp: 0, data: [] }
    };
  }, []);

  const invalidateUserCache = useCallback((userId) => {
    if (cacheRef.current.singleUsers[userId]) {
      delete cacheRef.current.singleUsers[userId];
    }

    // Also invalidate user relations
    if (cacheRef.current.userRelations.lojas[userId]) {
      delete cacheRef.current.userRelations.lojas[userId];
    }
    if (cacheRef.current.userRelations.pontosExtras[userId]) {
      delete cacheRef.current.userRelations.pontosExtras[userId];
    }
    if (cacheRef.current.userRelations.vendasDiretas[userId]) {
      delete cacheRef.current.userRelations.vendasDiretas[userId];
    }
  }, []);

  // API request handler with consistent error handling
  const apiRequest = useCallback(async (requestFn, errorMessage) => {
    try {
      return await requestFn();
    } catch (error) {
      console.error(errorMessage, error);
      toast.error(error.response?.data?.message || errorMessage, errorToastObject);
      throw error;
    }
  }, []);

  // FormData builder utility
  const buildFormData = useCallback((data, id = null) => {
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
  }, []);

  // Build query parameters for API requests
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

  // =============== CORE QUERIES ===============

  // Fetch all users
  const { data: colaboradores = [], isLoading, refetch: refetchColaboradores } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      // Check cache first
      if (isCacheValid(cacheRef.current.users.timestamp)) {
        return cacheRef.current.users.data;
      }

      const response = await instance.get('user/all');

      // Update cache
      if (opts.useCache) {
        cacheRef.current.users = {
          timestamp: Date.now(),
          data: response.data
        };
      }

      return response.data;
    },
    enabled: opts.initialFetch,
    staleTime: opts.cacheTime,
    onError: (error) => {
      console.error('Failed to fetch users:', error);
      toast.error('Falha ao carregar usuários', errorToastObject);
    }
  });

  // Fetch a single user by ID
  const useUserById = (userId) => {
    return useQuery({
      queryKey: ['user', userId],
      queryFn: async () => {
        if (!userId) return null;

        // Check cache first
        if (cacheRef.current.singleUsers[userId] &&
          isCacheValid(cacheRef.current.singleUsers[userId].timestamp)) {
          return cacheRef.current.singleUsers[userId].data;
        }

        const response = await instance.post('user/profile/id', { id: userId });

        // Update cache
        if (opts.useCache) {
          cacheRef.current.singleUsers[userId] = {
            timestamp: Date.now(),
            data: response.data
          };
        }

        return response.data;
      },
      enabled: !!userId,
      staleTime: opts.cacheTime,
      onError: (error) => {
        console.error(`Failed to fetch user ${userId}:`, error);
        toast.error('Falha ao carregar dados do usuário', errorToastObject);
      }
    });
  };

  // Check if current user is admin
  const checkIsAdmin = useCallback(async (forceCheck = false) => {
    // Use cached value if available and not forcing a check
    if (!forceCheck &&
      isCacheValid(cacheRef.current.admin.timestamp)) {
      setIsAdmin(cacheRef.current.admin.isAdmin);
      return cacheRef.current.admin.isAdmin;
    }

    return apiRequest(async () => {
      const response = await instance.get('user/current/isAdmin');
      const isAdminValue = response.data.isAdmin || false;

      // Update state and cache
      setIsAdmin(isAdminValue);
      cacheRef.current.admin = {
        timestamp: Date.now(),
        isAdmin: isAdminValue
      };

      return isAdminValue;
    }, 'Falha ao verificar status de administrador');
  }, [apiRequest, isCacheValid]);

  // =============== CORE MUTATIONS ===============

  // Create a new user
  const { mutateAsync: createColaborador, isPending: isCreating } = useMutation({
    mutationFn: async (userData) => {
      const formData = buildFormData(userData);
      const response = await instance.post('user/create', formData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Colaborador criado com sucesso', successToastObject);
    },
    onError: (error) => {
      console.error('Failed to create user:', error);
      toast.error('Falha ao criar colaborador', errorToastObject);
      throw error;
    }
  });

  // Update an existing user
  const { mutateAsync: updateColaborador, isPending: isUpdating } = useMutation({
    mutationFn: async ({ id, ...userData }) => {
      const formData = buildFormData(userData, id);
      const response = await instance.put('user/update/id', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['user', variables.id] });
      invalidateUserCache(variables.id);
      toast.success('Colaborador atualizado com sucesso', successToastObject);
    },
    onError: (error) => {
      console.error('Failed to update user:', error);
      toast.error('Falha ao atualizar colaborador', errorToastObject);
      throw error;
    }
  });

  // Delete a user
  const { mutateAsync: deleteColaborador, isPending: isDeleting } = useMutation({
    mutationFn: async (id) => {
      await instance.delete('user/delete/id', { data: { id } });
      return { id };
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      invalidateUserCache(id);
      toast.success('Colaborador excluído com sucesso', successToastObject);
    },
    onError: (error) => {
      console.error('Failed to delete user:', error);
      toast.error('Falha ao excluir colaborador', errorToastObject);
      throw error;
    }
  });

  // Update user status (active/inactive)
  const { mutateAsync: updateUserStatus, isPending: isUpdatingStatus } = useMutation({
    mutationFn: async ({ id, ativo }) => {
      const response = await instance.put('user/update/id', { id, ativo });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['user', variables.id] });
      invalidateUserCache(variables.id);
      toast.success('Status do usuário atualizado com sucesso', successToastObject);
    },
    onError: (error) => {
      console.error('Failed to update user status:', error);
      toast.error('Falha ao atualizar status do usuário', errorToastObject);
      throw error;
    }
  });

  // =============== RELATIONSHIP MUTATIONS ===============

  // Add a user to a loja
  const { mutateAsync: addUserToLoja, isPending: isAddingToLoja } = useMutation({
    mutationFn: async ({ user_id, loja_id, funcao_id }) => {
      const response = await instance.post('loja-funcionario/create', {
        user_id,
        loja_id,
        funcao_id
      });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['user', variables.user_id] });
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      queryClient.invalidateQueries({ queryKey: ['loja', variables.loja_id] });
      invalidateUserCache(variables.user_id);
      toast.success('Usuário adicionado à loja com sucesso', successToastObject);
    },
    onError: (error) => {
      console.error('Error adding user to loja:', error);
      toast.error('Falha ao adicionar usuário à loja', errorToastObject);
      throw error;
    }
  });

  // Remove a user from a loja
  const { mutateAsync: removeUserFromLoja, isPending: isRemovingFromLoja } = useMutation({
    mutationFn: async (lojaFuncionarioId) => {
      const response = await instance.delete('loja-funcionario/delete/id', {
        data: { id: lojaFuncionarioId }
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      invalidateCache(); // Invalidate all cache since we don't know which user was affected
      toast.success('Usuário removido da loja com sucesso', successToastObject);
    },
    onError: (error) => {
      console.error('Error removing user from loja:', error);
      toast.error('Falha ao remover usuário da loja', errorToastObject);
      throw error;
    }
  });

  // Add a user to a ponto extra
  const { mutateAsync: addUserToPontoExtra, isPending: isAddingToPontoExtra } = useMutation({
    mutationFn: async ({ user_id, ponto_extra_id, funcao_id }) => {
      const response = await instance.post('ponto-extra-funcionario/create', {
        user_id,
        ponto_extra_id,
        funcao_id
      });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['user', variables.user_id] });
      queryClient.invalidateQueries({ queryKey: ['pontos-extras'] });
      invalidateUserCache(variables.user_id);
      toast.success('Usuário adicionado ao ponto extra com sucesso', successToastObject);
    },
    onError: (error) => {
      console.error('Error adding user to ponto extra:', error);
      toast.error('Falha ao adicionar usuário ao ponto extra', errorToastObject);
      throw error;
    }
  });

  // Remove a user from a ponto extra
  const { mutateAsync: removeUserFromPontoExtra, isPending: isRemovingFromPontoExtra } = useMutation({
    mutationFn: async (pontoExtraFuncionarioId) => {
      const response = await instance.delete('ponto-extra-funcionario/delete/id', {
        data: { id: pontoExtraFuncionarioId }
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['pontos-extras'] });
      invalidateCache(); // Invalidate all cache since we don't know which user was affected
      toast.success('Usuário removido do ponto extra com sucesso', successToastObject);
    },
    onError: (error) => {
      console.error('Error removing user from ponto extra:', error);
      toast.error('Falha ao remover usuário do ponto extra', errorToastObject);
      throw error;
    }
  });

  // Add a user to a venda direta
  const { mutateAsync: addUserToVendaDireta, isPending: isAddingToVendaDireta } = useMutation({
    mutationFn: async ({ user_id, venda_direta_id, funcao_id }) => {
      const response = await instance.post('venda-direta-funcionario/create', {
        user_id,
        venda_direta_id,
        funcao_id
      });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['user', variables.user_id] });
      queryClient.invalidateQueries({ queryKey: ['vendas-diretas'] });
      invalidateUserCache(variables.user_id);
      toast.success('Usuário adicionado à venda direta com sucesso', successToastObject);
    },
    onError: (error) => {
      console.error('Error adding user to venda direta:', error);
      toast.error('Falha ao adicionar usuário à venda direta', errorToastObject);
      throw error;
    }
  });

  // Remove a user from a venda direta
  const { mutateAsync: removeUserFromVendaDireta, isPending: isRemovingFromVendaDireta } = useMutation({
    mutationFn: async (vendaDiretaFuncionarioId) => {
      const response = await instance.delete('venda-direta-funcionario/delete/id', {
        data: { id: vendaDiretaFuncionarioId }
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['vendas-diretas'] });
      invalidateCache(); // Invalidate all cache since we don't know which user was affected
      toast.success('Usuário removido da venda direta com sucesso', successToastObject);
    },
    onError: (error) => {
      console.error('Error removing user from venda direta:', error);
      toast.error('Falha ao remover usuário da venda direta', errorToastObject);
      throw error;
    }
  });

  // =============== RELATIONSHIP QUERIES ===============

  // Get all lojas for a user
  const getUserLojas = useCallback(async (userId) => {
    if (!userId) return [];

    // Check cache first
    if (cacheRef.current.userRelations.lojas[userId] &&
      isCacheValid(cacheRef.current.userRelations.lojas[userId].timestamp)) {
      return cacheRef.current.userRelations.lojas[userId].data;
    }

    return apiRequest(async () => {
      const response = await instance.post('loja-funcionario/by-user', { user_id: userId });

      // Update cache
      if (opts.useCache) {
        cacheRef.current.userRelations.lojas[userId] = {
          timestamp: Date.now(),
          data: response.data
        };
      }

      return response.data;
    }, `Falha ao carregar lojas do usuário ${userId}`);
  }, [apiRequest, isCacheValid, opts.useCache]);

  // Get all pontos extras for a user
  const getUserPontosExtras = useCallback(async (userId) => {
    if (!userId) return [];

    // Check cache first
    if (cacheRef.current.userRelations.pontosExtras[userId] &&
      isCacheValid(cacheRef.current.userRelations.pontosExtras[userId].timestamp)) {
      return cacheRef.current.userRelations.pontosExtras[userId].data;
    }

    return apiRequest(async () => {
      const response = await instance.post('ponto-extra-funcionario/by-user', { user_id: userId });

      // Update cache
      if (opts.useCache) {
        cacheRef.current.userRelations.pontosExtras[userId] = {
          timestamp: Date.now(),
          data: response.data
        };
      }

      return response.data;
    }, `Falha ao carregar pontos extras do usuário ${userId}`);
  }, [apiRequest, isCacheValid, opts.useCache]);

  // Get all vendas diretas for a user
  const getUserVendasDiretas = useCallback(async (userId) => {
    if (!userId) return [];

    // Check cache first
    if (cacheRef.current.userRelations.vendasDiretas[userId] &&
      isCacheValid(cacheRef.current.userRelations.vendasDiretas[userId].timestamp)) {
      return cacheRef.current.userRelations.vendasDiretas[userId].data;
    }

    return apiRequest(async () => {
      const response = await instance.post('venda-direta-funcionario/by-user', { user_id: userId });

      // Update cache
      if (opts.useCache) {
        cacheRef.current.userRelations.vendasDiretas[userId] = {
          timestamp: Date.now(),
          data: response.data
        };
      }

      return response.data;
    }, `Falha ao carregar vendas diretas do usuário ${userId}`);
  }, [apiRequest, isCacheValid, opts.useCache]);

  // =============== ADDITIONAL QUERIES ===============

  // Fetch all users for a table display
  const fetchAllUsersTable = useCallback(async () => {
    // Check cache first
    if (isCacheValid(cacheRef.current.tableData.timestamp)) {
      return cacheRef.current.tableData.data;
    }

    return apiRequest(async () => {
      const response = await instance.get("user/allTable");

      // Update cache
      if (opts.useCache) {
        cacheRef.current.tableData = {
          timestamp: Date.now(),
          data: response.data
        };
      }

      return response.data;
    }, 'Falha ao carregar tabela de usuários');
  }, [apiRequest, isCacheValid, opts.useCache]);

  // Fetch all stores (lojas)
  const fetchAllStores = useCallback(async () => {
    // Check cache first
    if (isCacheValid(cacheRef.current.stores.timestamp)) {
      return cacheRef.current.stores.data;
    }

    return apiRequest(async () => {
      const response = await instance.get("loja/all");

      // Update cache
      if (opts.useCache) {
        cacheRef.current.stores = {
          timestamp: Date.now(),
          data: response.data
        };
      }

      return response.data;
    }, 'Falha ao carregar lojas');
  }, [apiRequest, isCacheValid, opts.useCache]);

  // Fetch users for a specific store
  const fetchStoreUsers = useCallback(async (lojaId) => {
    if (!lojaId) return [];

    return apiRequest(async () => {
      const response = await instance.post("loja/all-user-loja/loja", { lojaId });
      return response.data;
    }, `Falha ao carregar usuários da loja ID ${lojaId}`);
  }, [apiRequest]);

  // Refresh all data
  const refreshData = useCallback(async () => {
    invalidateCache();
    return refetchColaboradores();
  }, [refetchColaboradores, invalidateCache]);

  // Initialize admin check if needed
  useEffect(() => {
    if (opts.checkAdminOnLoad) {
      checkIsAdmin();
    }
  }, [checkIsAdmin, opts.checkAdminOnLoad]);

  // Return all the hook's functions and data
  return {
    // Core data
    colaboradores,
    isLoading,
    isAdmin,

    // Core functions
    refetchColaboradores,
    refreshData,
    checkIsAdmin,
    useUserById,

    // Core mutations
    createColaborador,
    isCreating,
    updateColaborador,
    isUpdating,
    deleteColaborador,
    isDeleting,
    updateUserStatus,
    isUpdatingStatus,

    // Relationship mutations
    addUserToLoja,
    isAddingToLoja,
    removeUserFromLoja,
    isRemovingFromLoja,
    addUserToPontoExtra,
    isAddingToPontoExtra,
    removeUserFromPontoExtra,
    isRemovingFromPontoExtra,
    addUserToVendaDireta,
    isAddingToVendaDireta,
    removeUserFromVendaDireta,
    isRemovingFromVendaDireta,

    // Relationship queries
    getUserLojas,
    getUserPontosExtras,
    getUserVendasDiretas,

    // Additional queries
    fetchAllUsersTable,
    fetchAllStores,
    fetchStoreUsers,

    // Utilities
    buildFormData,
    buildQueryParams
  };
};

// For backward compatibility
export const useColaboradores = useUsuarios;
