import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { instance } from '../services/axios';
import { errorToastObject } from '../utils/toastObject';

// API functions
const fetchRegistrosDespesaPontoExtra = async () => {
  try {
    const response = await instance.get('registro-despesa-ponto-extra/all');
    console.log('Registros despesa ponto extra fetched successfully:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error fetching registros despesa ponto extra:', error);
    throw error;
  }
};

const fetchRegistroDespesaPontoExtraById = async (id) => {
  try {
    const response = await instance.post('registro-despesa-ponto-extra/get-by-id/id', { id });
    return response.data;
  } catch (error) {
    console.error(`Error fetching registro despesa ponto extra with id ${id}:`, error);
    throw error;
  }
};

const fetchComprovantePontoExtraUrl = async (publicId) => {
  try {
    const response = await instance.post('registro-despesa-ponto-extra/comprovante/publicId', { publicId });
    return response.data.url;
  } catch (error) {
    console.error('Error fetching comprovante URL:', error);
    throw error;
  }
};

// Create multiple registros with JSON
const createManyRegistrosDespesaPontoExtra = async (registros) => {
  try {
    const response = await instance.post('registro-despesa-ponto-extra/create-many', registros);
    return response.data;
  } catch (error) {
    console.error('Error creating multiple registros despesa ponto extra:', error);
    throw error;
  }
};

const updateManyRegistrosDespesaPontoExtra = async (registros) => {
  try {
    const response = await instance.put('registro-despesa-ponto-extra/update-many', registros);
    return response.data;
  } catch (error) {
    console.error('Error updating multiple registros despesa ponto extra:', error);
    throw error;
  }
};

const deleteRegistroDespesaPontoExtra = async (id) => {
  try {
    const response = await instance.delete('registro-despesa-ponto-extra/delete/id', { data: { id } });
    return response.data;
  } catch (error) {
    console.error('Error deleting registro despesa ponto extra:', error);
    throw error;
  }
};

const deleteManyRegistrosDespesaPontoExtra = async (ids) => {
  try {
    const response = await instance.delete('registro-despesa-ponto-extra/delete-many', { data: { ids } });
    return response.data;
  } catch (error) {
    console.error('Error deleting multiple registros despesa ponto extra:', error);
    throw error;
  }
};

