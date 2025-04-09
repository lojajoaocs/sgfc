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
export default function useUsuarios(options = {}) {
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
  const [error, setError] = useState(null);

  // Cache reference
  const cacheRef = useRef({
    users: { timestamp: 0, data: [] },
    singleUsers: {},
    userRelations: {
      lojas: {},
      pontosExtras: {},
      vendasCorporativas: {}
    },
    admin: { timestamp: 0, isAdmin: false },
    tableData: { timestamp: 0, data: [] },
    stores: { timestamp: 0, data: [] },
    profileImages: {}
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
        vendasCorporativas: {},
      },
      admin: { timestamp: 0, isAdmin: false },
      tableData: { timestamp: 0, data: [] },
      stores: { timestamp: 0, data: [] },
      profileImages: {}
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
    if (cacheRef.current.userRelations.vendasCorporativas[userId]) {
      delete cacheRef.current.userRelations.vendasCorporativas[userId];
    }
  }, []);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // =============== CORE QUERIES ===============

  // Fetch all users
  const { data: colaboradores = [], isLoading, refetch: refetchColaboradores } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      try {
        const response = await instance.get('user/all');
        console.log('All users', response.data);
        return response.data;
      } catch (error) {
        console.error('Error fetching users:', error);
        throw error;
      }
    },
    enabled: opts.initialFetch,
    staleTime: opts.cacheTime,
    onError: (error) => {
      console.error('Failed to fetch users:', error);
      toast.error('Falha ao carregar usuários', errorToastObject);
      setError(`Erro ao buscar usuários: ${error.response?.data?.error || error.message}`);
    }
  });

  // Custom hook for fetching a single user by ID
  const useUserById = (userId) => {
    return useQuery({
      queryKey: ['user', userId],
      queryFn: async () => {
        try {
          const response = await instance.post('user/profile/id', { id: userId });
          return response.data;
        } catch (error) {
          console.error(`Error fetching user with id ${userId}:`, error);
          throw error;
        }
      },
      enabled: !!userId,
      staleTime: opts.cacheTime,
      onError: (error) => {
        console.error(`Failed to fetch user ${userId}:`, error);
        toast.error('Falha ao carregar dados do usuário', errorToastObject);
        setError(`Erro ao buscar usuário: ${error.response?.data?.error || error.message}`);
      }
    });
  };

  // Custom hook for fetching profile image URL
  const useProfileImageUrl = (publicId) => {
    return useQuery({
      queryKey: ['profileImage', publicId],
      queryFn: async () => {
        try {
          const response = await instance.post('user/profile-image/publicId', { publicId });
          return response.data.url;
        } catch (error) {
          console.error(`Error fetching profile image for ${publicId}:`, error);
          throw error;
        }
      },
      enabled: !!publicId,
      staleTime: opts.cacheTime,
      onError: (error) => {
        console.error(`Failed to fetch profile image for ${publicId}:`, error);
        return null;
      }
    });
  };

  // Check if current user is admin
  const checkIsAdmin = useCallback(async (forceCheck = false) => {
    // Use cached value if available and not forcing a check
    if (!forceCheck && isCacheValid(cacheRef.current.admin.timestamp)) {
      setIsAdmin(cacheRef.current.admin.isAdmin);
      return cacheRef.current.admin.isAdmin;
    }

    try {
      const response = await instance.get('user/current/isAdmin');
      const isAdminValue = response.data.isAdmin || false;

      // Update state and cache
      setIsAdmin(isAdminValue);
      cacheRef.current.admin = {
        timestamp: Date.now(),
        isAdmin: isAdminValue
      };

      return isAdminValue;
    } catch (error) {
      console.error('Failed to check admin status:', error);
      toast.error('Falha ao verificar status de administrador', errorToastObject);
      setError(`Erro ao verificar status de administrador: ${error.response?.data?.error || error.message}`);
      return false;
    }
  }, [isCacheValid]);

  const useCurrentUser = () => {
    return useQuery({
      queryKey: ['currentUser'],
      queryFn: async () => {
        try {
          const response = await instance.get('user/current');
          return response.data;
        } catch (error) {
          console.error('Error fetching current user:', error);
          throw error;
        }
      },
      staleTime: opts.cacheTime,
      onError: (error) => {
        console.error('Failed to fetch current user:', error);
        toast.error('Falha ao carregar dados do usuário atual', errorToastObject);
        setError(`Erro ao buscar usuário atual: ${error.response?.data?.error || error.message}`);
      }
    });
  };

  // =============== CORE MUTATIONS ===============

  // Create a new user
  const { mutateAsync: createColaborador, isPending: isCreating } = useMutation({
    mutationFn: async (userData) => {
      const response = await instance.post('user/create', userData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Colaborador criado com sucesso', successToastObject);
    },
    onError: (error) => {
      console.error('Failed to create user:', error);
      toast.error(error.response?.data?.message || 'Falha ao criar colaborador', errorToastObject);
      setError(`Erro ao criar colaborador: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  });

  // Update an existing user
  const { mutateAsync: updateColaborador, isPending: isUpdating } = useMutation({
    mutationFn: async (userData) => {
      const response = await instance.put('user/update/id', userData);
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
      toast.error(error.response?.data?.message || 'Falha ao atualizar colaborador', errorToastObject);
      setError(`Erro ao atualizar colaborador: ${error.response?.data?.error || error.message}`);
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
      toast.error(error.response?.data?.message || 'Falha ao excluir colaborador', errorToastObject);
      setError(`Erro ao excluir colaborador: ${error.response?.data?.error || error.message}`);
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
      toast.error(error.response?.data?.message || 'Falha ao atualizar status do usuário', errorToastObject);
      setError(`Erro ao atualizar status do usuário: ${error.response?.data?.error || error.message}`);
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
      console.error('Failed to add user to loja:', error);
      toast.error(error.response?.data?.message || 'Falha ao adicionar usuário à loja', errorToastObject);
      setError(`Erro ao adicionar usuário à loja: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  });

  // Remove a user from a loja
  const { mutateAsync: removeUserFromLoja, isPending: isRemovingFromLoja } = useMutation({
    mutationFn: async ({ user_id, loja_id }) => {
      await instance.delete('loja-funcionario/delete', {
        data: { user_id, loja_id }
      });
      return { user_id, loja_id };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['user', variables.user_id] });
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      queryClient.invalidateQueries({ queryKey: ['loja', variables.loja_id] });
      invalidateUserCache(variables.user_id);
      toast.success('Usuário removido da loja com sucesso', successToastObject);
    },
    onError: (error) => {
      console.error('Failed to remove user from loja:', error);
      toast.error(error.response?.data?.message || 'Falha ao remover usuário da loja', errorToastObject);
      setError(`Erro ao remover usuário da loja: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  });

  // Update user's default loja
  const { mutateAsync: updateDefaultLoja, isPending: isUpdatingDefaultLoja } = useMutation({
    mutationFn: async ({ user_id, loja_id }) => {
      const response = await instance.put('user/update/id', {
        id: user_id,
        loja_padrao_id: loja_id
      });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['user', variables.user_id] });
      invalidateUserCache(variables.user_id);
      toast.success('Loja padrão atualizada com sucesso', successToastObject);
    },
    onError: (error) => {
      console.error('Failed to update default loja:', error);
      toast.error(error.response?.data?.message || 'Falha ao atualizar loja padrão', errorToastObject);
      setError(`Erro ao atualizar status do usuário: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  });

  // =============== AUTHORIZATION MUTATIONS ===============

  // Add a capacidade to a user
  const { mutateAsync: addCapacidadeToUser, isPending: isAddingCapacidade } = useMutation({
    mutationFn: async ({ user_id, capacidade_id }) => {
      const response = await instance.post('user-capacidade/create', {
        user_id,
        capacidade_id
      });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['user', variables.user_id] });
      invalidateUserCache(variables.user_id);
      toast.success('Permissão adicionada com sucesso', successToastObject);
    },
    onError: (error) => {
      console.error('Failed to add capacidade to user:', error);
      toast.error(error.response?.data?.message || 'Falha ao adicionar permissão', errorToastObject);
      setError(`Erro ao adicionar permissão: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  });

  // Remove a capacidade from a user
  const { mutateAsync: removeCapacidadeFromUser, isPending: isRemovingCapacidade } = useMutation({
    mutationFn: async ({ user_id, capacidade_id }) => {
      await instance.delete('user-capacidade/delete', {
        data: { user_id, capacidade_id }
      });
      return { user_id, capacidade_id };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['user', variables.user_id] });
      invalidateUserCache(variables.user_id);
      toast.success('Permissão removida com sucesso', successToastObject);
    },
    onError: (error) => {
      console.error('Failed to remove capacidade from user:', error);
      toast.error(error.response?.data?.message || 'Falha ao remover permissão', errorToastObject);
      setError(`Erro ao remover permissão: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  });

  // =============== PASSWORD MUTATIONS ===============

  // Update user password
  const { mutateAsync: updatePassword, isPending: isUpdatingPassword } = useMutation({
    mutationFn: async ({ id, currentPassword, newPassword, ativo }) => {
      const response = await instance.put('user/update/password/id', {
        id,
        currentPassword,
        newPassword,
        ativo
      });
      return response.data;
    },
    onSuccess: () => {
      toast.success('Senha atualizada com sucesso', successToastObject);
    },
    onError: (error) => {
      console.error('Failed to update password:', error);
      toast.error(error.response?.data?.message || 'Falha ao atualizar senha', errorToastObject);
      setError(`Erro ao atualizar senha: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  });

  // Reset user password (admin only)
  const { mutateAsync: resetPassword, isPending: isResettingPassword } = useMutation({
    mutationFn: async ({ id, newPassword }) => {
      const response = await instance.put('user/reset-password/id', {
        id,
        newPassword
      });
      return response.data;
    },
    onSuccess: () => {
      toast.success('Senha redefinida com sucesso', successToastObject);
    },
    onError: (error) => {
      console.error('Failed to reset password:', error);
      toast.error(error.response?.data?.message || 'Falha ao redefinir senha', errorToastObject);
      setError(`Erro ao redefinir senha: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  });

  // =============== INITIALIZATION ===============

  // Check admin status on load if configured
  useEffect(() => {
    if (opts.checkAdminOnLoad) {
      checkIsAdmin();
    }
  }, [checkIsAdmin, opts.checkAdminOnLoad]);

  // =============== RETURN VALUES ===============

  return {
    // Data
    colaboradores,
    isAdmin,
    error,
    
    // Loading states
    isLoading,
    isCreating,
    isUpdating,
    isDeleting,
    isUpdatingStatus,
    isAddingToLoja,
    isRemovingFromLoja,
    isUpdatingDefaultLoja,
    isAddingCapacidade,
    isRemovingCapacidade,
    isUpdatingPassword,
    isResettingPassword,

    // Queries
    useUserById,
    useProfileImageUrl,
    refetchColaboradores,
    checkIsAdmin,

    // Core mutations
    createColaborador,
    updateColaborador,
    deleteColaborador,
    updateUserStatus,
    useCurrentUser,

    // Relationship mutations
    addUserToLoja,
    removeUserFromLoja,
    updateDefaultLoja,

    // Authorization mutations
    addCapacidadeToUser,
    removeCapacidadeFromUser,

    // Password mutations
    updatePassword,
    resetPassword,

    // Cache utilities
    invalidateCache,
    clearError
  };
}

