import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { instance } from '../services/axios';
import { toast } from 'react-toastify';

export const useLojas = () => {
  const queryClient = useQueryClient();

  // Fetch all lojas - Updated to v5 syntax
  const { data: lojas = [], isLoading, refetch: refetchLojas } = useQuery({
    queryKey: ['lojas'],
    queryFn: async () => {
      const response = await instance.get('loja/all');
      return response.data;
    },
    onError: (error) => {
      console.error('Error fetching lojas:', error);
      toast.error('Falha ao carregar lojas');
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Create a new loja - Updated to v5 syntax
  const { mutateAsync: createLoja, isPending: isCreating } = useMutation({
    mutationFn: async (data) => {
      // Extract campanha_id from the form data
      const { campanha_id, ...lojaData } = data;
      
      // First create the loja
      const response = await instance.post('loja/create', lojaData);
      
      // If a campanha_id was provided, associate it with the loja
      if (campanha_id && response.data?.id) {
        await instance.post('loja-campanha/create', {
          loja_id: response.data.id,
          campanha_id
        });
      }
      
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
    },
    onError: (error) => {
      console.error('Error creating loja:', error);
      throw error;
    }
  });

  // Update an existing loja - Updated to v5 syntax
  const { mutateAsync: updateLoja, isPending: isUpdating } = useMutation({
    mutationFn: async (data) => {
      // Extract campanha_id from the form data
      const { campanha_id, ...lojaData } = data;
      
      // Update the loja
      const response = await instance.put('loja/update/id', lojaData);
      
      // If a campanha_id was provided, associate it with the loja
      if (campanha_id) {
        await instance.post('loja-campanha/create', {
          loja_id: lojaData.id,
          campanha_id
        });
      }
      
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      queryClient.invalidateQueries({ queryKey: ['loja', variables.id] });
    },
    onError: (error) => {
      console.error('Error updating loja:', error);
      throw error;
    }
  });

  // Delete a loja - Updated to v5 syntax
  const { mutateAsync: deleteLoja, isPending: isDeleting } = useMutation({
    mutationFn: async (id) => {
      const response = await instance.delete('loja/delete/id', { data: { id } });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      toast.success('Loja excluída com sucesso');
    },
    onError: (error) => {
      console.error('Error deleting loja:', error);
      toast.error('Falha ao excluir loja');
      throw error;
    }
  });

  // Update loja status - Updated to v5 syntax
  const { mutateAsync: updateLojaStatus, isPending: isUpdatingStatus } = useMutation({
    mutationFn: async ({ id, ativo }) => {
      const response = await instance.put('loja/update/id', { id, ativo });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
    },
    onError: (error) => {
      console.error('Error updating loja status:', error);
      toast.error('Falha ao atualizar status da loja');
      throw error;
    }
  });

  // Add a loja to a campanha - Updated to v5 syntax
  const { mutateAsync: addLojaToCampanha, isPending: isAddingToCampanha } = useMutation({
    mutationFn: async ({ loja_id, campanha_id }) => {
      const response = await instance.post('loja-campanha/create', { loja_id, campanha_id });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      queryClient.invalidateQueries({ queryKey: ['loja', variables.loja_id] });
      toast.success('Loja adicionada à campanha com sucesso');
    },
    onError: (error) => {
      console.error('Error adding loja to campanha:', error);
      toast.error('Falha ao adicionar loja à campanha');
      throw error;
    }
  });

  // Remove a loja from a campanha - Updated to v5 syntax
  const { mutateAsync: removeLojaCampanha, isPending: isRemovingFromCampanha } = useMutation({
    mutationFn: async (lojaCampanhaId) => {
      const response = await instance.delete('loja-campanha/delete/id', { 
        data: { id: lojaCampanhaId } 
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      toast.success('Loja removida da campanha com sucesso');
    },
    onError: (error) => {
      console.error('Error removing loja from campanha:', error);
      toast.error('Falha ao remover loja da campanha');
      throw error;
    }
  });

  // Get all campanhas for a loja - New function
  const useLojaCampanhas = (lojaId) => {
    return useQuery({
      queryKey: ['loja-campanhas', lojaId],
      queryFn: async () => {
        if (!lojaId) return [];
        const response = await instance.post('loja/campanha/by-loja', { loja_id: lojaId });
        return response.data;
      },
      enabled: !!lojaId,
      onError: (error) => {
        console.error(`Error fetching campanhas for loja ${lojaId}:`, error);
        toast.error('Falha ao carregar campanhas da loja');
      }
    });
  };

  // Get available campanhas for a loja - New function
  const useAvailableCampanhasForLoja = (lojaId) => {
    return useQuery({
      queryKey: ['loja-campanhas-available', lojaId],
      queryFn: async () => {
        if (!lojaId) return [];
        const response = await instance.post('loja/campanha/available-for-loja', { loja_id: lojaId });
        return response.data;
      },
      enabled: !!lojaId,
      onError: (error) => {
        console.error(`Error fetching available campanhas for loja ${lojaId}:`, error);
        toast.error('Falha ao carregar campanhas disponíveis');
      }
    });
  };

  // Add a funcionario to a loja - New function
  const { mutateAsync: addFuncionarioToLoja, isPending: isAddingFuncionario } = useMutation({
    mutationFn: async ({ user_id, loja_id, funcao_id }) => {
      const response = await instance.post('loja-funcionario/create', { 
        user_id, 
        loja_id, 
        funcao_id 
      });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      queryClient.invalidateQueries({ queryKey: ['loja', variables.loja_id] });
      queryClient.invalidateQueries({ queryKey: ['user', variables.user_id] });
      toast.success('Funcionário adicionado à loja com sucesso');
    },
    onError: (error) => {
      console.error('Error adding funcionario to loja:', error);
      toast.error('Falha ao adicionar funcionário à loja');
      throw error;
    }
  });

  // Remove a funcionario from a loja - New function
  const { mutateAsync: removeFuncionarioFromLoja, isPending: isRemovingFuncionario } = useMutation({
    mutationFn: async (lojaFuncionarioId) => {
      const response = await instance.delete('loja-funcionario/delete/id', { 
        data: { id: lojaFuncionarioId } 
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Funcionário removido da loja com sucesso');
    },
    onError: (error) => {
      console.error('Error removing funcionario from loja:', error);
      toast.error('Falha ao remover funcionário da loja');
      throw error;
    }
  });

  // Update a funcionario's function in a loja - New function
  const { mutateAsync: updateFuncionarioFunction, isPending: isUpdatingFunction } = useMutation({
    mutationFn: async ({ id, funcao_id }) => {
      const response = await instance.put('loja-funcionario/update/id', { 
        id, 
        funcao_id 
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lojas'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Função do funcionário atualizada com sucesso');
    },
    onError: (error) => {
      console.error('Error updating funcionario function:', error);
      toast.error('Falha ao atualizar função do funcionário');
      throw error;
    }
  });

  // Get all funcionarios for a loja - New function
  const useLojafuncionarios = (lojaId) => {
    return useQuery({
      queryKey: ['loja-funcionarios', lojaId],
      queryFn: async () => {
        if (!lojaId) return [];
        const response = await instance.post('loja-funcionario/by-loja', { loja_id: lojaId });
        return response.data;
      },
      enabled: !!lojaId,
      onError: (error) => {
        console.error(`Error fetching funcionarios for loja ${lojaId}:`, error);
        toast.error('Falha ao carregar funcionários da loja');
      }
    });
  };

  // Custom hook to fetch a single loja by ID - Updated to v5 syntax
  const useLojaById = (id) => {
    return useQuery({
      queryKey: ['loja', id],
      queryFn: async () => {
        if (!id) return null;
        const response = await instance.post('loja/get-by-id/id', { id });
        return response.data;
      },
      enabled: !!id,
      onError: (error) => {
        console.error(`Error fetching loja ${id}:`, error);
        toast.error('Falha ao carregar dados da loja');
      },
      staleTime: 1000 * 60 * 5, // 5 minutes
    });
  };

  return {
    lojas,
    isLoading,
    refetchLojas,
    createLoja,
    isCreating,
    updateLoja,
    isUpdating,
    deleteLoja,
    isDeleting,
    updateLojaStatus,
    isUpdatingStatus,
    addLojaToCampanha,
    isAddingToCampanha,
    removeLojaCampanha,
    isRemovingFromCampanha,
    // New functions for loja-campanha relationships
    useLojaCampanhas,
    useAvailableCampanhasForLoja,
    // Existing functions for funcionarios
    addFuncionarioToLoja,
    isAddingFuncionario,
    removeFuncionarioFromLoja,
    isRemovingFuncionario,
    updateFuncionarioFunction,
    isUpdatingFunction,
    useLojafuncionarios,
    useLojaById,
  };
};

// Standalone functions for direct API access
export const lojaService = {
  getAllLojas: async () => {
    const response = await instance.get('loja/all');
    return response.data;
  },
  getLojaById: async (id) => {
    const response = await instance.post('loja/get-by-id/id', { id });
    return response.data;
  },
  getLojaCampanhas: async (lojaId) => {
    const response = await instance.post('loja/campanha/by-loja', { loja_id: lojaId });
    return response.data;
  },
  getAvailableCampanhasForLoja: async (lojaId) => {
    const response = await instance.post('loja/campanha/available-for-loja', { loja_id: lojaId });
    return response.data;
  },
  createLojaCampanha: async (lojaId, campanhaId) => {
    const response = await instance.post('loja-campanha/create', { 
      loja_id: lojaId, 
      campanha_id: campanhaId 
    });
    return response.data;
  },
  deleteLojaCampanha: async (lojaCampanhaId) => {
    const response = await instance.delete('loja-campanha/delete/id', { 
      data: { id: lojaCampanhaId } 
    });
    return response.data;
  }
};
