import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { instance } from '../services/axios';
import { errorToastObject } from '../utils/toastObject';

// API functions
const fetchRegistrosCaixa = async () => {
  try {
    const response = await instance.get('registro-caixa/all');
    console.log('Registros de Caixa:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error fetching registros caixa:', error);
    throw error;
  }
};

const fetchRegistroCaixaById = async (id) => {
  try {
    const response = await instance.post('registro-caixa/get-by-id/id', { id });
    return response.data;
  } catch (error) {
    console.error(`Error fetching registro caixa with id ${id}:`, error);
    throw error;
  }
};

const createRegistroCaixa = async (data) => {
  try {
    const response = await instance.post('registro-caixa/create', data);
    return response.data;
  } catch (error) {
    console.error('Error creating registro caixa:', error);
    throw error;
  }
};

const createManyRegistrosCaixa = async (registros) => {
  try {
    const response = await instance.post('registro-caixa/create-many', registros);
    return response.data;
  } catch (error) {
    console.error('Error creating multiple registros caixa:', error);
    throw error;
  }
};

const updateRegistroCaixa = async (data) => {
  try {
    const response = await instance.put('registro-caixa/update/id', data);
    return response.data;
  } catch (error) {
    console.error('Error updating registro caixa:', error);
    throw error;
  }
};

const updateManyRegistrosCaixa = async (registros) => {
  try {
    const response = await instance.put('registro-caixa/update-many', registros);
    return response.data;
  } catch (error) {
    console.error('Error updating multiple registros caixa:', error);
    throw error;
  }
};

const deleteRegistroCaixa = async (id) => {
  try {
    const response = await instance.delete('registro-caixa/delete/id', { data: { id } });
    return response.data;
  } catch (error) {
    console.error('Error deleting registro caixa:', error);
    throw error;
  }
};

const deleteManyRegistroCaixa = async (ids) => {
  try {
    const response = await instance.delete('registro-despesa/delete-many', { data: { ids } });
    return response.data;
  } catch (error) {
    console.error('Error deleting multiple registros caixa:', error);
    throw error;
  }
};