export const useRegistroDespesaPontoExtra = () => {
  const [error, setError] = useState(null);
  const queryClient = useQueryClient();

  // Query to fetch all registros despesa ponto extra
  const {
    data: registrosDespesaPontoExtra = [],
    isLoading,
    refetch: refetchRegistrosDespesaPontoExtra,
  } = useQuery({
    queryKey: ['registrosDespesaPontoExtra'],
    queryFn: fetchRegistrosDespesaPontoExtra,
    staleTime: 5 * 60 * 1000, // 5 minutes
    onError: (error) => {
      console.error('Failed to fetch registros despesa ponto extra:', error);
      toast.error('Falha ao carregar registros de despesa de ponto extra', errorToastObject);
      setError(`Erro ao buscar registros de despesa de ponto extra: ${error.response?.data?.error || error.message}`);
    }
  });

  // Custom hook for fetching a single registro despesa ponto extra
  const useRegistroDespesaPontoExtraById = (id) => {
    return useQuery({
      queryKey: ['registroDespesaPontoExtra', id],
      queryFn: () => fetchRegistroDespesaPontoExtraById(id),
      enabled: !!id, // Only run if ID is provided
      staleTime: 5 * 60 * 1000,
      onError: (error) => {
        console.error(`Failed to fetch registro despesa ponto extra with id ${id}:`, error);
        toast.error('Falha ao carregar detalhes do registro de despesa de ponto extra', errorToastObject);
        setError(`Erro ao buscar registro de despesa de ponto extra: ${error.response?.data?.error || error.message}`);
      }
    });
  };

  // Custom hook for fetching comprovante URL
  const useComprovantePontoExtraUrl = (publicId) => {
    return useQuery({
      queryKey: ['comprovantePontoExtraUrl', publicId],
      queryFn: () => fetchComprovantePontoExtraUrl(publicId),
      enabled: !!publicId, // Only run if publicId is provided
      staleTime: 60 * 60 * 1000, // 1 hour
      onError: (error) => {
        console.error(`Failed to fetch comprovante URL for ${publicId}:`, error);
        toast.error('Falha ao carregar comprovante', errorToastObject);
      }
    });
  };

  // Mutation to create a new registro despesa ponto extra with file upload
  const createMutation = useMutation({
    mutationFn: async (formData) => {
      // formData should be a FormData object with all fields including the file
      const response = await instance.post('registro-despesa-ponto-extra/create', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosDespesaPontoExtra'] });
      toast.success('Registro de despesa de ponto extra criado com sucesso!');
    },
    onError: (error) => {
      console.error('Error creating registro despesa ponto extra:', error);
      toast.error(error.response?.data?.error || 'Erro ao criar registro de despesa de ponto extra', errorToastObject);
      setError(`Erro ao criar registro de despesa de ponto extra: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to create multiple registros despesa ponto extra
  const createManyMutation = useMutation({
    mutationFn: createManyRegistrosDespesaPontoExtra,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosDespesaPontoExtra'] });
      toast.success('Registros de despesa de ponto extra criados com sucesso!');
    },
    onError: (error) => {
      console.error('Error creating multiple registros despesa ponto extra:', error);
      toast.error(error.response?.data?.error || 'Erro ao criar registros de despesa de ponto extra', errorToastObject);
      setError(`Erro ao criar múltiplos registros de despesa de ponto extra: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to update an existing registro despesa ponto extra with file upload
  const updateMutation = useMutation({
    mutationFn: async (formData) => {
      // formData should be a FormData object with all fields including the file
      const response = await instance.put('registro-despesa-ponto-extra/update/id', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['registrosDespesaPontoExtra'] });
      queryClient.invalidateQueries({ queryKey: ['registroDespesaPontoExtra', data.id] });
      queryClient.invalidateQueries({ queryKey: ['comprovantePontoExtraUrl', data.comprovante] });
      toast.success('Registro de despesa de ponto extra atualizado com sucesso!');
    },
    onError: (error) => {
      console.error('Error updating registro despesa ponto extra:', error);
      toast.error(error.response?.data?.error || 'Erro ao atualizar registro de despesa de ponto extra', errorToastObject);
      setError(`Erro ao atualizar registro de despesa de ponto extra: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to update multiple registros despesa ponto extra
  const updateManyMutation = useMutation({
    mutationFn: updateManyRegistrosDespesaPontoExtra,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosDespesaPontoExtra'] });
      toast.success('Registros de despesa de ponto extra atualizados com sucesso!');
    },
    onError: (error) => {
      console.error('Error updating multiple registros despesa ponto extra:', error);
      toast.error(error.response?.data?.error || 'Erro ao atualizar registros de despesa de ponto extra', errorToastObject);
      setError(`Erro ao atualizar múltiplos registros de despesa de ponto extra: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to delete a registro despesa ponto extra
  const deleteMutation = useMutation({
    mutationFn: deleteRegistroDespesaPontoExtra,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosDespesaPontoExtra'] });
      toast.success('Registro de despesa de ponto extra excluído com sucesso!');
    },
    onError: (error) => {
      console.error('Error deleting registro despesa ponto extra:', error);
      toast.error(error.response?.data?.error || 'Erro ao excluir registro de despesa de ponto extra', errorToastObject);
      setError(`Erro ao excluir registro de despesa de ponto extra: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to delete multiple registros despesa ponto extra
  const deleteManyMutation = useMutation({
    mutationFn: deleteManyRegistrosDespesaPontoExtra,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosDespesaPontoExtra'] });
      toast.success('Registros de despesa de ponto extra excluídos com sucesso!');
    },
    onError: (error) => {
      console.error('Error deleting multiple registros despesa ponto extra:', error);
      toast.error(error.response?.data?.error || 'Erro ao excluir registros de despesa de ponto extra', errorToastObject);
      setError(`Erro ao excluir múltiplos registros de despesa de ponto extra: ${error.response?.data?.error || error.message}`);
    }
  });

  // Filter registros by description, category, or type
  const filterRegistrosDespesaPontoExtra = useCallback((term) => {
    if (!term || !registrosDespesaPontoExtra) return registrosDespesaPontoExtra;
    
    const searchTerm = term.toLowerCase();
    return registrosDespesaPontoExtra.filter(registro =>
      registro.descricao?.toLowerCase().includes(searchTerm) ||
      registro.categoriaDespesa?.nome?.toLowerCase().includes(searchTerm) ||
      registro.tipoDespesa?.nome?.toLowerCase().includes(searchTerm) ||
      registro.loja?.nome?.toLowerCase().includes(searchTerm) ||
      registro.pontosExtras?.nome?.toLowerCase().includes(searchTerm)
    );
  }, [registrosDespesaPontoExtra]);

  // Filter registros by date range
  const filterRegistrosDespesaPontoExtraByDateRange = useCallback((startDate, endDate) => {
    if (!startDate || !endDate || !registrosDespesaPontoExtra) return registrosDespesaPontoExtra;
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999); // Set to end of day
    
    return registrosDespesaPontoExtra.filter(registro => {
      const registroDate = new Date(registro.data);
      return registroDate >= start && registroDate <= end;
    });
  }, [registrosDespesaPontoExtra]);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    // Data
    registrosDespesaPontoExtra,
    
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
    refetchRegistrosDespesaPontoExtra,
    useRegistroDespesaPontoExtraById, // Custom hook for fetching a specific registro
    useComprovantePontoExtraUrl, // Custom hook for fetching comprovante URL
    createRegistroDespesaPontoExtra: createMutation.mutateAsync,
    createManyRegistrosDespesaPontoExtra: createManyMutation.mutateAsync,
    updateRegistroDespesaPontoExtra: updateMutation.mutateAsync,
    updateManyRegistrosDespesaPontoExtra: updateManyMutation.mutateAsync,
    deleteRegistroDespesaPontoExtra: deleteMutation.mutateAsync,
    deleteManyRegistrosDespesaPontoExtra: deleteManyMutation.mutateAsync,
    
    // Utility functions
    filterRegistrosDespesaPontoExtra,
    filterRegistrosDespesaPontoExtraByDateRange
  };
};

// Export standalone service for components that don't use hooks
export const registroDespesaPontoExtraService = {
  getAllRegistrosDespesaPontoExtra: fetchRegistrosDespesaPontoExtra,
  getRegistroDespesaPontoExtraById: fetchRegistroDespesaPontoExtraById,
  getComprovantePontoExtraUrl: fetchComprovantePontoExtraUrl,
  // These methods would need to be updated to handle FormData if used directly
  createRegistroDespesaPontoExtra: (formData) => instance.post('registro-despesa-ponto-extra/create', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  createManyRegistrosDespesaPontoExtra,
  updateRegistroDespesaPontoExtra: (formData) => instance.put('registro-despesa-ponto-extra/update/id', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  updateManyRegistrosDespesaPontoExtra,
  deleteRegistroDespesaPontoExtra,
  deleteManyRegistrosDespesaPontoExtra
};
