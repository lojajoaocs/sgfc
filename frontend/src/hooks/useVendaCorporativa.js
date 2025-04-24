import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { instance } from '../services/axios';
import { errorToastObject } from '../utils/toastObject';

// API functions
const fetchVendasCorporativas = async () => {
  try {
    const response = await instance.get('venda-corporativa/all');
    console.log('Vendas corporativas fetched:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error fetching vendas corporativas:', error);
    throw error;
  }
};

const fetchVendaCorporativaById = async (id) => {
  try {
    const response = await instance.post('venda-corporativa/get-by-id/id', { id });
    return response.data;
  } catch (error) {
    console.error(`Error fetching venda corporativa with id ${id}:`, error);
    throw error;
  }
};

const createVendaCorporativa = async (data) => {
  try {
    const response = await instance.post('venda-corporativa/create', data);
    return response.data;
  } catch (error) {
    console.error('Error creating venda corporativa:', error);
    throw error;
  }
};

const updateVendaCorporativa = async (data) => {
  try {
    const response = await instance.put('venda-corporativa/update/id', data);
    return response.data;
  } catch (error) {
    console.error('Error updating venda corporativa:', error);
    throw error;
  }
};

const deleteVendaCorporativa = async (id) => {
  try {
    const response = await instance.delete('venda-corporativa/delete/id', { data: { id } });
    return response.data;
  } catch (error) {
    console.error('Error deleting venda corporativa:', error);
    throw error;
  }
};

export const useVendaCorporativa = () => {
  const [error, setError] = useState(null);
  const queryClient = useQueryClient();

  // Query to fetch all vendas corporativas
  const {
    data: vendasCorporativas = [],
    isLoading,
    refetch: refetchVendasCorporativas,
  } = useQuery({
    queryKey: ['vendasCorporativas'],
    queryFn: fetchVendasCorporativas,
    staleTime: 5 * 60 * 1000, // 5 minutes
    onError: (error) => {
      console.error('Failed to fetch vendas corporativas:', error);
      toast.error('Falha ao carregar vendas corporativas', errorToastObject);
      setError(`Erro ao buscar vendas corporativas: ${error.response?.data?.error || error.message}`);
    }
  });

  // Custom hook for fetching a single venda corporativa
  const useVendaCorporativaById = (id) => {
    return useQuery({
      queryKey: ['vendaCorporativa', id],
      queryFn: () => fetchVendaCorporativaById(id),
      enabled: !!id, // Only run if ID is provided
      staleTime: 5 * 60 * 1000,
      onError: (error) => {
        console.error(`Failed to fetch venda corporativa with id ${id}:`, error);
        toast.error('Falha ao carregar detalhes da venda corporativa', errorToastObject);
        setError(`Erro ao buscar venda corporativa: ${error.response?.data?.error || error.message}`);
      }
    });
  };

  // Mutation to create a new venda corporativa
  const createMutation = useMutation({
    mutationFn: createVendaCorporativa,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendasCorporativas'] });
      toast.success('Venda corporativa criada com sucesso!');
    },
    onError: (error) => {
      console.error('Error creating venda corporativa:', error);
      toast.error(error.response?.data?.error || 'Erro ao criar venda corporativa', errorToastObject);
      setError(`Erro ao criar venda corporativa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to update an existing venda corporativa
  const updateMutation = useMutation({
    mutationFn: updateVendaCorporativa,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['vendasCorporativas'] });
      queryClient.invalidateQueries({ queryKey: ['vendaCorporativa', data.id] });
      toast.success('Venda corporativa atualizada com sucesso!');
    },
    onError: (error) => {
      console.error('Error updating venda corporativa:', error);
      toast.error(error.response?.data?.error || 'Erro ao atualizar venda corporativa', errorToastObject);
      setError(`Erro ao atualizar venda corporativa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to delete a venda corporativa
  const deleteMutation = useMutation({
    mutationFn: deleteVendaCorporativa,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendasCorporativas'] });
      toast.success('Venda corporativa excluída com sucesso!');
    },
    onError: (error) => {
      console.error('Error deleting venda corporativa:', error);
      toast.error(error.response?.data?.error || 'Erro ao excluir venda corporativa', errorToastObject);
      setError(`Erro ao excluir venda corporativa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Filter vendas corporativas by name or loja
  const filterVendasCorporativas = useCallback((term) => {
    if (!term || !vendasCorporativas) return vendasCorporativas;
    
    const searchTerm = term.toLowerCase();
    return vendasCorporativas.filter(vendaCorporativa =>
      vendaCorporativa.nome?.toLowerCase().includes(searchTerm) ||
      vendaCorporativa.loja?.nome?.toLowerCase().includes(searchTerm)
    );
  }, [vendasCorporativas]);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    // Data
    vendasCorporativas,
    
    // Status
    isLoading,
    error,
    clearError,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    
    // Actions
    refetchVendasCorporativas,
    useVendaCorporativaById, // Custom hook for fetching a specific venda corporativa
    createVendaCorporativa: createMutation.mutateAsync,
    updateVendaCorporativa: updateMutation.mutateAsync,
    deleteVendaCorporativa: deleteMutation.mutateAsync,
    
    // Utility functions
    filterVendasCorporativas
  };
};

// Export standalone service for components that don't use hooks
export const vendaCorporativaService = {
  getAllVendasCorporativas: fetchVendasCorporativas,
  getVendaCorporativaById: fetchVendaCorporativaById,
  createVendaCorporativa,
  updateVendaCorporativa,
  deleteVendaCorporativa
};
