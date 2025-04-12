import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { instance } from '../services/axios';
import { errorToastObject } from '../utils/toastObject';

// API functions
const fetchRegistrosDespesaVendaCorporativa = async () => {
  try {
    const response = await instance.get('registro-despesa-venda-corporativa/all');
    console.log('Registros despesa venda corporativa fetched successfully:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error fetching registros despesa venda corporativa:', error);
    throw error;
  }
};

const fetchRegistroDespesaVendaCorporativaById = async (id) => {
  try {
    const response = await instance.post('registro-despesa-venda-corporativa/get-by-id/id', { id });
    return response.data;
  } catch (error) {
    console.error(`Error fetching registro despesa venda corporativa with id ${id}:`, error);
    throw error;
  }
};

const fetchComprovanteVendaCorporativaUrl = async (publicId) => {
  try {
    const response = await instance.post('registro-despesa-venda-corporativa/comprovante/publicId', { publicId });
    return response.data.url;
  } catch (error) {
    console.error('Error fetching comprovante URL:', error);
    throw error;
  }
};

// Create multiple registros with JSON
const createManyRegistrosDespesaVendaCorporativa = async (registros) => {
  try {
    const response = await instance.post('registro-despesa-venda-corporativa/create-many', registros);
    return response.data;
  } catch (error) {
    console.error('Error creating multiple registros despesa venda corporativa:', error);
    throw error;
  }
};

const updateManyRegistrosDespesaVendaCorporativa = async (registros) => {
  try {
    const response = await instance.put('registro-despesa-venda-corporativa/update-many', registros);
    return response.data;
  } catch (error) {
    console.error('Error updating multiple registros despesa venda corporativa:', error);
    throw error;
  }
};

const deleteRegistroDespesaVendaCorporativa = async (id) => {
  try {
    const response = await instance.delete('registro-despesa-venda-corporativa/delete/id', { data: { id } });
    return response.data;
  } catch (error) {
    console.error('Error deleting registro despesa venda corporativa:', error);
    throw error;
  }
};

const deleteManyRegistrosDespesaVendaCorporativa = async (ids) => {
  try {
    const response = await instance.delete('registro-despesa-venda-corporativa/delete-many', { data: { ids } });
    return response.data;
  } catch (error) {
    console.error('Error deleting multiple registros despesa venda corporativa:', error);
    throw error;
  }
};

