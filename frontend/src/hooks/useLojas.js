import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { instance } from '../services/axios';
import { errorToastObject } from '../utils/toastObject';

// API functions
const fetchLojas = async () => {
  try {
    const response = await instance.get('loja/all');
    return response.data;
  } catch (error) {
    console.error('Error fetching lojas:', error);
    throw error;
  }
};

const fetchLojaById = async (id) => {
  try {
    const response = await instance.post('loja/get-by-id/id', { id });
    return response.data;
  } catch (error) {
    console.error(`Error fetching loja with id ${id}:`, error);
    throw error;
  }
};

const createLoja = async (data) => {
  try {
    const response = await instance.post('loja/create', data);
    return response.data;
  } catch (error) {
    console.error('Error creating loja:', error);
    throw error;
  }
};

const updateLoja = async (data) => {
  try {
    const response = await instance.put('loja/update/id', data);
    return response.data;
  } catch (error) {
    console.error('Error updating loja:', error);
    throw error;
  }
};

const updateLojaStatus = async ({ id, ativo }) => {
  try {
    const response = await instance.put('loja/update/id', { id, ativo });
    return response.data;
  } catch (error) {
    console.error('Error updating loja status:', error);
    throw error;
  }
};

///axios.delete(url, {
//data: { /* request body data */ },
//headers: { /* custom headers */ },
//timeout: 5000,
// other config options
//});
const deleteLoja = async (id) => {
  try {
    const response = await instance.delete('loja/delete/id', { data: { id } });
    return response.data;
  } catch (error) {
    console.error('Error deleting loja:', error);
    throw error;
  }
};

export const useLojas = () => {
  const queryClient = useQueryClient();

  // Query to fetch all lojas
  const {
    data: lojas = [],
    isLoading,
    error,
    refetch: refetchLojas,
  } = useQuery({
    queryKey: ['lojas'],
    queryFn: fetchLojas,
    staleTime: 5 * 60 * 1000, // 5 minutes
    onError: (error) => {
      console.error('Failed to fetch lojas:', error);
      toast.error('Falha ao carregar lojas', errorToastObject);
    }
  });

  // Custom hook for fetching a single loja
  const useLojaById = (id) => {
    return useQuery({
      queryKey: ['loja', id],
      queryFn: () => fetchLojaById(id),
      enabled: !!id, // Only run if ID is provided
      staleTime: 5 * 60 * 1000,
      onError: (error) => {
        console.error(`Failed to fetch loja with id ${id}:`, error);
        toast.error('Falha ao carregar detalhes da loja', errorToastObject);
      }
    });
  };

  // Mutation to create a new loja
  const createMutation = useMutation({
    mutationFn: createLoja,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      toast.success('Loja criada com sucesso!');
    },
    onError: (error) => {
      console.error('Error creating loja:', error);
      toast.error(error.response?.data?.error || 'Erro ao criar loja', errorToastObject);
    }
  });

  // Mutation to update an existing loja
  const updateMutation = useMutation({
    mutationFn: updateLoja,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      queryClient.invalidateQueries({ queryKey: ['loja', data.id] });
      toast.success('Loja atualizada com sucesso!');
    },
    onError: (error) => {
      console.error('Error updating loja:', error);
      toast.error(error.response?.data?.error || 'Erro ao atualizar loja', errorToastObject);
    }
  });

  // Mutation to update loja status
  const statusMutation = useMutation({
    mutationFn: updateLojaStatus,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      queryClient.invalidateQueries({ queryKey: ['loja', data.id] });
      toast.success(`Loja ${data.ativo ? 'ativada' : 'desativada'} com sucesso!`);
    },
    onError: (error) => {
      console.error('Error updating loja status:', error);
      toast.error(error.response?.data?.error || 'Erro ao atualizar status da loja', errorToastObject);
    }
  });

  // Mutation to delete a loja
  const deleteMutation = useMutation({
    mutationFn: deleteLoja,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      toast.success('Loja excluída com sucesso!');
    },
    onError: (error) => {
      console.error('Error deleting loja:', error);
      toast.error(error.response?.data?.error || 'Erro ao excluir loja', errorToastObject);
    }
  });

  // Filter lojas by name
  const filterLojasByName = (name) => {
    if (!name || !lojas) return lojas;

    const searchTerm = name.toLowerCase();
    return lojas.filter(loja =>
      loja.nome?.toLowerCase().includes(searchTerm) ||
      loja.codigo?.toLowerCase().includes(searchTerm)
    );
  };

  // Filter lojas by status
  const filterLojasByStatus = (active) => {
    if (active === undefined || !lojas) return lojas;

    return lojas.filter(loja => loja.ativo === active);
  };

  // Function to get a loja by ID from the cached lojas
  const getLojaById = (id) => {
    return lojas.find(loja => loja.id === id) || null;
  };

  return {
    // Data
    lojas,

    // Status
    isLoading,
    error,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isUpdatingStatus: statusMutation.isPending,
    isDeleting: deleteMutation.isPending,

    // Actions
    refetchLojas,
    getLojaById, // Simple function to get loja from cache
    useLojaById, // Custom hook for fetching a specific loja
    createLoja: createMutation.mutateAsync,
    updateLoja: updateMutation.mutateAsync,
    updateLojaStatus: statusMutation.mutateAsync,
    deleteLoja: deleteMutation.mutateAsync,

    // Utility functions
    filterLojasByName,
    filterLojasByStatus
  };
};

// Export standalone service for components that don't use hooks
export const lojaService = {
  getAllLojas: fetchLojas,
  getLojaById: fetchLojaById,
  createLoja,
  updateLoja,
  updateLojaStatus,
  deleteLoja
};