export const useRegistroCaixa = () => {
  const [error, setError] = useState(null);
  const queryClient = useQueryClient();

  // Query to fetch all registros caixa
  const {
    data: registrosCaixa = [],
    isLoading,
    refetch: refetchRegistrosCaixa,
  } = useQuery({
    queryKey: ['registrosCaixa'],
    queryFn: fetchRegistrosCaixa,
    staleTime: 5 * 60 * 1000, // 5 minutes
    onError: (error) => {
      console.error('Failed to fetch registros caixa:', error);
      toast.error('Falha ao carregar registros de caixa', errorToastObject);
      setError(`Erro ao buscar registros de caixa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Custom hook for fetching a single registro caixa
  const useRegistroCaixaById = (id) => {
    return useQuery({
      queryKey: ['registroCaixa', id],
      queryFn: () => fetchRegistroCaixaById(id),
      enabled: !!id, // Only run if ID is provided
      staleTime: 5 * 60 * 1000,
      onError: (error) => {
        console.error(`Failed to fetch registro caixa with id ${id}:`, error);
        toast.error('Falha ao carregar detalhes do registro de caixa', errorToastObject);
        setError(`Erro ao buscar registro de caixa: ${error.response?.data?.error || error.message}`);
      }
    });
  };

  // Mutation to create a new registro caixa
  const createMutation = useMutation({
    mutationFn: createRegistroCaixa,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosCaixa'] });
      toast.success('Registro de caixa criado com sucesso!');
    },
    onError: (error) => {
      console.error('Error creating registro caixa:', error);
      toast.error(error.response?.data?.error || 'Erro ao criar registro de caixa', errorToastObject);
      setError(`Erro ao criar registro de caixa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to create multiple registros caixa
  const createManyMutation = useMutation({
    mutationFn: createManyRegistrosCaixa,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosCaixa'] });
      toast.success('Registros de caixa criados com sucesso!');
    },
    onError: (error) => {
      console.error('Error creating multiple registros caixa:', error);
      toast.error(error.response?.data?.error || 'Erro ao criar registros de caixa', errorToastObject);
      setError(`Erro ao criar múltiplos registros de caixa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to update an existing registro caixa
  const updateMutation = useMutation({
    mutationFn: updateRegistroCaixa,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['registrosCaixa'] });
      queryClient.invalidateQueries({ queryKey: ['registroCaixa', data.id] });
      toast.success('Registro de caixa atualizado com sucesso!');
    },
    onError: (error) => {
      console.error('Error updating registro caixa:', error);
      toast.error(error.response?.data?.error || 'Erro ao atualizar registro de caixa', errorToastObject);
      setError(`Erro ao atualizar registro de caixa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to update multiple registros caixa
  const updateManyMutation = useMutation({
    mutationFn: updateManyRegistrosCaixa,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosCaixa'] });
      toast.success('Registros de caixa atualizados com sucesso!');
    },
    onError: (error) => {
      console.error('Error updating multiple registros caixa:', error);
      toast.error(error.response?.data?.error || 'Erro ao atualizar registros de caixa', errorToastObject);
      setError(`Erro ao atualizar múltiplos registros de caixa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to delete a registro caixa
  const deleteMutation = useMutation({
    mutationFn: deleteRegistroCaixa,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosCaixa'] });
      toast.success('Registro de caixa excluído com sucesso!');
    },
    onError: (error) => {
      console.error('Error deleting registro caixa:', error);
      toast.error(error.response?.data?.error || 'Erro ao excluir registro de caixa', errorToastObject);
      setError(`Erro ao excluir registro de caixa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to delete multiple registros caixa
  const deleteManyMutation = useMutation({
    mutationFn: deleteManyRegistroCaixa,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosCaixa'] });
      toast.success('Registros de caixa excluídos com sucesso!');
    },
    onError: (error) => {
      console.error('Error deleting multiple registros caixa:', error);
      toast.error(error.response?.data?.error || 'Erro ao excluir registros de caixa', errorToastObject);
      setError(`Erro ao excluir múltiplos registros de caixa: ${error.response?.data?.error || error.message}`);
    }
  });

  // Filter registros by description, category, or type
  const filterRegistrosCaixa = useCallback((term) => {
    if (!term || !registrosCaixa) return registrosCaixa;

    const searchTerm = term.toLowerCase();
    return registrosCaixa.filter(registro =>
      registro.descricao?.toLowerCase().includes(searchTerm) ||
      registro.loja?.nome?.toLowerCase().includes(searchTerm) ||
      (registro.pagamentos && Array.isArray(registro.pagamentos) &&
        registro.pagamentos.some(p =>
          p.tipo_pagamento?.nome?.toLowerCase().includes(searchTerm)
        )
      )
    );
  }, [registrosCaixa]);

  // Filter registros by date range
  const filterRegistrosCaixaByDateRange = useCallback((registros, startDate, endDate) => {
    if (!startDate || !endDate || !registros) return registros;

    // Create date objects with fixed time to avoid timezone issues
    const start = new Date(`${startDate}T00:00:00`);
    const end = new Date(`${endDate}T23:59:59`);

    return registros.filter(registro => {
      // Parse the date from the registro, handling timezone issues
      const dateStr = registro.data.split('T')[0];
      const registroDate = new Date(`${dateStr}T12:00:00`);

      const isInRange = registroDate >= start && registroDate <= end;
      return isInRange;
    });
  }, []);

  // Calculate total for filtered registros
  const calculateTotal = useCallback((registros) => {
    if (!registros || registros.length === 0) return 0;

    return registros.reduce((total, registro) => {
      if (!registro.pagamentos || !Array.isArray(registro.pagamentos)) return total;

      const registroTotal = registro.pagamentos.reduce(
        (sum, payment) => sum + (payment.valor || 0),
        0
      );

      return total + registroTotal;
    }, 0);
  }, []);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    // Data
    registrosCaixa,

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
    refetchRegistrosCaixa,
    useRegistroCaixaById, // Custom hook for fetching a specific registro
    createRegistroCaixa: createMutation.mutateAsync,
    createManyRegistrosCaixa: createManyMutation.mutateAsync,
    updateRegistroCaixa: updateMutation.mutateAsync,
    updateManyRegistrosCaixa: updateManyMutation.mutateAsync,
    deleteRegistroCaixa: deleteMutation.mutateAsync,
    deleteManyRegistroCaixa: deleteManyMutation.mutateAsync,

    // Utility functions
    filterRegistrosCaixa,
    filterRegistrosCaixaByDateRange,
    calculateTotal
  };
};

// Export standalone service for components that don't use hooks
export const registroCaixaService = {
  getAllRegistrosCaixa: fetchRegistrosCaixa,
  getRegistroCaixaById: fetchRegistroCaixaById,
  createRegistroCaixa,
  createManyRegistrosCaixa,
  updateRegistroCaixa,
  updateManyRegistrosCaixa,
  deleteRegistroCaixa,
  deleteManyRegistroCaixa
};
