import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { errorToastObject } from '../utils/toastObject';
import { instance } from '../services/axios';

/**
 * Hook to manage meta individual daily sales
 */
export const useMetaIndividualVendas = (metaIndividualId) => {
    const queryClient = useQueryClient();

    // Fetch vendas for meta individual
    const {
        data: vendas = [],
        isLoading,
        error,
        refetch
    } = useQuery({
        queryKey: ['meta-individual-vendas', metaIndividualId],
        queryFn: async () => {
            if (!metaIndividualId) return [];
            const response = await instance.get(`meta-individual-venda/${metaIndividualId}/vendas`);
            return response.data;
        },
        enabled: !!metaIndividualId,
        staleTime: 30000 // 30 seconds
    });

    // Add new sale
    const addVendaMutation = useMutation({
        mutationFn: async (vendaData) => {
            const response = await instance.post(`meta-individual-venda/${metaIndividualId}/vendas`, vendaData);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['meta-individual-vendas', metaIndividualId] });
            queryClient.invalidateQueries({ queryKey: ['metasIndividuais'] });
            toast.success('Venda adicionada com sucesso!');
        },
        onError: (error) => {
            const errorMessage = error.response?.data?.error || 'Erro ao adicionar venda';
            
            if (errorMessage.includes('excederia a receita')) {
                toast.warning(errorMessage, {
                    position: "top-center",
                    autoClose: 8000,
                    hideProgressBar: false,
                    closeOnClick: true,
                    pauseOnHover: true,
                    draggable: true,
                    progress: undefined,
                    theme: "light",
                    className: "bg-yellow-500 text-white font-bold py-2 px-4 rounded-full"
                });
            } else {
                toast.error(errorMessage, errorToastObject);
            }
        }
    });

    // Update sale
    const updateVendaMutation = useMutation({
        mutationFn: async ({ vendaId, vendaData }) => {
            const response = await instance.put(`meta-individual-venda/vendas/${vendaId}`, vendaData);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['meta-individual-vendas', metaIndividualId] });
            queryClient.invalidateQueries({ queryKey: ['metasIndividuais'] });
            toast.success('Venda atualizada com sucesso!');
        },
        onError: (error) => {
            const errorMessage = error.response?.data?.error || 'Erro ao atualizar venda';
            
            if (errorMessage.includes('excederia a receita')) {
                toast.warning(errorMessage, {
                    position: "top-center",
                    autoClose: 8000,
                    hideProgressBar: false,
                    closeOnClick: true,
                    pauseOnHover: true,
                    draggable: true,
                    progress: undefined,
                    theme: "light",
                    className: "bg-yellow-500 text-white font-bold py-2 px-4 rounded-full"
                });
            } else {
                toast.error(errorMessage, errorToastObject);
            }
        }
    });

    // Delete sale
    const deleteVendaMutation = useMutation({
        mutationFn: async (vendaId) => {
            const response = await instance.delete(`meta-individual-venda/vendas/${vendaId}`);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['meta-individual-vendas', metaIndividualId] });
            queryClient.invalidateQueries({ queryKey: ['metasIndividuais'] });
            toast.success('Venda removida com sucesso!');
        },
        onError: (error) => {
            console.error('Error deleting venda:', error);
            toast.error(error.response?.data?.error || 'Erro ao remover venda', errorToastObject);
        }
    });

    // Calculate total from vendas
    const totalFromVendas = vendas.reduce((sum, venda) => {
        const valor = typeof venda.valor === 'string' 
            ? parseFloat(venda.valor.replace(/\./g, '').replace(',', '.')) || 0
            : venda.valor || 0;
        return sum + valor;
    }, 0);

    return {
        vendas,
        totalFromVendas,
        isLoading,
        error,
        refetch,
        addVenda: addVendaMutation.mutate,
        updateVenda: updateVendaMutation.mutate,
        deleteVenda: deleteVendaMutation.mutate,
        isAddingVenda: addVendaMutation.isPending,
        isUpdatingVenda: updateVendaMutation.isPending,
        isDeletingVenda: deleteVendaMutation.isPending
    };
};

/**
 * Hook específico para criar vendas órfãs ou com meta
 */
export const useCreateVendaIndividual = () => {
    const queryClient = useQueryClient();
    
    const createVendaMutation = useMutation({
        mutationFn: async (vendaData) => {
            const response = await instance.post('meta-individual-venda/create', vendaData);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['meta-individual-vendas'] });
            queryClient.invalidateQueries({ queryKey: ['all-vendas-individuais'] });
            queryClient.invalidateQueries({ queryKey: ['metasIndividuais'] });
            toast.success('Venda criada com sucesso!');
        },
        onError: (error) => {
            const errorMessage = error.response?.data?.message || 'Erro ao criar venda';
            toast.error(errorMessage, errorToastObject);
        }
    });
    
    return {
        createVenda: createVendaMutation.mutateAsync,
        isCreating: createVendaMutation.isPending
    };
};

