import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { instance } from '../services/axios';
import { errorToastObject } from '../utils/toastObject';

// API functions
const fetchRegistrosCaixaVendaCorporativa = async (filters = {}) => {
    try {
        const response = await instance.post('registro-caixa-venda-corporativa/all', filters);
        console.log('Registros de Caixa Venda Corporativa:', response.data);
        return response.data;
    } catch (error) {
        console.error('Error fetching registros caixa venda corporativa:', error);
        throw error;
    }
};

const fetchRegistroCaixaVendaCorporativaById = async (id) => {
    try {
        const response = await instance.post('registro-caixa-venda-corporativa/get-by-id/id', { id });
        return response.data;
    } catch (error) {
        console.error(`Error fetching registro caixa venda corporativa with id ${id}:`, error);
        throw error;
    }
};

const fetchRegistroCaixaVendaCorporativaByVendaCorporativa = async (venda_corporativa_id) => {
    try {
        const response = await instance.post('registro-caixa-venda-corporativa/by-venda-corporativa', { venda_corporativa_id });
        return response.data;
    } catch (error) {
        console.error(`Error fetching registros by venda corporativa ${venda_corporativa_id}:`, error);
        throw error;
    }
};

const fetchRegistroCaixaVendaCorporativaByLoja = async (loja_id) => {
    try {
        const response = await instance.post('registro-caixa-venda-corporativa/by-loja', { loja_id });
        return response.data;
    } catch (error) {
        console.error(`Error fetching registros by loja ${loja_id}:`, error);
        throw error;
    }
};

// Function to fetch system records
const fetchSystemRegistrosCaixaVendaCorporativa = async (filters = {}) => {
    try {
        const response = await instance.post('registro-caixa-venda-corporativa/system', filters);
        console.log('System Registros de Caixa Venda Corporativa:', response.data);
        return response.data;
    } catch (error) {
        console.error('Error fetching system registros caixa venda corporativa:', error);
        throw error;
    }
};

// Function to reconcile system and user records
const reconcileRegistrosCaixaVendaCorporativa = async (params) => {
    try {
        const response = await instance.post('registro-caixa-venda-corporativa/reconcile', params);
        console.log('Reconciliation result:', response.data);
        return response.data;
    } catch (error) {
        console.error('Error reconciling registros caixa venda corporativa:', error);
        throw error;
    }
};

// Function to resolve discrepancies
const resolveDiscrepancies = async (resolutions) => {
    try {
        const response = await instance.post('registro-caixa-venda-corporativa/resolve-discrepancies', { resolutions });
        console.log('Resolution result:', response.data);
        return response.data;
    } catch (error) {
        console.error('Error resolving discrepancies:', error);
        throw error;
    }
};

const createRegistroCaixaVendaCorporativa = async (data) => {
    try {
        const response = await instance.post('registro-caixa-venda-corporativa/create', data);
        return response.data;
    } catch (error) {
        console.error('Error creating registro caixa venda corporativa:', error);
        throw error;
    }
};

const createManyRegistrosCaixaVendaCorporativa = async (registros) => {
    try {
        const response = await instance.post('registro-caixa-venda-corporativa/create-many', registros);
        return response.data;
    } catch (error) {
        console.error('Error creating multiple registros caixa venda corporativa:', error);
        throw error;
    }
};

const updateRegistroCaixaVendaCorporativa = async (data) => {
    try {
        const response = await instance.put('registro-caixa-venda-corporativa/update/id', data);
        return response.data;
    } catch (error) {
        console.error('Error updating registro caixa venda corporativa:', error);
        throw error;
    }
};

const updateManyRegistrosCaixaVendaCorporativa = async (registros) => {
    try {
        const response = await instance.put('registro-caixa-venda-corporativa/update-many', { registros });
        return response.data;
    } catch (error) {
        console.error('Error updating multiple registros caixa venda corporativa:', error);
        throw error;
    }
};

const deleteRegistroCaixaVendaCorporativa = async (id) => {
    try {
        const response = await instance.delete('registro-caixa-venda-corporativa/delete/id', { data: { id } });
        return response.data;
    } catch (error) {
        console.error('Error deleting registro caixa venda corporativa:', error);
        throw error;
    }
};

const deleteManyRegistroCaixaVendaCorporativa = async (ids) => {
    try {
        const response = await instance.delete('registro-caixa-venda-corporativa/delete-many', { data: { ids } });
        return response.data;
    } catch (error) {
        console.error('Error deleting multiple registros caixa venda corporativa:', error);
        throw error;
    }
};

