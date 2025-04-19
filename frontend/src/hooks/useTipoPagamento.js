import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { instance } from '../services/axios';

const fetchTiposPagamento = async () => {
  try {
    const response = await instance.get('tipo-pagamento/all');
    console.log('fetch All Tipos Pagamentos',response.data);
    return response.data;
  } catch (error) {
    console.error('Error fetching tipos pagamento:', error);
    throw error;
  }
};

const createTipoPagamento = async (data) => {
  try {
    const response = await instance.post('tipo-pagamento/create', data);
    return response.data;
  } catch (error) {
    console.error('Error creating tipo pagamento:', error);
    throw error;
  }
};

const updateTipoPagamento = async (data) => {
  try {
    //const id = data.id
    const response = await instance.put('tipo-pagamento/update/id', data);
    return response.data;
  } catch (error) {
    console.error('Error updating tipo pagamento:', error);
    throw error;
  }
};

const updateTipoPagamentoStatus = async (id, ativo) => {
  try {
    const response = await instance.put('tipo-pagamento/update/id', { id, ativo });
    return response.data;
  } catch (error) {
    console.error('Error updating tipo pagamento status:', error);
    throw error;
  }
};

const deleteTipoPagamento = async (id) => {
  try {
    const response = await instance.delete('tipo-pagamento/delete/id', { data: { id } });
    return response.data;
  } catch (error) {
    console.error('Error deleting tipo pagamento:', error);
    throw error;
  }
};

export const useTipoPagamento = () => {
  const queryClient = useQueryClient();

  const {
    data: tiposPagamento,
    isLoading: isLoadingTipos,
    error: tiposError,
    refetch: refetchTipos,
  } = useQuery({
    queryKey: ['tiposPagamento'],
    queryFn: fetchTiposPagamento,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const createMutation = useMutation({
    mutationFn: createTipoPagamento,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tiposPagamento'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: updateTipoPagamento,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tiposPagamento'] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, ativo }) => updateTipoPagamentoStatus(id, ativo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tiposPagamento'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTipoPagamento,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tiposPagamento'] });
    },
  });

  return {
    tiposPagamento,
    isLoadingTipos,
    tiposError,
    createTipoPagamento: createMutation.mutateAsync,
    updateTipoPagamento: updateMutation.mutateAsync,
    updateTipoPagamentoStatus: statusMutation.mutateAsync,
    deleteTipoPagamento: deleteMutation.mutateAsync,
    refetchTipos,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isUpdatingStatus: statusMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
};

// Service object for components that don't use hooks directly
export const tipoPagamentoService = {
  getAllTiposPagamento: fetchTiposPagamento,
  createTipoPagamento,
  updateTipoPagamento,
  updateTipoPagamentoStatus,
  deleteTipoPagamento,
};
