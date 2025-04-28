import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { errorToastObject } from '../utils/toastObject';
import { instance } from '../services/axios';

// API functions
const fetchMetas = async () => {
  try {
    const response = await instance.get('meta/all');
    console.log('Response data Metas:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error fetching metas:', error);
    throw error;
  }
};

const fetchActiveMetasOnly = async () => {
  try {
    const response = await instance.get('meta/all/active');
    return response.data;
  } catch (error) {
    console.error('Error fetching active metas:', error);
    throw error;
  }
};

const fetchMetaById = async (id) => {
  try {
    const response = await instance.post('meta/get-by-id/id', { id });
    return response.data;
  } catch (error) {
    console.error(`Error fetching meta with id ${id}:`, error);
    throw error;
  }
};

const fetchAvailableUsers = async ({ metaId, userId }) => {
  try {
    const response = await instance.post('meta/all-user-available/id', {
      meta_id: metaId,
      user_id: userId
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching available users:', error);
    throw error;
  }
};

const createMeta = async (data) => {
  try {
    const response = await instance.post('meta/create', data);
    return response.data;
  } catch (error) {
    console.error('Error creating meta:', error);
    throw error;
  }
};

const updateMeta = async (data) => {
  try {
    const response = await instance.put('meta/update/id', data);
    return response.data;
  } catch (error) {
    console.error('Error updating meta:', error);
    throw error;
  }
};

const updateMetaStatus = async ({ id, ativo }) => {
  try {
    const response = await instance.put('meta/update/id', { id, ativo });
    return response.data;
  } catch (error) {
    console.error('Error updating meta status:', error);
    throw error;
  }
};

const deleteMeta = async (id) => {
  try {
    const response = await instance.delete('meta/delete/id', { data: { id } });
    return response.data;
  } catch (error) {
    console.error('Error deleting meta:', error);
    throw error;
  }
};

const updateMetaIndividualWithParent = async (data) => {
  try {
    const response = await instance.put('meta-individual/update-with-parent/id', data);
    return response.data;
  } catch (error) {
    console.error('Error updating meta individual with parent:', error);
    throw error;
  }
};

export const useMetas = () => {
  const queryClient = useQueryClient();
  const [searchField, setSearchField] = useState('nome');
  const [searchQuery, setSearchQuery] = useState('');
  const [showActive, setShowActive] = useState(false);
  const [selectedLoja, setSelectedLoja] = useState('');

  // Query to fetch all metas
  const {
    data: metas = [],
    isLoading,
    error,
    refetch: refetchMetas,
  } = useQuery({
    queryKey: ['metas'],
    queryFn: fetchMetas,
    staleTime: 5 * 60 * 1000, // 5 minutes
    onError: (error) => {
      console.error('Failed to fetch metas:', error);
      toast.error('Falha ao carregar metas', errorToastObject);
    }
  });

  // Query to fetch only active metas
  const useActiveMetas = () => {
    return useQuery({
      queryKey: ['metas', 'active'],
      queryFn: fetchActiveMetasOnly,
      staleTime: 5 * 60 * 1000,
      onError: (error) => {
        console.error('Failed to fetch active metas:', error);
        toast.error('Falha ao carregar metas ativas', errorToastObject);
      }
    });
  };

  // Custom hook for fetching a single meta
  const useMetaById = (id) => {
    return useQuery({
      queryKey: ['meta', id],
      queryFn: () => fetchMetaById(id),
      enabled: !!id, // Only run if ID is provided
      staleTime: 5 * 60 * 1000,
      onError: (error) => {
        console.error(`Failed to fetch meta with id ${id}:`, error);
        toast.error('Falha ao carregar detalhes da meta', errorToastObject);
      }
    });
  };

  // Custom hook for fetching available users for a meta
  const useAvailableUsers = (metaId, userId = null) => {
    return useQuery({
      queryKey: ['meta', 'availableUsers', metaId, userId],
      queryFn: () => fetchAvailableUsers({ metaId, userId }),
      enabled: !!metaId, // Only run if meta ID is provided
      staleTime: 5 * 60 * 1000,
      onError: (error) => {
        console.error('Failed to fetch available users:', error);
        toast.error('Falha ao carregar usuários disponíveis', errorToastObject);
      }
    });
  };

  // Mutation to create a new meta
  const createMutation = useMutation({
    mutationFn: createMeta,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['metas'] });
      toast.success('Meta criada com sucesso!');
    },
    onError: (error) => {
      console.error('Error creating meta:', error);
      toast.error(error.response?.data?.error || 'Erro ao criar meta', errorToastObject);
    }
  });

  // Mutation to update an existing meta
  const updateMutation = useMutation({
    mutationFn: updateMeta,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['metas'] });
      queryClient.invalidateQueries({ queryKey: ['meta', data.id] });
      toast.success('Meta atualizada com sucesso!');
    },
    onError: (error) => {
      console.error('Error updating meta:', error);
      toast.error(error.response?.data?.error || 'Erro ao atualizar meta', errorToastObject);
    }
  });

  const updateMetaIndividualWithParentMutation = useMutation({
    mutationFn: updateMetaIndividualWithParent,
    onSuccess: () => {  // Remove the unused 'data' parameter
      queryClient.invalidateQueries({ queryKey: ['metas'] });
      queryClient.invalidateQueries({ queryKey: ['metasIndividuais'] });
      toast.success('Meta atualizada com sucesso!');
    },
    onError: (error) => {
      console.error('Error updating meta individual with parent:', error);
      toast.error(error.response?.data?.error || 'Erro ao atualizar meta individual', errorToastObject);
    }
  });

  // Mutation to update meta status
  const statusMutation = useMutation({
    mutationFn: updateMetaStatus,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['metas'] });
      queryClient.invalidateQueries({ queryKey: ['meta', data.id] });
      toast.success(`Meta ${data.ativo ? 'ativada' : 'desativada'} com sucesso!`);
    },
    onError: (error) => {
      console.error('Error updating meta status:', error);
      toast.error(error.response?.data?.error || 'Erro ao atualizar status da meta', errorToastObject);
    }
  });

  // Mutation to delete a meta
  const deleteMutation = useMutation({
    mutationFn: deleteMeta,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['metas'] });
      toast.success('Meta excluída com sucesso!');
    },
    onError: (error) => {
      console.error('Error deleting meta:', error);
      toast.error(error.response?.data?.error || 'Erro ao excluir meta', errorToastObject);
    }
  });

  // Use useMemo for filtering
  const filteredMetas = useMemo(() => {
    let filtered = metas;

    if (searchQuery) {
      filtered = metas.filter(meta => {
        if (searchField === 'valor') {
          return String(meta.valor).includes(searchQuery);
        } else if (searchField === 'loja') {
          return meta.loja?.nome?.toLowerCase().includes(searchQuery.toLowerCase());
        } else {
          return String(meta[searchField] || '').toLowerCase().includes(searchQuery.toLowerCase());
        }
      });
    }

    if (showActive) {
      filtered = filtered.filter(meta => meta.ativo);
    }

    if (selectedLoja) {
      filtered = filtered.filter(meta => meta.loja_id === selectedLoja);
    }

    return filtered;
  }, [metas, searchQuery, searchField, showActive, selectedLoja]);

  // Function to get a meta by ID from the cached metas
  const getMetaById = (id) => {
    return metas.find(meta => meta.id === id) || null;
  };

  return {
    // Data
    metas,
    filteredMetas,

    // Filters
    searchField,
    searchQuery,
    showActive,
    selectedLoja,
    setSearchField,
    setSearchQuery,
    setShowActive,
    setSelectedLoja,

    // Status
    isLoading,
    error,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isUpdatingStatus: statusMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isUpdatingWithParent: updateMetaIndividualWithParentMutation.isPending,

    // Actions
    refetchMetas,
    getMetaById,
    useMetaById,
    useActiveMetas,
    useAvailableUsers,
    createMeta: createMutation.mutateAsync,
    updateMeta: updateMutation.mutateAsync,
    updateMetaStatus: statusMutation.mutateAsync,
    deleteMeta: deleteMutation.mutateAsync,
    updateMetaIndividualWithParent: updateMetaIndividualWithParentMutation.mutateAsync
  };
};

// Export standalone service for components that don't use hooks
export const metaService = {
  getAllMetas: fetchMetas,
  getActiveMetas: fetchActiveMetasOnly,
  getMetaById: fetchMetaById,
  getAvailableUsers: fetchAvailableUsers,
  createMeta,
  updateMeta,
  updateMetaStatus,
  deleteMeta,
  updateMetaIndividualWithParent
};