export const useRegistroCaixaVendaCorporativa = () => {
    const [error, setError] = useState(null);
    const [systemRegistros, setSystemRegistros] = useState([]);
    const [isLoadingSystem, setIsLoadingSystem] = useState(false);
    const [discrepancies, setDiscrepancies] = useState([]);
    const [isReconciling, setIsReconciling] = useState(false);
    const queryClient = useQueryClient();

    // Query to fetch all registros caixa venda corporativa
    const {
        data: registrosCaixaVendaCorporativa = [],
        isLoading,
        refetch: refetchRegistrosCaixaVendaCorporativa,
    } = useQuery({
        queryKey: ['registrosCaixaVendaCorporativa'],
        queryFn: fetchRegistrosCaixaVendaCorporativa,
        staleTime: 5 * 60 * 1000, // 5 minutes
        onError: (error) => {
            console.error('Failed to fetch registros caixa venda corporativa:', error);
            toast.error('Falha ao carregar registros de caixa venda corporativa', errorToastObject);
            setError(`Erro ao buscar registros de caixa venda corporativa: ${error.response?.data?.error || error.message}`);
        }
    });

    // Custom hook for fetching a single registro caixa venda corporativa
    const useRegistroCaixaVendaCorporativaById = (id) => {
        return useQuery({
            queryKey: ['registroCaixaVendaCorporativa', id],
            queryFn: () => fetchRegistroCaixaVendaCorporativaById(id),
            enabled: !!id, // Only run if ID is provided
            staleTime: 5 * 60 * 1000,
            onError: (error) => {
                console.error(`Failed to fetch registro caixa venda corporativa with id ${id}:`, error);
                toast.error('Falha ao carregar detalhes do registro de caixa venda corporativa', errorToastObject);
                setError(`Erro ao buscar registro de caixa venda corporativa: ${error.response?.data?.error || error.message}`);
            }
        });
    };

    // Function to fetch system records
    const getSystemRegistros = useCallback(async (filters = {}) => {
        setIsLoadingSystem(true);
        try {
            const data = await fetchSystemRegistrosCaixaVendaCorporativa({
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
            const data = await reconcileRegistrosCaixaVendaCorporativa(params);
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
            queryClient.invalidateQueries({ queryKey: ['registrosCaixaVendaCorporativa'] });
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

    // Mutation to create a new registro caixa venda corporativa
    const createMutation = useMutation({
        mutationFn: createRegistroCaixaVendaCorporativa,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['registrosCaixaVendaCorporativa'] });
            toast.success('Registro de caixa venda corporativa criado com sucesso!');
        },
        onError: (error) => {
            console.error('Error creating registro caixa venda corporativa:', error);
            toast.error(error.response?.data?.error || 'Erro ao criar registro de caixa venda corporativa', errorToastObject);
            setError(`Erro ao criar registro de caixa venda corporativa: ${error.response?.data?.error || error.message}`);
        }
    });

    // Mutation to create multiple registros caixa venda corporativa
    const createManyMutation = useMutation({
        mutationFn: createManyRegistrosCaixaVendaCorporativa,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['registrosCaixaVendaCorporativa'] });
            toast.success('Registros de caixa venda corporativa criados com sucesso!');
        },
        onError: (error) => {
            console.error('Error creating multiple registros caixa venda corporativa:', error);
            toast.error(error.response?.data?.error || 'Erro ao criar registros de caixa venda corporativa', errorToastObject);
            setError(`Erro ao criar múltiplos registros de caixa venda corporativa: ${error.response?.data?.error || error.message}`);
        }
    });

    // Mutation to update an existing registro caixa venda corporativa
    const updateMutation = useMutation({
        mutationFn: updateRegistroCaixaVendaCorporativa,
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['registrosCaixaVendaCorporativa'] });
            queryClient.invalidateQueries({ queryKey: ['registroCaixaVendaCorporativa', data.id] });
            toast.success('Registro de caixa venda corporativa atualizado com sucesso!');
        },
        onError: (error) => {
            console.error('Error updating registro caixa venda corporativa:', error);
            toast.error(error.response?.data?.error || 'Erro ao atualizar registro de caixa venda corporativa', errorToastObject);
            setError(`Erro ao atualizar registro de caixa venda corporativa: ${error.response?.data?.error || error.message}`);
        }
    });

    // Mutation to update multiple registros caixa venda corporativa
    const updateManyMutation = useMutation({
        mutationFn: updateManyRegistrosCaixaVendaCorporativa,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['registrosCaixaVendaCorporativa'] });
            toast.success('Registros de caixa venda corporativa atualizados com sucesso!');
        },
        onError: (error) => {
            console.error('Error updating multiple registros caixa venda corporativa:', error);
            toast.error(error.response?.data?.error || 'Erro ao atualizar registros de caixa venda corporativa', errorToastObject);
            setError(`Erro ao atualizar múltiplos registros de caixa venda corporativa: ${error.response?.data?.error || error.message}`);
        }
    });

    // Mutation to delete a registro caixa venda corporativa
    const deleteMutation = useMutation({
        mutationFn: deleteRegistroCaixaVendaCorporativa,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['registrosCaixaVendaCorporativa'] });
            toast.success('Registro de caixa venda corporativa excluído com sucesso!');
        },
        onError: (error) => {
            console.error('Error deleting registro caixa venda corporativa:', error);
            toast.error(error.response?.data?.error || 'Erro ao excluir registro de caixa venda corporativa', errorToastObject);
            setError(`Erro ao excluir registro de caixa venda corporativa: ${error.response?.data?.error || error.message}`);
        }
    });

    // Mutation to delete multiple registros caixa venda corporativa
    const deleteManyMutation = useMutation({
        mutationFn: deleteManyRegistroCaixaVendaCorporativa,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['registrosCaixaVendaCorporativa'] });
            toast.success('Registros de caixa venda corporativa excluídos com sucesso!');
        },
        onError: (error) => {
            console.error('Error deleting multiple registros caixa venda corporativa:', error);
            toast.error(error.response?.data?.error || 'Erro ao excluir registros de caixa venda corporativa', errorToastObject);
            setError(`Erro ao excluir múltiplos registros de caixa venda corporativa: ${error.response?.data?.error || error.message}`);
        }
    });

    // Filter registros by description, category, or type
    const filterRegistrosCaixaVendaCorporativa = useCallback((term) => {
        if (!term || !registrosCaixaVendaCorporativa) return registrosCaixaVendaCorporativa;

        const searchTerm = term.toLowerCase();
        return registrosCaixaVendaCorporativa.filter(registro =>
            registro.descricao?.toLowerCase().includes(searchTerm) ||
            registro.vendaCorporativa?.nome?.toLowerCase().includes(searchTerm) ||
            registro.tipoPagamento?.nome?.toLowerCase().includes(searchTerm) ||
            registro.categoriaPagamento?.nome?.toLowerCase().includes(searchTerm)
        );
    }, [registrosCaixaVendaCorporativa]);

    // Filter registros by date range
    const filterRegistrosCaixaVendaCorporativaByDateRange = useCallback((registros, startDate, endDate) => {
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
        registrosCaixaVendaCorporativa,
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
        refetchRegistrosCaixaVendaCorporativa,
        getSystemRegistros,
        reconcileRecords,
        resolveRecordDiscrepancies,
        useRegistroCaixaVendaCorporativaById, // Custom hook for fetching a specific registro
        createRegistroCaixaVendaCorporativa: createMutation.mutateAsync,
        createManyRegistrosCaixaVendaCorporativa: createManyMutation.mutateAsync,
        updateRegistroCaixaVendaCorporativa: updateMutation.mutateAsync,
        updateManyRegistrosCaixaVendaCorporativa: updateManyMutation.mutateAsync,
        deleteRegistroCaixaVendaCorporativa: deleteMutation.mutateAsync,
        deleteManyRegistroCaixaVendaCorporativa: deleteManyMutation.mutateAsync,

        // Utility functions
        filterRegistrosCaixaVendaCorporativa,
        filterRegistrosCaixaVendaCorporativaByDateRange,
        calculateTotal
    };
};

// Export standalone service for components that don't use hooks
export const registroCaixaVendaCorporativaService = {
    getAllRegistrosCaixaVendaCorporativa: fetchRegistrosCaixaVendaCorporativa,
    getRegistroCaixaVendaCorporativaById: fetchRegistroCaixaVendaCorporativaById,
    getRegistroCaixaVendaCorporativaByVendaCorporativa: fetchRegistroCaixaVendaCorporativaByVendaCorporativa,
    getRegistroCaixaVendaCorporativaByLoja: fetchRegistroCaixaVendaCorporativaByLoja,
    getSystemRegistrosCaixaVendaCorporativa: fetchSystemRegistrosCaixaVendaCorporativa,
    reconcileRegistrosCaixaVendaCorporativa,
    resolveDiscrepancies,
    createRegistroCaixaVendaCorporativa,
    createManyRegistrosCaixaVendaCorporativa,
    updateRegistroCaixaVendaCorporativa,
    updateManyRegistrosCaixaVendaCorporativa,
    deleteRegistroCaixaVendaCorporativa,
    deleteManyRegistroCaixaVendaCorporativa
};
