import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { instance } from '../services/axios';
import { errorToastObject } from '../utils/toastObject';

// API functions
const fetchRegistrosDespesa = async () => {
  try {
    const response = await instance.get('registro-despesa/all');
    console.log('Registros despesa fetched successfully:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error fetching registros despesa:', error);
    throw error;
  }
};

const fetchRegistroDespesaById = async (id) => {
  try {
    const response = await instance.post('registro-despesa/get-by-id/id', { id });
    return response.data;
  } catch (error) {
    console.error(`Error fetching registro despesa with id ${id}:`, error);
    throw error;
  }
};

const fetchComprovanteUrl = async (publicId) => {
  try {
    const response = await instance.post('registro-despesa/comprovante/publicId',  {publicId} );
    return response.data.url;
  } catch (error) {
    console.error('Error fetching comprovante URL:', error);
    throw error;
  }
};

// No longer used directly - we'll use FormData in the mutation
// const createRegistroDespesa = async (data) => { ... }

// Updated to handle multiple registros with FormData
const createManyRegistrosDespesa = async (registros) => {
  try {
    // For multiple registros, we still use JSON
    const response = await instance.post('registro-despesa/create-many', registros);
    return response.data;
  } catch (error) {
    console.error('Error creating multiple registros despesa:', error);
    throw error;
  }
};

// No longer used directly - we'll use FormData in the mutation
// const updateRegistroDespesa = async (data) => { ... }

const updateManyRegistrosDespesa = async (registros) => {
  try {
    const response = await instance.put('registro-despesa/update-many', registros);
    return response.data;
  } catch (error) {
    console.error('Error updating multiple registros despesa:', error);
    throw error;
  }
};

const deleteRegistroDespesa = async (id) => {
  try {
    const response = await instance.delete('registro-despesa/delete/id', { data: { id } });
    return response.data;
  } catch (error) {
    console.error('Error deleting registro despesa:', error);
    throw error;
  }
};

const deleteManyRegistrosDespesa = async (ids) => {
  try {
    const response = await instance.delete('registro-despesa/delete-many', { data: { ids } });
    return response.data;
  } catch (error) {
    console.error('Error deleting multiple registros despesa:', error);
    throw error;
  }
};

