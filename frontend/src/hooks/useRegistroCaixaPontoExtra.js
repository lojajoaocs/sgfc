import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { instance } from '../services/axios';
import { errorToastObject } from '../utils/toastObject';

// API functions
const fetchRegistrosCaixaPontoExtra = async (filters = {}) => {
  try {
    const response = await instance.post('registro-caixa-ponto-extra/all', filters);
    console.log('Registros de Caixa Ponto Extra:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error fetching registros caixa ponto extra:', error);
    throw error;
  }
};

const fetchRegistroCaixaPontoExtraById = async (id) => {
  try {
    const response = await instance.post('registro-caixa-ponto-extra/get-by-id/id', { id });
    return response.data;
  } catch (error) {
    console.error(`Error fetching registro caixa ponto extra with id ${id}:`, error);
    throw error;
  }
};

// Function to fetch system records
const fetchSystemRegistrosCaixaPontoExtra = async (filters = {}) => {
  try {
    const response = await instance.post('registro-caixa-ponto-extra/system', filters);
    console.log('System Registros de Caixa Ponto Extra:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error fetching system registros caixa ponto extra:', error);
    throw error;
  }
};

// Function to reconcile system and user records
const reconcileRegistrosCaixaPontoExtra = async (params) => {
  try {
    const response = await instance.post('registro-caixa-ponto-extra/reconcile', params);
    console.log('Reconciliation result:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error reconciling registros caixa ponto extra:', error);
    throw error;
  }
};

// Function to resolve discrepancies
const resolveDiscrepancies = async (resolutions) => {
  try {
    const response = await instance.post('registro-caixa-ponto-extra/resolve-discrepancies', { resolutions });
    console.log('Resolution result:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error resolving discrepancies:', error);
    throw error;
  }
};

const createRegistroCaixaPontoExtra = async (data) => {
  try {
    const response = await instance.post('registro-caixa-ponto-extra/create', data);
    return response.data;
  } catch (error) {
    console.error('Error creating registro caixa ponto extra:', error);
    throw error;
  }
};

const createManyRegistrosCaixaPontoExtra = async (registros) => {
  try {
    const response = await instance.post('registro-caixa-ponto-extra/create-many',  registros);
    return response.data;
  } catch (error) {
    console.error('Error creating multiple registros caixa ponto extra:', error);
    throw error;
  }
};

const updateRegistroCaixaPontoExtra = async (data) => {
  try {
    const response = await instance.put('registro-caixa-ponto-extra/update/id', data);
    return response.data;
  } catch (error) {
    console.error('Error updating registro caixa ponto extra:', error);
    throw error;
  }
};

const updateManyRegistrosCaixaPontoExtra = async (registros) => {
  try {
    const response = await instance.put('registro-caixa-ponto-extra/update-many', { registros });
    return response.data;
  } catch (error) {
    console.error('Error updating multiple registros caixa ponto extra:', error);
    throw error;
  }
};

const deleteRegistroCaixaPontoExtra = async (id) => {
  try {
    const response = await instance.delete('registro-caixa-ponto-extra/delete/id', { data: { id } });
    return response.data;
  } catch (error) {
    console.error('Error deleting registro caixa ponto extra:', error);
    throw error;
  }
};

const deleteManyRegistroCaixaPontoExtra = async (ids) => {
  try {
    const response = await instance.delete('registro-caixa-ponto-extra/delete-many', { data: { ids } });
    return response.data;
  } catch (error) {
    console.error('Error deleting multiple registros caixa ponto extra:', error);
    throw error;
  }
};

