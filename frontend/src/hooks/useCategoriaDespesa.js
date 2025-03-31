import { useState, useCallback } from 'react';
import { instance } from '../services/axios';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export function useCategoriaDespesa() {
  const [error, setError] = useState(null);
  const queryClient = useQueryClient();

  // Get all categorias despesa
  const {
    data: categoriasDespesa = [],
    isLoading: isLoadingCategorias,
    refetch: refetchCategorias
  } = useQuery({
    queryKey: ['categoriasDespesa'],
    queryFn: async () => {
      try {
        const response = await instance.get('categoria-despesa/all');
        return response.data;
      } catch (error) {
        setError(`Erro ao buscar categorias de despesa: ${error.response?.data?.error || error.message}`);
        console.error('Failed to fetch categorias despesa:', error);
        throw error;
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false
  });

  // Get categoria despesa by id
  const getCategoriaDespesa = useCallback(async (id) => {
    setError(null);
    try {
      const response = await instance.get('categoria-despesa/id', { params: { id } });
      return response.data;
    } catch (error) {
      setError(`Erro ao buscar categoria de despesa: ${error.response?.data?.error || error.message}`);
      console.error(`Failed to fetch categoria despesa with id ${id}:`, error);
      throw error;
    }
  }, []);

  // Get categorias by tipo despesa
  const getCategoriasByTipoDespesa = useCallback(async (tipo_despesa_id) => {
    setError(null);
    try {
      const response = await instance.get('categoria-despesa/by-tipo', { params: { tipo_despesa_id } });
      return response.data;
    } catch (error) {
      setError(`Erro ao buscar categorias por tipo de despesa: ${error.response?.data?.error || error.message}`);
      console.error(`Failed to fetch categorias for tipo despesa with id ${tipo_despesa_id}:`, error);
      throw error;
    }
  }, []);

  // Create categoria despesa mutation
  const createCategoriaDespesaMutation = useMutation({
    mutationFn: async (data) => {
      const response = await instance.post('categoria-despesa/create', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categoriasDespesa'] });
    },
    onError: (error) => {
      setError(`Erro ao criar categoria de despesa: ${error.response?.data?.error || error.message}`);
      console.error('Failed to create categoria despesa:', error);
    }
  });

  // Update categoria despesa mutation
  const updateCategoriaDespesaMutation = useMutation({
    mutationFn: async (data) => {
      const response = await instance.put('categoria-despesa/update/id', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categoriasDespesa'] });
    },
    onError: (error) => {
      setError(`Erro ao atualizar categoria de despesa: ${error.response?.data?.error || error.message}`);
      console.error(`Failed to update categoria despesa:`, error);
    }
  });

  // Update categoria despesa status mutation
  const updateCategoriaDespesaStatusMutation = useMutation({
    mutationFn: async ({ id, ativo }) => {
      const response = await instance.put('categoria-despesa/update/id', { id, ativo });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categoriasDespesa'] });
    },
    onError: (error) => {
      setError(`Erro ao atualizar status da categoria de despesa: ${error.response?.data?.error || error.message}`);
      console.error(`Failed to update status for categoria despesa:`, error);
    }
  });

  // Delete categoria despesa mutation
  const deleteCategoriaDespesaMutation = useMutation({
    mutationFn: async (id) => {
      const response = await instance.delete('categoria-despesa/delete/id', { data: { id } });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categoriasDespesa'] });
    },
    onError: (error) => {
      setError(`Erro ao excluir categoria de despesa: ${error.response?.data?.error || error.message}`);
      console.error(`Failed to delete categoria despesa:`, error);
    }
  });

  // Wrapper functions with better error handling
  const createCategoriaDespesa = useCallback(async (data) => {
    try {
      return await createCategoriaDespesaMutation.mutateAsync(data);
    } catch (error) {
      setError(`Erro ao criar categoria de despesa: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  }, [createCategoriaDespesaMutation]);

  const updateCategoriaDespesa = useCallback(async (data) => {
    try {
      return await updateCategoriaDespesaMutation.mutateAsync(data);
    } catch (error) {
      setError(`Erro ao atualizar categoria de despesa: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  }, [updateCategoriaDespesaMutation]);

  const updateCategoriaDespesaStatus = useCallback(async (id, ativo) => {
    try {
      return await updateCategoriaDespesaStatusMutation.mutateAsync({ id, ativo });
    } catch (error) {
      setError(`Erro ao atualizar status da categoria de despesa: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  }, [updateCategoriaDespesaStatusMutation]);

  const deleteCategoriaDespesa = useCallback(async (id) => {
    try {
      return await deleteCategoriaDespesaMutation.mutateAsync(id);
    } catch (error) {
      setError(`Erro ao excluir categoria de despesa: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  }, [deleteCategoriaDespesaMutation]);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Query for categorias by tipo despesa with React Query
  const useCategoriasByTipo = (tipo_despesa_id) => {
    return useQuery({
      queryKey: ['categoriasByTipo', tipo_despesa_id],
      queryFn: () => getCategoriasByTipoDespesa(tipo_despesa_id),
      enabled: !!tipo_despesa_id,
      staleTime: 5 * 60 * 1000, // 5 minutes
      refetchOnWindowFocus: false
    });
  };

  return {
    categoriasDespesa,
    isLoadingCategorias,
    error,
    clearError,
    getCategoriaDespesa,
    getCategoriasByTipoDespesa,
    useCategoriasByTipo, // Custom hook for categorias by tipo
    createCategoriaDespesa,
    updateCategoriaDespesa,
    updateCategoriaDespesaStatus,
    deleteCategoriaDespesa,
    refetchCategorias,
    // Expose mutation states for UI feedback
    isCreating: createCategoriaDespesaMutation.isPending,
    isUpdating: updateCategoriaDespesaMutation.isPending,
    isUpdatingStatus: updateCategoriaDespesaStatusMutation.isPending,
    isDeleting: deleteCategoriaDespesaMutation.isPending
  };
}
