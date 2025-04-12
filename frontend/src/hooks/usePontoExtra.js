import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { instance } from '../services/axios';
import { errorToastObject } from '../utils/toastObject';

// API functions
const fetchPontosExtras = async () => {
  try {
    const response = await instance.get('ponto-extra/all');
    console.log('Pontos extras fetched successfully:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error fetching pontos extras:', error);
    throw error;
  }
};

const fetchPontoExtraById = async (id) => {
  try {
    const response = await instance.post('ponto-extra/get-by-id/id', { id });
    return response.data;
  } catch (error) {
    console.error(`Error fetching ponto extra with id ${id}:`, error);
    throw error;
  }
};

const createPontoExtra = async (data) => {
  try {
    const response = await instance.post('ponto-extra/create', data);
    return response.data;
  } catch (error) {
    console.error('Error creating ponto extra:', error);
    throw error;
  }
};

const updatePontoExtra = async (data) => {
  try {
    const response = await instance.put('ponto-extra/update/id', data);
    return response.data;
  } catch (error) {
    console.error('Error updating ponto extra:', error);
    throw error;
  }
};

const deletePontoExtra = async (id) => {
  try {
    const response = await instance.delete('ponto-extra/delete/id', { data: { id } });
    return response.data;
  } catch (error) {
    console.error('Error deleting ponto extra:', error);
    throw error;
  }
};

export const usePontoExtra = () => {
  const [error, setError] = useState(null);
  const queryClient = useQueryClient();

  // Query to fetch all pontos extras
  const {
    data: pontosExtras = [],
    isLoading,
    refetch: refetchPontosExtras,
  } = useQuery({
    queryKey: ['pontosExtras'],
    queryFn: fetchPontosExtras,
    staleTime: 5 * 60 * 1000, // 5 minutes
    onError: (error) => {
      console.error('Failed to fetch pontos extras:', error);
      toast.error('Falha ao carregar pontos extras', errorToastObject);
      setError(`Erro ao buscar pontos extras: ${error.response?.data?.error || error.message}`);
    }
  });

  // Custom hook for fetching a single ponto extra
  const usePontoExtraById = (id) => {
    return useQuery({
      queryKey: ['pontoExtra', id],
      queryFn: () => fetchPontoExtraById(id),
      enabled: !!id, // Only run if ID is provided
      staleTime: 5 * 60 * 1000,
      onError: (error) => {
        console.error(`Failed to fetch ponto extra with id ${id}:`, error);
        toast.error('Falha ao carregar detalhes do ponto extra', errorToastObject);
        setError(`Erro ao buscar ponto extra: ${error.response?.data?.error || error.message}`);
      }
    });
  };

  // Mutation to create a new ponto extra
  const createMutation = useMutation({
    mutationFn: createPontoExtra,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pontosExtras'] });
      toast.success('Ponto extra criado com sucesso!');
    },
    onError: (error) => {
      console.error('Error creating ponto extra:', error);
      toast.error(error.response?.data?.error || 'Erro ao criar ponto extra', errorToastObject);
      setError(`Erro ao criar ponto extra: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to update an existing ponto extra
  const updateMutation = useMutation({
    mutationFn: updatePontoExtra,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['pontosExtras'] });
      queryClient.invalidateQueries({ queryKey: ['pontoExtra', data.id] });
      toast.success('Ponto extra atualizado com sucesso!');
    },
    onError: (error) => {
      console.error('Error updating ponto extra:', error);
      toast.error(error.response?.data?.error || 'Erro ao atualizar ponto extra', errorToastObject);
      setError(`Erro ao atualizar ponto extra: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to delete a ponto extra
  const deleteMutation = useMutation({
    mutationFn: deletePontoExtra,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pontosExtras'] });
      toast.success('Ponto extra excluído com sucesso!');
    },
    onError: (error) => {
      console.error('Error deleting ponto extra:', error);
      toast.error(error.response?.data?.error || 'Erro ao excluir ponto extra', errorToastObject);
      setError(`Erro ao excluir ponto extra: ${error.response?.data?.error || error.message}`);
    }
  });

  // Filter pontos extras by name or description
  const filterPontosExtras = useCallback((term) => {
    if (!term || !pontosExtras) return pontosExtras;
    
    const searchTerm = term.toLowerCase();
    return pontosExtras.filter(ponto =>
      ponto.nome?.toLowerCase().includes(searchTerm) ||
      ponto.descricao?.toLowerCase().includes(searchTerm)
    );
  }, [pontosExtras]);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    // Data
    pontosExtras,
    
    // Status
    isLoading,
    error,
    clearError,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    
    // Actions
    refetchPontosExtras,
    usePontoExtraById, // Custom hook for fetching a specific ponto
    createPontoExtra: createMutation.mutateAsync,
    updatePontoExtra: updateMutation.mutateAsync,
    deletePontoExtra: deleteMutation.mutateAsync,
    
    // Utility functions
    filterPontosExtras
  };
};

// Export standalone service for components that don't use hooks
export const pontoExtraService = {
  getAllPontosExtras: fetchPontosExtras,
  getPontoExtraById: fetchPontoExtraById,
  createPontoExtra,
  updatePontoExtra,
  deletePontoExtra
};