export const useRegistroCaixaPontoExtra = () => {
  const [error, setError] = useState(null);
  const [systemRegistros, setSystemRegistros] = useState([]);
  const [isLoadingSystem, setIsLoadingSystem] = useState(false);
  const [discrepancies, setDiscrepancies] = useState([]);
  const [isReconciling, setIsReconciling] = useState(false);
  const queryClient = useQueryClient();

  // Query to fetch all registros caixa ponto extra
  const {
    data: registrosCaixaPontoExtra = [],
    isLoading,
    refetch: refetchRegistrosCaixaPontoExtra,
  } = useQuery({
    queryKey: ['registrosCaixaPontoExtra'],
    queryFn: () => fetchRegistrosCaixaPontoExtra(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    onError: (error) => {
      console.error('Failed to fetch registros caixa ponto extra:', error);
      toast.error('Falha ao carregar registros de caixa ponto extra', errorToastObject);
      setError(`Erro ao buscar registros de caixa ponto extra: ${error.response?.data?.error || error.message}`);
    }
  });

  // Function to fetch system records
  const getSystemRegistros = useCallback(async (filters = {}) => {
    setIsLoadingSystem(true);
    try {
      const data = await fetchSystemRegistrosCaixaPontoExtra({
        ...filters,
        sistema: true // Always ensure sistema=true for this endpoint
      });
      setSystemRegistros(data);
      return data;
    } catch (error) {
      console.error('Error fetching system registros:', error);
      toast.error('Falha ao carregar registros de sistema', errorToastObject);
      setError(`Erro ao buscar registros de sistema: ${error.response?.data?.error || error.message}`);
      throw error;
    } finally {
      setIsLoadingSystem(false);
    }
  }, []);

  // Function to reconcile system and user records
  const reconcileRecords = useCallback(async (params) => {
    setIsReconciling(true);
    try {
      const data = await reconcileRegistrosCaixaPontoExtra(params);
      setDiscrepancies(data.discrepancies);
      return data;
    } catch (error) {
      console.error('Error during reconciliation:', error);
      toast.error('Falha ao reconciliar registros', errorToastObject);
      setError(`Erro na reconciliação: ${error.response?.data?.error || error.message}`);
      throw error;
    } finally {
      setIsReconciling(false);
    }
  }, []);

  // Function to resolve discrepancies
  const resolveRecordDiscrepancies = useCallback(async (resolutions) => {
    setIsReconciling(true);
    try {
      const result = await resolveDiscrepancies(resolutions);
      queryClient.invalidateQueries({ queryKey: ['registrosCaixaPontoExtra'] });
      toast.success(`Reconciliação concluída: ${result.created} criados, ${result.updated} atualizados`);
      return result;
    } catch (error) {
      console.error('Error resolving discrepancies:', error);
      toast.error('Falha ao resolver discrepâncias', errorToastObject);
      setError(`Erro ao resolver discrepâncias: ${error.response?.data?.error || error.message}`);
      throw error;
    } finally {
      setIsReconciling(false);
    }
  }, [queryClient]);

  // Custom hook for fetching a single registro caixa ponto extra
  const useRegistroCaixaPontoExtraById = (id) => {
    return useQuery({
      queryKey: ['registroCaixaPontoExtra', id],
      queryFn: () => fetchRegistroCaixaPontoExtraById(id),
      enabled: !!id, // Only run if ID is provided
      staleTime: 5 * 60 * 1000,
      onError: (error) => {
        console.error(`Failed to fetch registro caixa ponto extra with id ${id}:`, error);
        toast.error('Falha ao carregar detalhes do registro de caixa ponto extra', errorToastObject);
        setError(`Erro ao buscar registro de caixa ponto extra: ${error.response?.data?.error || error.message}`);
      }
    });
  };

  // Mutation to create a new registro caixa ponto extra
  const createMutation = useMutation({
    mutationFn: createRegistroCaixaPontoExtra,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosCaixaPontoExtra'] });
      toast.success('Registro de caixa ponto extra criado com sucesso!');
    },
    onError: (error) => {
      console.error('Error creating registro caixa ponto extra:', error);
      toast.error(error.response?.data?.error || 'Erro ao criar registro de caixa ponto extra', errorToastObject);
      setError(`Erro ao criar registro de caixa ponto extra: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to create multiple registros caixa ponto extra
  const createManyMutation = useMutation({
    mutationFn: createManyRegistrosCaixaPontoExtra,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosCaixaPontoExtra'] });
      toast.success('Registros de caixa ponto extra criados com sucesso!');
    },
    onError: (error) => {
      console.error('Error creating multiple registros caixa ponto extra:', error);
      toast.error(error.response?.data?.error || 'Erro ao criar registros de caixa ponto extra', errorToastObject);
      setError(`Erro ao criar múltiplos registros de caixa ponto extra: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to update an existing registro caixa ponto extra
  const updateMutation = useMutation({
    mutationFn: updateRegistroCaixaPontoExtra,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['registrosCaixaPontoExtra'] });
      queryClient.invalidateQueries({ queryKey: ['registroCaixaPontoExtra', data.id] });
      toast.success('Registro de caixa ponto extra atualizado com sucesso!');
    },
    onError: (error) => {
      console.error('Error updating registro caixa ponto extra:', error);
      toast.error(error.response?.data?.error || 'Erro ao atualizar registro de caixa ponto extra', errorToastObject);
      setError(`Erro ao atualizar registro de caixa ponto extra: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to update multiple registros caixa ponto extra
  const updateManyMutation = useMutation({
    mutationFn: updateManyRegistrosCaixaPontoExtra,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosCaixaPontoExtra'] });
      toast.success('Registros de caixa ponto extra atualizados com sucesso!');
    },
    onError: (error) => {
      console.error('Error updating multiple registros caixa ponto extra:', error);
      toast.error(error.response?.data?.error || 'Erro ao atualizar registros de caixa ponto extra', errorToastObject);
      setError(`Erro ao atualizar múltiplos registros de caixa ponto extra: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to delete a registro caixa ponto extra
  const deleteMutation = useMutation({
    mutationFn: deleteRegistroCaixaPontoExtra,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosCaixaPontoExtra'] });
      toast.success('Registro de caixa ponto extra excluído com sucesso!');
    },
    onError: (error) => {
      console.error('Error deleting registro caixa ponto extra:', error);
      toast.error(error.response?.data?.error || 'Erro ao excluir registro de caixa ponto extra', errorToastObject);
      setError(`Erro ao excluir registro de caixa ponto extra: ${error.response?.data?.error || error.message}`);
    }
  });

  // Mutation to delete multiple registros caixa ponto extra
  const deleteManyMutation = useMutation({
    mutationFn: deleteManyRegistroCaixaPontoExtra,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrosCaixaPontoExtra'] });
      toast.success('Registros de caixa ponto extra excluídos com sucesso!');
    },
    onError: (error) => {
      console.error('Error deleting multiple registros caixa ponto extra:', error);
      toast.error(error.response?.data?.error || 'Erro ao excluir registros de caixa ponto extra', errorToastObject);
      setError(`Erro ao excluir múltiplos registros de caixa ponto extra: ${error.response?.data?.error || error.message}`);
    }
  });

  // Filter registros by description, category, or type
  const filterRegistrosCaixaPontoExtra = useCallback((term) => {
    if (!term || !registrosCaixaPontoExtra) return registrosCaixaPontoExtra;

    const searchTerm = term.toLowerCase();
    return registrosCaixaPontoExtra.filter(registro =>
      registro.descricao?.toLowerCase().includes(searchTerm) ||
      registro.pontoExtra?.loja?.nome?.toLowerCase().includes(searchTerm) ||
      registro.tipoPagamento?.nome?.toLowerCase().includes(searchTerm) ||
      registro.categoriaPagamento?.nome?.toLowerCase().includes(searchTerm)
    );
  }, [registrosCaixaPontoExtra]);

  /// Filter registros by date range
  const filterRegistrosCaixaPontoExtraByDateRange = useCallback((registros, startDate, endDate) => {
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
      // Handle both string and number values for valor
      let valorAsNumber = 0;
      if (typeof registro.valor === 'string') {
        valorAsNumber = parseFloat(registro.valor.replace(/\./g, '').replace(',', '.')) || 0;
      } else {
        valorAsNumber = registro.valor || 0;
      }
      
      return total + valorAsNumber;
    }, 0);
  }, []);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    // Data
    registrosCaixaPontoExtra,
    systemRegistros,
    discrepancies,

    // Status
    isLoading,
    isLoadingSystem,
    isReconciling,
    error,
    clearError,
    isCreating: createMutation.isPending,
    isCreatingMany: createManyMutation.isPending,
    isUpdating: updateMutation.isPending,
    isUpdatingMany: updateManyMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isDeletingMany: deleteManyMutation.isPending,

    // Actions
    refetchRegistrosCaixaPontoExtra,
    getSystemRegistros,
    reconcileRecords,
    resolveRecordDiscrepancies,
    useRegistroCaixaPontoExtraById, // Custom hook for fetching a specific registro
    createRegistroCaixaPontoExtra: createMutation.mutateAsync,
    createManyRegistrosCaixaPontoExtra: createManyMutation.mutateAsync,
    updateRegistroCaixaPontoExtra: updateMutation.mutateAsync,
    updateManyRegistrosCaixaPontoExtra: updateManyMutation.mutateAsync,
    deleteRegistroCaixaPontoExtra: deleteMutation.mutateAsync,
    deleteManyRegistroCaixaPontoExtra: deleteManyMutation.mutateAsync,

    // Utility functions
    filterRegistrosCaixaPontoExtra,
    filterRegistrosCaixaPontoExtraByDateRange,
    calculateTotal
  };
};

// Export standalone service for components that don't use hooks
export const registroCaixaPontoExtraService = {
  getAllRegistrosCaixaPontoExtra: fetchRegistrosCaixaPontoExtra,
  getSystemRegistrosCaixaPontoExtra: fetchSystemRegistrosCaixaPontoExtra,
  reconcileRegistrosCaixaPontoExtra,
  resolveDiscrepancies,
  getRegistroCaixaPontoExtraById: fetchRegistroCaixaPontoExtraById,
  createRegistroCaixaPontoExtra,
  createManyRegistrosCaixaPontoExtra,
  updateRegistroCaixaPontoExtra,
  updateManyRegistrosCaixaPontoExtra,
  deleteRegistroCaixaPontoExtra,
  deleteManyRegistroCaixaPontoExtra
};