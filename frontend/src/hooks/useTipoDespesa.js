import { useState, useCallback } from 'react';
import { instance } from '../services/axios';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export function useTipoDespesa() {
  const [error, setError] = useState(null);
  const queryClient = useQueryClient();

  // Get all tipos despesa
  const {
    data: tiposDespesa = [],
    isLoading: isLoadingTipos,
    refetch: refetchTipos
  } = useQuery({
    queryKey: ['tiposDespesa'],
    queryFn: async () => {
      try {
        const response = await instance.get('tipo-despesa/all');
        //console.log('Response data:', response.data);
        return response.data;
      } catch (error) {
        setError(`Erro ao buscar tipos de despesa: ${error.response?.data?.error || error.message}`);
        console.error('Failed to fetch tipos despesa:', error);
        throw error;
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false
  });

  // Get tipo despesa by id
  const getTipoDespesa = useCallback(async (id) => {
    setError(null);
    try {
      const response = await instance.get('tipo-despesa/id', { params: { id } });
      return response.data;
    } catch (error) {
      setError(`Erro ao buscar tipo de despesa: ${error.response?.data?.error || error.message}`);
      console.error(`Failed to fetch tipo despesa with id ${id}:`, error);
      throw error;
    }
  }, []);

  // Create tipo despesa mutation
  const createTipoDespesaMutation = useMutation({
    mutationFn: async (data) => {
      const response = await instance.post('tipo-despesa/create', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tiposDespesa'] });
    },
    onError: (error) => {
      setError(`Erro ao criar tipo de despesa: ${error.response?.data?.error || error.message}`);
      console.error('Failed to create tipo despesa:', error);
    }
  });

  // Update tipo despesa mutation
  const updateTipoDespesaMutation = useMutation({
    mutationFn: async (data) => {
      const response = await instance.put('tipo-despesa/update/id', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tiposDespesa'] });
    },
    onError: (error) => {
      setError(`Erro ao atualizar tipo de despesa: ${error.response?.data?.error || error.message}`);
      console.error(`Failed to update tipo despesa:`, error);
    }
  });

  // Update tipo despesa status mutation
  const updateTipoDespesaStatusMutation = useMutation({
    mutationFn: async ({ id, ativo }) => {
      const response = await instance.put('tipo-despesa/update/id', { id, ativo });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tiposDespesa'] });
    },
    onError: (error) => {
      setError(`Erro ao atualizar status do tipo de despesa: ${error.response?.data?.error || error.message}`);
      console.error(`Failed to update status for tipo despesa:`, error);
    }
  });

  // Delete tipo despesa mutation
  const deleteTipoDespesaMutation = useMutation({
    mutationFn: async (id) => {
      const response = await instance.delete('tipo-despesa/delete/id', { data: { id } });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tiposDespesa'] });
    },
    onError: (error) => {
      setError(`Erro ao excluir tipo de despesa: ${error.response?.data?.error || error.message}`);
      console.error(`Failed to delete tipo despesa:`, error);
    }
  });

  // Wrapper functions with better error handling
  const createTipoDespesa = useCallback(async (data) => {
    try {
      return await createTipoDespesaMutation.mutateAsync(data);
    } catch (error) {
      setError(`Erro ao criar tipo de despesa: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  }, [createTipoDespesaMutation]);

  const updateTipoDespesa = useCallback(async (data) => {
    try {
      return await updateTipoDespesaMutation.mutateAsync(data);
    } catch (error) {
      setError(`Erro ao atualizar tipo de despesa: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  }, [updateTipoDespesaMutation]);

  const updateTipoDespesaStatus = useCallback(async (id, ativo) => {
    try {
      return await updateTipoDespesaStatusMutation.mutateAsync({ id, ativo });
    } catch (error) {
      setError(`Erro ao atualizar status do tipo de despesa: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  }, [updateTipoDespesaStatusMutation]);

  const deleteTipoDespesa = useCallback(async (id) => {
    try {
      return await deleteTipoDespesaMutation.mutateAsync(id);
    } catch (error) {
      setError(`Erro ao excluir tipo de despesa: ${error.response?.data?.error || error.message}`);
      throw error;
    }
  }, [deleteTipoDespesaMutation]);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    tiposDespesa,
    isLoadingTipos,
    error,
    clearError,
    getTipoDespesa,
    createTipoDespesa,
    updateTipoDespesa,
    updateTipoDespesaStatus,
    deleteTipoDespesa,
    refetchTipos,
    // Expose mutation states for UI feedback
    isCreating: createTipoDespesaMutation.isPending,
    isUpdating: updateTipoDespesaMutation.isPending,
    isUpdatingStatus: updateTipoDespesaStatusMutation.isPending,
    isDeleting: deleteTipoDespesaMutation.isPending
  };
}