/**
 * Hook específico para atualizar venda individual
 */
export const useUpdateVendaIndividual = () => {
    const queryClient = useQueryClient();
    
    const updateVendaMutation = useMutation({
        mutationFn: async ({ vendaId, vendaData }) => {
            const response = await instance.put(`meta-individual-venda/vendas/${vendaId}`, vendaData);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['meta-individual-vendas'] });
            queryClient.invalidateQueries({ queryKey: ['all-vendas-individuais'] });
            queryClient.invalidateQueries({ queryKey: ['metasIndividuais'] });
            toast.success('Venda atualizada com sucesso!');
        },
        onError: (error) => {
            const errorMessage = error.response?.data?.message || 'Erro ao atualizar venda';
            toast.error(errorMessage, errorToastObject);
        }
    });
    
    return {
        updateVenda: updateVendaMutation.mutateAsync,
        isUpdating: updateVendaMutation.isPending
    };
};

/**
 * Hook para buscar todas as vendas individuais com filtros (para a página de histórico)
 */
export const useHistoricoVendasIndividuais = () => {
    const queryClient = useQueryClient();
    const [searchField, setSearchField] = useState('descricao');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedColaborador, setSelectedColaborador] = useState('');
    const [selectedLoja, setSelectedLoja] = useState('');

    // Fetch all vendas individuais
    const {
        data: vendas = [],
        isLoading,
        error,
        refetch
    } = useQuery({
        queryKey: ['all-vendas-individuais'],
        queryFn: async () => {
            try {
                const response = await instance.get('meta-individual-venda/all');
                return response.data;
            } catch (error) {
                console.error('Erro ao buscar vendas:', error);
                throw error;
            }
        },
        staleTime: 30000, // 30 seconds
        onError: (error) => {
            console.error('Query error:', error);
        }
    });

    // Use useMemo for filtering
    const filteredVendas = useMemo(() => {
        let filtered = vendas;
        
        if (searchQuery) {
            filtered = vendas.filter(venda => {
                if (searchField === 'colaborador') {
                    const colaboradorName = venda.meta_individual?.colaborador?.username || venda.meta_individual?.colaborador?.email || '';
                    return colaboradorName.toLowerCase().includes(searchQuery.toLowerCase());
                }
                if (searchField === 'loja') {
                    const lojaName = venda.meta_individual?.meta?.loja_campanha?.loja?.nome || '';
                    return lojaName.toLowerCase().includes(searchQuery.toLowerCase());
                }
                if (searchField === 'valor') {
                    const valor = String(venda.valor || '');
                    return valor.includes(searchQuery);
                }
                if (searchField === 'descricao') {
                    const descricao = venda.descricao || '';
                    return descricao.toLowerCase().includes(searchQuery.toLowerCase());
                }
                return false;
            });
        }
        
        if (selectedColaborador) {
            filtered = filtered.filter(venda => venda.meta_individual?.colaborador_id === selectedColaborador);
        }
        
        if (selectedLoja) {
            filtered = filtered.filter(venda => venda.meta_individual?.meta?.loja_campanha?.loja_id === selectedLoja);
        }
        
        return filtered;
    }, [vendas, searchQuery, searchField, selectedColaborador, selectedLoja]);

    // Delete venda
    const deleteVendaMutation = useMutation({
        mutationFn: async (vendaId) => {
            const response = await instance.delete(`meta-individual-venda/vendas/${vendaId}`);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['all-vendas-individuais'] });
            queryClient.invalidateQueries({ queryKey: ['meta-individual-vendas'] });
            queryClient.invalidateQueries({ queryKey: ['metasIndividuais'] });
            toast.success('Venda removida com sucesso!');
        },
        onError: (error) => {
            console.error('Error deleting venda:', error);
            toast.error(error.response?.data?.error || 'Erro ao remover venda', errorToastObject);
        }
    });

    return {
        // Data
        vendas,
        filteredVendas,
        
        // Filters
        searchField,
        searchQuery,
        selectedColaborador,
        selectedLoja,
        setSearchField,
        setSearchQuery,
        setSelectedColaborador,
        setSelectedLoja,
        
        // Status
        isLoading,
        error,
        isDeletingVenda: deleteVendaMutation.isPending,
        
        // Actions
        refetch,
        deleteVenda: deleteVendaMutation.mutateAsync
    };
};