export const useRegistroDespesaVendaCorporativa = () => {
  const [error, setError] = useState(null);
  const queryClient = useQueryClient();

  // Query to fetch all registros despesa venda corporativa
  const {
    data: registrosDespesaVendaCorporativa = [],
    isLoading,
    refetch: refetchRegistrosDespesaVendaCorporativa,
  } = useQuery({
    queryKey: ['registrosDespesaVendaCorporativa'],
    queryFn: fetchRegistrosDespesaVendaCorporativa,
    staleTime: 5 * 60 * 1000, // 5 minutes
    onError: (error) => {
      console.error('Failed to fetch registros despesa venda corporativa:', error);
      toast.error('Falha ao carregar registros de despesa de venda corporativa', errorToastObject);
      setError(`Erro ao buscar registros de despesa de venda corporativa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Custom hook for fetching a single registro despesa venda corporativa
  const useRegistroDespesaVendaCorporativaById = (id) => {
    return useQuery({
      queryKey: ['registroDespesaVendaCorporativa', id],
      queryFn: () => fetchRegistroDespesaVendaCorporativaById(id),
      enabled: !!id, // Only run if ID is provided
      staleTime: 5 * 60 * 1000,
      onError: (error) => {
        console.error(`Failed to fetch registro despesa venda corporativa with id ${id}:`, error);
        toast.error('Falha ao carregar detalhes do registro de despesa de venda corporativa', errorToastObject);
        setError(`Erro ao buscar registro de despesa de venda corporativa: ${error.response?.data?.error || error.message}`);
      }
    });
  };

  // Custom hook for fetching comprovante URL
  const useComprovanteVendaCorporativaUrl = (publicId) => {
    return useQuery({
      queryKey: ['comprovanteVendaCorporativaUrl', publicId],
      queryFn: () => fetchComprovanteVendaCorporativaUrl(publicId),
      enabled: !!publicId, // Only run if publicId is provided
      staleTime: 60 * 60 * 1000, // 1 hour
      onError: (error) => {
        console.error(`Failed to fetch comprovante URL for ${publicId}:`, error);
        toast.error('Falha ao carregar comprovante', errorToastObject);
      }
    });
  };

  // Mutation to create a new registro despesa venda corporativa with file upload
  const createMutation = useMutation({
    mutationFn: async (formData) => {
      // formData should be a FormData object with all fields including the file
      const response = await instance.post('registro-despesa-venda-corporativa/create', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosDespesaVendaCorporativa'] });
      toast.success('Registro de despesa de venda corporativa criado com sucesso!');
    },
    onError: (error) => {
      console.error('Error creating registro despesa venda corporativa:', error);
      toast.error(error.response?.data?.error || 'Erro ao criar registro de despesa de venda corporativa', errorToastObject);
      setError(`Erro ao criar registro de despesa de venda corporativa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to create multiple registros despesa venda corporativa
  const createManyMutation = useMutation({
    mutationFn: createManyRegistrosDespesaVendaCorporativa,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosDespesaVendaCorporativa'] });
      toast.success('Registros de despesa de venda corporativa criados com sucesso!');
    },
    onError: (error) => {
      console.error('Error creating multiple registros despesa venda corporativa:', error);
      toast.error(error.response?.data?.error || 'Erro ao criar registros de despesa de venda corporativa', errorToastObject);
      setError(`Erro ao criar múltiplos registros de despesa de venda corporativa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to update an existing registro despesa venda corporativa with file upload
  const updateMutation = useMutation({
    mutationFn: async (formData) => {
      // formData should be a FormData object with all fields including the file
      const response = await instance.put('registro-despesa-venda-corporativa/update/id', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['registrosDespesaVendaCorporativa'] });
      queryClient.invalidateQueries({ queryKey: ['registroDespesaVendaCorporativa', data.id] });
      queryClient.invalidateQueries({ queryKey: ['comprovanteVendaCorporativaUrl', data.comprovante] });
      toast.success('Registro de despesa de venda corporativa atualizado com sucesso!');
    },
    onError: (error) => {
      console.error('Error updating registro despesa venda corporativa:', error);
      toast.error(error.response?.data?.error || 'Erro ao atualizar registro de despesa de venda corporativa', errorToastObject);
      setError(`Erro ao atualizar registro de despesa de venda corporativa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to update multiple registros despesa venda corporativa
  const updateManyMutation = useMutation({
    mutationFn: updateManyRegistrosDespesaVendaCorporativa,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosDespesaVendaCorporativa'] });
      toast.success('Registros de despesa de venda corporativa atualizados com sucesso!');
    },
    onError: (error) => {
      console.error('Error updating multiple registros despesa venda corporativa:', error);
      toast.error(error.response?.data?.error || 'Erro ao atualizar registros de despesa de venda corporativa', errorToastObject);
      setError(`Erro ao atualizar múltiplos registros de despesa de venda corporativa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to delete a registro despesa venda corporativa
  const deleteMutation = useMutation({
    mutationFn: deleteRegistroDespesaVendaCorporativa,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosDespesaVendaCorporativa'] });
      toast.success('Registro de despesa de venda corporativa excluído com sucesso!');
    },
    onError: (error) => {
      console.error('Error deleting registro despesa venda corporativa:', error);
      toast.error(error.response?.data?.error || 'Erro ao excluir registro de despesa de venda corporativa', errorToastObject);
      setError(`Erro ao excluir registro de despesa de venda corporativa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to delete multiple registros despesa venda corporativa
  const deleteManyMutation = useMutation({
    mutationFn: deleteManyRegistrosDespesaVendaCorporativa,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosDespesaVendaCorporativa'] });
      toast.success('Registros de despesa de venda corporativa excluídos com sucesso!');
    },
    onError: (error) => {
      console.error('Error deleting multiple registros despesa venda corporativa:', error);
      toast.error(error.response?.data?.error || 'Erro ao excluir registros de despesa de venda corporativa', errorToastObject);
      setError(`Erro ao excluir múltiplos registros de despesa de venda corporativa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Filter registros by description, category, or type
  const filterRegistrosDespesaVendaCorporativa = useCallback((term) => {
    if (!term || !registrosDespesaVendaCorporativa) return registrosDespesaVendaCorporativa;
    
    const searchTerm = term.toLowerCase();
    return registrosDespesaVendaCorporativa.filter(registro =>
      registro.descricao?.toLowerCase().includes(searchTerm) ||
      registro.categoriaDespesa?.nome?.toLowerCase().includes(searchTerm) ||
      registro.tipoDespesa?.nome?.toLowerCase().includes(searchTerm) ||
      registro.loja?.nome?.toLowerCase().includes(searchTerm) ||
      registro.vendaCorporativa?.nome?.toLowerCase().includes(searchTerm)
    );
  }, [registrosDespesaVendaCorporativa]);

  // Filter registros by date range
  const filterRegistrosDespesaVendaCorporativaByDateRange = useCallback((startDate, endDate) => {
    if (!startDate || !endDate || !registrosDespesaVendaCorporativa) return registrosDespesaVendaCorporativa;
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999); // Set to end of day
    
    return registrosDespesaVendaCorporativa.filter(registro => {
      const registroDate = new Date(registro.data);
      return registroDate >= start && registroDate <= end;
    });
  }, [registrosDespesaVendaCorporativa]);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    // Data
    registrosDespesaVendaCorporativa,
    
    // Status
    isLoading,
    error,
    clearError,
    isCreating: createMutation.isPending,
    isCreatingMany: createManyMutation.isPending,
    isUpdating: updateMutation.isPending,
    isUpdatingMany: updateManyMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isDeletingMany: deleteManyMutation.isPending,
    
    // Actions
    refetchRegistrosDespesaVendaCorporativa,
    useRegistroDespesaVendaCorporativaById, // Custom hook for fetching a specific registro
    useComprovanteVendaCorporativaUrl, // Custom hook for fetching comprovante URL
    createRegistroDespesaVendaCorporativa: createMutation.mutateAsync,
    createManyRegistrosDespesaVendaCorporativa: createManyMutation.mutateAsync,
    updateRegistroDespesaVendaCorporativa: updateMutation.mutateAsync,
    updateManyRegistrosDespesaVendaCorporativa: updateManyMutation.mutateAsync,
    deleteRegistroDespesaVendaCorporativa: deleteMutation.mutateAsync,
    deleteManyRegistrosDespesaVendaCorporativa: deleteManyMutation.mutateAsync,
    
    // Utility functions
    filterRegistrosDespesaVendaCorporativa,
    filterRegistrosDespesaVendaCorporativaByDateRange
  };
};

// Export standalone service for components that don't use hooks
export const registroDespesaVendaCorporativaService = {
  getAllRegistrosDespesaVendaCorporativa: fetchRegistrosDespesaVendaCorporativa,
  getRegistroDespesaVendaCorporativaById: fetchRegistroDespesaVendaCorporativaById,
  getComprovanteVendaCorporativaUrl: fetchComprovanteVendaCorporativaUrl,
  // These methods would need to be updated to handle FormData if used directly
  createRegistroDespesaVendaCorporativa: (formData) => instance.post('registro-despesa-venda-corporativa/create', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  createManyRegistrosDespesaVendaCorporativa,
  updateRegistroDespesaVendaCorporativa: (formData) => instance.put('registro-despesa-venda-corporativa/update/id', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  updateManyRegistrosDespesaVendaCorporativa,
  deleteRegistroDespesaVendaCorporativa,
  deleteManyRegistrosDespesaVendaCorporativa
};