export const useRegistroDespesa = () => {
  const [error, setError] = useState(null);
  const queryClient = useQueryClient();

  // Query to fetch all registros despesa
  const {
    data: registrosDespesa = [],
    isLoading,
    refetch: refetchRegistrosDespesa,
  } = useQuery({
    queryKey: ['registrosDespesa'],
    queryFn: fetchRegistrosDespesa,
    staleTime: 5 * 60 * 1000, // 5 minutes
    onError: (error) => {
      console.error('Failed to fetch registros despesa:', error);
      toast.error('Falha ao carregar registros de despesa', errorToastObject);
      setError(`Erro ao buscar registros de despesa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Custom hook for fetching a single registro despesa
  const useRegistroDespesaById = (id) => {
    return useQuery({
      queryKey: ['registroDespesa', id],
      queryFn: () => fetchRegistroDespesaById(id),
      enabled: !!id, // Only run if ID is provided
      staleTime: 5 * 60 * 1000,
      onError: (error) => {
        console.error(`Failed to fetch registro despesa with id ${id}:`, error);
        toast.error('Falha ao carregar detalhes do registro de despesa', errorToastObject);
        setError(`Erro ao buscar registro de despesa: ${error.response?.data?.error || error.message}`);
      }
    });
  };

  // Custom hook for fetching comprovante URL
  const useComprovanteUrl = (publicId) => {
    return useQuery({
      queryKey: ['comprovanteUrl', publicId],
      queryFn: () => fetchComprovanteUrl(publicId),
      enabled: !!publicId, // Only run if publicId is provided
      staleTime: 60 * 60 * 1000, // 1 hour
      onError: (error) => {
        console.error(`Failed to fetch comprovante URL for ${publicId}:`, error);
        toast.error('Falha ao carregar comprovante', errorToastObject);
      }
    });
  };

  // Mutation to create a new registro despesa with file upload
  const createMutation = useMutation({
    mutationFn: async (formData) => {
      // formData should be a FormData object with all fields including the file
      const response = await instance.post('registro-despesa/create', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosDespesa'] });
      toast.success('Registro de despesa criado com sucesso!');
    },
    onError: (error) => {
      console.error('Error creating registro despesa:', error);
      toast.error(error.response?.data?.error || 'Erro ao criar registro de despesa', errorToastObject);
      setError(`Erro ao criar registro de despesa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to create multiple registros despesa
  const createManyMutation = useMutation({
    mutationFn: createManyRegistrosDespesa,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosDespesa'] });
      toast.success('Registros de despesa criados com sucesso!');
    },
    onError: (error) => {
      console.error('Error creating multiple registros despesa:', error);
      toast.error(error.response?.data?.error || 'Erro ao criar registros de despesa', errorToastObject);
      setError(`Erro ao criar múltiplos registros de despesa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to update an existing registro despesa with file upload
  const updateMutation = useMutation({
    mutationFn: async (formData) => {
      // formData should be a FormData object with all fields including the file
      const response = await instance.put('registro-despesa/update/id', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['registrosDespesa'] });
      queryClient.invalidateQueries({ queryKey: ['registroDespesa', data.id] });
      queryClient.invalidateQueries({ queryKey: ['comprovanteUrl', data.comprovante] });
      toast.success('Registro de despesa atualizado com sucesso!');
    },
    onError: (error) => {
      console.error('Error updating registro despesa:', error);
      toast.error(error.response?.data?.error || 'Erro ao atualizar registro de despesa', errorToastObject);
      setError(`Erro ao atualizar registro de despesa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to update multiple registros despesa
  const updateManyMutation = useMutation({
    mutationFn: updateManyRegistrosDespesa,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosDespesa'] });
      toast.success('Registros de despesa atualizados com sucesso!');
    },
    onError: (error) => {
      console.error('Error updating multiple registros despesa:', error);
      toast.error(error.response?.data?.error || 'Erro ao atualizar registros de despesa', errorToastObject);
      setError(`Erro ao atualizar múltiplos registros de despesa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to delete a registro despesa
  const deleteMutation = useMutation({
    mutationFn: deleteRegistroDespesa,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosDespesa'] });
      // We don't know the comprovante ID here, so we can't invalidate that specific query
      toast.success('Registro de despesa excluído com sucesso!');
    },
    onError: (error) => {
      console.error('Error deleting registro despesa:', error);
      toast.error(error.response?.data?.error || 'Erro ao excluir registro de despesa', errorToastObject);
      setError(`Erro ao excluir registro de despesa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to delete multiple registros despesa
  const deleteManyMutation = useMutation({
    mutationFn: deleteManyRegistrosDespesa,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosDespesa'] });
      toast.success('Registros de despesa excluídos com sucesso!');
    },
    onError: (error) => {
      console.error('Error deleting multiple registros despesa:', error);
      toast.error(error.response?.data?.error || 'Erro ao excluir registros de despesa', errorToastObject);
      setError(`Erro ao excluir múltiplos registros de despesa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Filter registros by description, category, or type
  const filterRegistrosDespesa = useCallback((term) => {
    if (!term || !registrosDespesa) return registrosDespesa;
    
    const searchTerm = term.toLowerCase();
    return registrosDespesa.filter(registro =>
      registro.descricao?.toLowerCase().includes(searchTerm) ||
      registro.categoriaDespesa?.nome?.toLowerCase().includes(searchTerm) ||
      registro.tipoDespesa?.nome?.toLowerCase().includes(searchTerm) ||
      registro.loja?.nome?.toLowerCase().includes(searchTerm)
    );
  }, [registrosDespesa]);

  // Filter registros by date range
  const filterRegistrosDespesaByDateRange = useCallback((startDate, endDate) => {
    if (!startDate || !endDate || !registrosDespesa) return registrosDespesa;
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999); // Set to end of day
    
    return registrosDespesa.filter(registro => {
      const registroDate = new Date(registro.data);
      return registroDate >= start && registroDate <= end;
    });
  }, [registrosDespesa]);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    // Data
    registrosDespesa,
    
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
    refetchRegistrosDespesa,
    useRegistroDespesaById, // Custom hook for fetching a specific registro
    useComprovanteUrl, // Custom hook for fetching comprovante URL
    createRegistroDespesa: createMutation.mutateAsync,
    createManyRegistrosDespesa: createManyMutation.mutateAsync,
    updateRegistroDespesa: updateMutation.mutateAsync,
    updateManyRegistrosDespesa: updateManyMutation.mutateAsync,
    deleteRegistroDespesa: deleteMutation.mutateAsync,
    deleteManyRegistrosDespesa: deleteManyMutation.mutateAsync,
    
    // Utility functions
    filterRegistrosDespesa,
    filterRegistrosDespesaByDateRange
  };
};

// Export standalone service for components that don't use hooks
export const registroDespesaService = {
  getAllRegistrosDespesa: fetchRegistrosDespesa,
  getRegistroDespesaById: fetchRegistroDespesaById,
  getComprovanteUrl: fetchComprovanteUrl,
  // These methods would need to be updated to handle FormData if used directly
  createRegistroDespesa: (formData) => instance.post('registro-despesa/create', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  createManyRegistrosDespesa,
  updateRegistroDespesa: (formData) => instance.put('registro-despesa/update/id', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  updateManyRegistrosDespesa,
  deleteRegistroDespesa,
  deleteManyRegistrosDespesa
};
