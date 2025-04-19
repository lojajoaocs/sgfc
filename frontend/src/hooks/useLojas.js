import { useState, useCallback } from 'react';
import { instance } from '../services/axios';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';

export const useLojas = () => {
  const [error, setError] = useState(null);
  const queryClient = useQueryClient();

  // Get all lojas
  const {
    data: lojas = [],
    isLoading: isLoadingLojas,
    refetch: refetchLojas
  } = useQuery({
    queryKey: ['lojas'],
    queryFn: async () => {
      try {
        const response = await instance.get('loja/all');
        console.log('Response data Loja get ALL:', response.data);
        return response.data;
      } catch (error) {
        setError(`Erro ao buscar lojas: ${error.response?.data?.error || error.message}`);
        console.error('Failed to fetch lojas:', error);
        throw error;
      }
    },
    staleTime: 1000 * 60, // 1 minute
    refetchOnWindowFocus: false
  });

  // Get loja by id
  const useLojaById = (id) => {
    return useQuery({
      queryKey: ['loja', id],
      queryFn: async () => {
        if (!id) return null;
        try {
          const response = await instance.post('loja/get-by-id/id', { id });
          return response.data;
        } catch (error) {
          setError(`Erro ao buscar loja: ${error.response?.data?.error || error.message}`);
          console.error(`Failed to fetch loja with id ${id}:`, error);
          throw error;
        }
      },
      enabled: !!id,
      staleTime: 1000 * 60, // 1 minute
    });
  };

  // Create loja mutation
  const createLojaMutation = useMutation({
    mutationFn: async (data) => {
      const response = await instance.post('loja/create', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      toast.success('Loja criada com sucesso');
    },
    onError: (error) => {
      setError(`Erro ao criar loja: ${error.response?.data?.error || error.message}`);
      console.error('Failed to create loja:', error);
      toast.error('Falha ao criar loja: ' + (error.response?.data?.error || error.message));
    }
  });

  // Update loja mutation
  const updateLojaMutation = useMutation({
    mutationFn: async (data) => {
      const response = await instance.put('loja/update/id', data);
      console.log('Response data Loja update mutation:', response.data);
      return response.data;
    },
    onSuccess: (data) => {
      // Invalidate all related queries
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      queryClient.invalidateQueries({ queryKey: ['loja', data.id] });
      queryClient.invalidateQueries({ queryKey: ['loja-campanhas', data.id] });

      // Also invalidate any campaign-related queries
      if (data.lojaCampanhas) {
        data.lojaCampanhas.forEach(lc => {
          queryClient.invalidateQueries({ queryKey: ['campanhas', lc.campanha_id] });
        });
      }

      toast.success('Loja atualizada com sucesso');
    },
    onError: (error) => {
      setError(`Erro ao atualizar loja: ${error.response?.data?.error || error.message}`);
      console.error(`Failed to update loja:`, error);
      toast.error('Falha ao atualizar loja: ' + (error.response?.data?.error || error.message));
    }
  });

  // Update loja status mutation
  const updateLojaStatusMutation = useMutation({
    mutationFn: async ({ id, ativo }) => {
      const response = await instance.put('loja/update/id', { id, ativo });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      toast.success('Status da loja atualizado com sucesso');
    },
    onError: (error) => {
      setError(`Erro ao atualizar status da loja: ${error.response?.data?.error || error.message}`);
      console.error(`Failed to update status for loja:`, error);
      toast.error('Falha ao atualizar status da loja');
    }
  });

  // Delete loja mutation
  const deleteLojaMutation = useMutation({
    mutationFn: async (id) => {
      const response = await instance.delete('loja/delete/id', { data: { id } });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      toast.success('Loja excluída com sucesso');
    },
    onError: (error) => {
      setError(`Erro ao excluir loja: ${error.response?.data?.error || error.message}`);
      console.error(`Failed to delete loja:`, error);
      toast.error('Falha ao excluir loja');
    }
  });

  // Add loja to campanha mutation
  const addLojaToCampanhaMutation = useMutation({
    mutationFn: async ({ loja_id, campanha_id }) => {
      const response = await instance.post('loja-campanha/create', { loja_id, campanha_id });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      toast.success('Loja adicionada à campanha com sucesso');
    },
    onError: (error) => {
      setError(`Erro ao adicionar loja à campanha: ${error.response?.data?.error || error.message}`);
      console.error('Failed to add loja to campanha:', error);
      toast.error('Falha ao adicionar loja à campanha');
    }
  });

  // Remove loja from campanha mutation
  const removeLojaCampanhaMutation = useMutation({
    mutationFn: async (lojaCampanhaId) => {
      const response = await instance.delete('loja-campanha/delete/id', {
        data: { id: lojaCampanhaId }
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      toast.success('Loja removida da campanha com sucesso');
    },
    onError: (error) => {
      setError(`Erro ao remover loja da campanha: ${error.response?.data?.error || error.message}`);
      console.error('Failed to remove loja from campanha:', error);
      toast.error('Falha ao remover loja da campanha');
    }
  });

  // Add funcionario to loja mutation
  const addFuncionarioToLojaMutation = useMutation({
    mutationFn: async ({ user_id, loja_id, funcao_id }) => {
      const response = await instance.post('loja-funcionario/create', {
        user_id,
        loja_id,
        funcao_id
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Funcionário adicionado à loja com sucesso');
    },
    onError: (error) => {
      setError(`Erro ao adicionar funcionário à loja: ${error.response?.data?.error || error.message}`);
      console.error('Failed to add funcionario to loja:', error);
      toast.error('Falha ao adicionar funcionário à loja');
    }
  });

  // Remove funcionario from loja mutation
  const removeFuncionarioFromLojaMutation = useMutation({
    mutationFn: async (lojaFuncionarioId) => {
      const response = await instance.delete('loja-funcionario/delete/id', {
        data: { id: lojaFuncionarioId }
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Funcionário removido da loja com sucesso');
    },
    onError: (error) => {
      setError(`Erro ao remover funcionário da loja: ${error.response?.data?.error || error.message}`);
      console.error('Failed to remove funcionario from loja:', error);
      toast.error('Falha ao remover funcionário da loja');
    }
  });

  // Wrapper functions with better error handling
  const createLoja = useCallback(async (data) => {
    try {
      return await createLojaMutation.mutateAsync(data);
    } catch (error) {
      setError(`Erro ao criar loja: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  }, [createLojaMutation]);

  const updateLoja = useCallback(async (data) => {
    try {
      return await updateLojaMutation.mutateAsync(data);
    } catch (error) {
      setError(`Erro ao atualizar loja: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  }, [updateLojaMutation]);

  const updateLojaStatus = useCallback(async (id, ativo) => {
    try {
      return await updateLojaStatusMutation.mutateAsync({ id, ativo });
    } catch (error) {
      setError(`Erro ao atualizar status da loja: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  }, [updateLojaStatusMutation]);

  const deleteLoja = useCallback(async (id) => {
    try {
      return await deleteLojaMutation.mutateAsync(id);
    } catch (error) {
      setError(`Erro ao excluir loja: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  }, [deleteLojaMutation]);

  const addLojaToCampanha = useCallback(async (loja_id, campanha_id) => {
    try {
      return await addLojaToCampanhaMutation.mutateAsync({ loja_id, campanha_id });
    } catch (error) {
      setError(`Erro ao adicionar loja à campanha: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  }, [addLojaToCampanhaMutation]);

  const removeLojaCampanha = useCallback(async (lojaCampanhaId) => {
    try {
      return await removeLojaCampanhaMutation.mutateAsync(lojaCampanhaId);
    } catch (error) {
      setError(`Erro ao remover loja da campanha: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  }, [removeLojaCampanhaMutation]);

  const addFuncionarioToLoja = useCallback(async (user_id, loja_id, funcao_id) => {
    try {
      return await addFuncionarioToLojaMutation.mutateAsync({ user_id, loja_id, funcao_id });
    } catch (error) {
      setError(`Erro ao adicionar funcionário à loja: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  }, [addFuncionarioToLojaMutation]);

  const removeFuncionarioFromLoja = useCallback(async (lojaFuncionarioId) => {
    try {
      return await removeFuncionarioFromLojaMutation.mutateAsync(lojaFuncionarioId);
    } catch (error) {
      setError(`Erro ao remover funcionário da loja: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  }, [removeFuncionarioFromLojaMutation]);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Get loja campanhas
  const useLojaCampanhas = (lojaId) => {
    return useQuery({
      queryKey: ['loja-campanhas', lojaId],
      queryFn: async () => {
        if (!lojaId) return [];
        try {
          const response = await instance.post('loja/campanha/by-loja', { loja_id: lojaId });
          return response.data;
        } catch (error) {
          setError(`Erro ao buscar campanhas da loja: ${error.response?.data?.error || error.message}`);
          console.error(`Failed to fetch campanhas for loja ${lojaId}:`, error);
          throw error;
        }
      },
      enabled: !!lojaId,
      staleTime: 1000 * 60, // 1 minute
    });
  };

  // Get available campanhas for loja
  const useAvailableCampanhasForLoja = (lojaId) => {
    return useQuery({
      queryKey: ['loja-campanhas-available', lojaId],
      queryFn: async () => {
        if (!lojaId) return [];
        try {
          const response = await instance.post('loja/campanha/available-for-loja', { loja_id: lojaId });
          return response.data;
        } catch (error) {
          setError(`Erro ao buscar campanhas disponíveis: ${error.response?.data?.error || error.message}`);
          console.error(`Failed to fetch available campanhas for loja ${lojaId}:`, error);
          throw error;
        }
      },
      enabled: !!lojaId,
      staleTime: 1000 * 60, // 1 minute
    });
  };

  // Get loja funcionarios
  const useLojafuncionarios = (lojaId) => {
    return useQuery({
      queryKey: ['loja-funcionarios', lojaId],
      queryFn: async () => {
        if (!lojaId) return [];
        try {
          const response = await instance.post('loja-funcionario/by-loja', { loja_id: lojaId });
          return response.data;
        } catch (error) {
          setError(`Erro ao buscar funcionários da loja: ${error.response?.data?.error || error.message}`);
          console.error(`Failed to fetch funcionarios for loja ${lojaId}:`, error);
          throw error;
        }
      },
      enabled: !!lojaId,
      staleTime: 1000 * 60, // 1 minute
    });
  };

  return {
    lojas,
    isLoadingLojas,
    error,
    clearError,
    refetchLojas,
    createLoja,
    updateLoja,
    updateLojaStatus,
    deleteLoja,
    addLojaToCampanha,
    removeLojaCampanha,
    addFuncionarioToLoja,
    removeFuncionarioFromLoja,
    useLojaById,
    useLojaCampanhas,
    useAvailableCampanhasForLoja,
    useLojafuncionarios,
    // Expose mutation states for UI feedback
    isCreating: createLojaMutation.isPending,
    isUpdating: updateLojaMutation.isPending,
    isUpdatingStatus: updateLojaStatusMutation.isPending,
    isDeleting: deleteLojaMutation.isPending,
    isAddingToCampanha: addLojaToCampanhaMutation.isPending,
    isRemovingFromCampanha: removeLojaCampanhaMutation.isPending,
    isAddingFuncionario: addFuncionarioToLojaMutation.isPending,
    isRemovingFuncionario: removeFuncionarioFromLojaMutation.isPending
  };
};

// Export standalone service for components that don't use hooks
export const lojaService = {
  getAllLojas: async () => {
    try {
      const response = await instance.get('loja/all');
      return response.data;
    } catch (error) {
      console.error('Error fetching lojas:', error);
      throw error;
    }
  },
  getLojaById: async (id) => {
    try {
      const response = await instance.post('loja/get-by-id/id', { id });
      return response.data;
    } catch (error) {
      console.error(`Error fetching loja with id ${id}:`, error);
      throw error;
    }
  },
  createLoja: async (data) => {
    try {
      const response = await instance.post('loja/create', data);
      return response.data;
    } catch (error) {
      console.error('Error creating loja:', error);
      throw error;
    }
  },
  updateLoja: async (data) => {
    try {
      const response = await instance.put('loja/update/id', data);
      return response.data;
    } catch (error) {
      console.error('Error updating loja:', error);
      throw error;
    }
  },
  deleteLoja: async (id) => {
    try {
      const response = await instance.delete('loja/delete/id', { data: { id } });
      return response.data;
    } catch (error) {
      console.error('Error deleting loja:', error);
      throw error;
    }
  },
  getLojaCampanhas: async (lojaId) => {
    try {
      const response = await instance.post('loja/campanha/by-loja', { loja_id: lojaId });
      return response.data;
    } catch (error) {
      console.error(`Error fetching campanhas for loja ${lojaId}:`, error);
      throw error;
    }
  },
  getAvailableCampanhasForLoja: async (lojaId) => {
    try {
      const response = await instance.post('loja/campanha/available-for-loja', { loja_id: lojaId });
      return response.data;
    } catch (error) {
      console.error(`Error fetching available campanhas for loja ${lojaId}:`, error);
      throw error;
    }
  },
  getLojafuncionarios: async (lojaId) => {
    try {
      const response = await instance.post('loja-funcionario/by-loja', { loja_id: lojaId });
      return response.data;
    } catch (error) {
      console.error(`Error fetching funcionarios for loja ${lojaId}:`, error);
      throw error;
    }
  }
};
