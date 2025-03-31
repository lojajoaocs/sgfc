import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { instance } from '../services/axios';

const fetchCategoriasPagamento = async () => {
  try {
    const response = await instance.get('categoria-pagamento/all');
    return response.data;
  } catch (error) {
    console.error('Error fetching categorias pagamento:', error);
    throw error;
  }
};

const createCategoriaPagamento = async (data) => {
  try {
    const response = await instance.post('categoria-pagamento/create', data);
    return response.data;
  } catch (error) {
    console.error('Error creating categoria pagamento:', error);
    throw error;
  }
};

const updateCategoriaPagamento = async (data) => {
  try {
    const response = await instance.put('categoria-pagamento/update/id',data);
    return response.data;
  } catch (error) {
    console.error('Error updating categoria pagamento:', error);
    throw error;
  }
};

const updateCategoriaPagamentoStatus = async (id, ativo) => {
  try {
    const response = await instance.put('categoria-pagamento/update/id', { id, ativo });
    return response.data;
  } catch (error) {
    console.error('Error updating categoria pagamento status:', error);
    throw error;
  }
};

const deleteCategoriaPagamento = async (id) => {
  try {
    const response = await instance.delete('categoria-pagamento/delete/id', { data: { id } });
    return response.data;
  } catch (error) {
    console.error('Error deleting categoria pagamento:', error);
    throw error;
  }
};

export const useCategoriaPagamento = () => {
  const queryClient = useQueryClient();

  const {
    data: categoriasPagamento,
    isLoading: isLoadingCategorias,
    error: categoriasError,
    refetch: refetchCategorias,
  } = useQuery({
    queryKey: ['categoriasPagamento'],
    queryFn: fetchCategoriasPagamento,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const createMutation = useMutation({
    mutationFn: createCategoriaPagamento,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categoriasPagamento'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: updateCategoriaPagamento,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categoriasPagamento'] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, ativo }) => updateCategoriaPagamentoStatus(id, ativo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categoriasPagamento'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteCategoriaPagamento,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categoriasPagamento'] });
    },
  });

  return {
    categoriasPagamento,
    isLoadingCategorias,
    categoriasError,
    createCategoriaPagamento: createMutation.mutateAsync,
    updateCategoriaPagamento: updateMutation.mutateAsync,
    updateCategoriaPagamentoStatus: statusMutation.mutateAsync,
    deleteCategoriaPagamento: deleteMutation.mutateAsync,
    refetchCategorias,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isUpdatingStatus: statusMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
};

// Service object for components that don't use hooks directly
export const categoriaPagamentoService = {
  getAllCategoriasPagamento: fetchCategoriasPagamento,
  createCategoriaPagamento,
  updateCategoriaPagamento,
  updateCategoriaPagamentoStatus,
  deleteCategoriaPagamento,
};
