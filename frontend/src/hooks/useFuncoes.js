import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { instance } from '../services/axios';
import { errorToastObject } from '../utils/toastObject';

// API functions
const fetchFuncoes = async () => {
  try {
    const response = await instance.get('funcao/all');
    return response.data;
  } catch (error) {
    console.error('Error fetching funcoes:', error);
    throw error;
  }
};

const fetchFuncaoById = async (id) => {
  try {
    const response = await instance.post('funcao/get-by-id/id', { id });
    return response.data;
  } catch (error) {
    console.error(`Error fetching funcao with id ${id}:`, error);
    throw error;
  }
};

const createFuncao = async (data) => {
  try {
    const response = await instance.post('funcao/create', data);
    return response.data;
  } catch (error) {
    console.error('Error creating funcao:', error);
    throw error;
  }
};

const updateFuncao = async (data) => {
  try {
    const response = await instance.put('funcao/update/id', data);
    return response.data;
  } catch (error) {
    console.error('Error updating funcao:', error);
    throw error;
  }
};

const deleteFuncao = async (id) => {
  try {
    const response = await instance.delete('funcao/delete/id', { data: { id } });
    return response.data;
  } catch (error) {
    console.error('Error deleting funcao:', error);
    throw error;
  }
};

export const useFuncoes = () => {
  const [error, setError] = useState(null);
  const queryClient = useQueryClient();

  // Query to fetch all funcoes
  const {
    data: funcoes = [],
    isLoading,
    refetch: refetchFuncoes,
  } = useQuery({
    queryKey: ['funcoes'],
    queryFn: fetchFuncoes,
    staleTime: 5 * 60 * 1000, // 5 minutes
    onError: (error) => {
      console.error('Failed to fetch funcoes:', error);
      toast.error('Falha ao carregar funções', errorToastObject);
      setError(`Erro ao buscar funções: ${error.response?.data?.error || error.message}`);
    }
  });

  // Custom hook for fetching a single funcao
  const useFuncaoById = (id) => {
    return useQuery({
      queryKey: ['funcao', id],
      queryFn: () => fetchFuncaoById(id),
      enabled: !!id, // Only run if ID is provided
      staleTime: 5 * 60 * 1000,
      onError: (error) => {
        console.error(`Failed to fetch funcao with id ${id}:`, error);
        toast.error('Falha ao carregar detalhes da função', errorToastObject);
        setError(`Erro ao buscar função: ${error.response?.data?.error || error.message}`);
      }
    });
  };

  // Mutation to create a new funcao
  const createMutation = useMutation({
    mutationFn: createFuncao,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['funcoes'] });
      toast.success('Função criada com sucesso!');
    },
    onError: (error) => {
      console.error('Error creating funcao:', error);
      toast.error(error.response?.data?.error || 'Erro ao criar função', errorToastObject);
      setError(`Erro ao criar função: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to update an existing funcao
  const updateMutation = useMutation({
    mutationFn: updateFuncao,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['funcoes'] });
      toast.success('Função atualizada com sucesso!');
    },
    onError: (error) => {
      console.error('Error updating funcao:', error);
      toast.error(error.response?.data?.error || 'Erro ao atualizar função', errorToastObject);
      setError(`Erro ao atualizar função: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to delete a funcao
  const deleteMutation = useMutation({
    mutationFn: deleteFuncao,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['funcoes'] });
      toast.success('Função excluída com sucesso!');
    },
    onError: (error) => {
      console.error('Error deleting funcao:', error);
      toast.error(error.response?.data?.error || 'Erro ao excluir função', errorToastObject);
      setError(`Erro ao excluir função: ${error.response?.data?.error || error.message}`);
    }
  });

  // Filter funcoes by name
  const filterFuncoes = useCallback((term) => {
    if (!term || !funcoes) return funcoes;
    
    const searchTerm = term.toLowerCase();
    return funcoes.filter(funcao =>
      funcao.nome?.toLowerCase().includes(searchTerm)
    );
  }, [funcoes]);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    // Data
    funcoes,
    
    // Status
    isLoading,
    error,
    clearError,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    
    // Actions
    refetchFuncoes,
    useFuncaoById, // Custom hook for fetching a specific funcao
    createFuncao: createMutation.mutateAsync,
    updateFuncao: updateMutation.mutateAsync,
    deleteFuncao: deleteMutation.mutateAsync,
    
    // Utility functions
    filterFuncoes
  };
};

// Export standalone service for components that don't use hooks
export const funcaoService = {
  getAllFuncoes: fetchFuncoes,
  getFuncaoById: fetchFuncaoById,
  createFuncao,
  updateFuncao,
  deleteFuncao
};
