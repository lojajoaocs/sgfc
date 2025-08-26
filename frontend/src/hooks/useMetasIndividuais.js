import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { errorToastObject } from '../utils/toastObject';
import { instance } from '../services/axios';

// API functions
const fetchMetasIndividuais = async () => {
  try {
    const response = await instance.get('meta-individual/all');
    return response.data;
  } catch (error) {
    console.error('Error fetching metas individuais:', error);
    throw error;
  }
};

const fetchMetaIndividualById = async (id) => {
  try {
    const response = await instance.post('meta-individual/get-by-id/id', { id });
    return response.data;
  } catch (error) {
    console.error(`Error fetching meta individual with id ${id}:`, error);
    throw error;
  }
};

const fetchMetasIndividuaisByUser = async (userId) => {
  try {
    const response = await instance.post('meta-individual/all-individual-metas/id', { id: userId });
    return response.data;
  } catch (error) {
    console.error(`Error fetching metas individuais for user ${userId}:`, error);
    throw error;
  }
};

const createMetaIndividual = async (data) => {
  try {
    const response = await instance.post('meta-individual/create', data);
    return response.data;
  } catch (error) {
    console.error('Error creating meta individual:', error);
    throw error;
  }
};

const updateMetaIndividual = async (data) => {
  try {
    const response = await instance.put('meta-individual/update/id', data);
    return response.data;
  } catch (error) {
    console.error('Error updating meta individual:', error);
    throw error;
  }
};

const deleteMetaIndividual = async (id) => {
  try {
    const response = await instance.delete('meta-individual/delete/id', { data: { id } });
    return response.data;
  } catch (error) {
    console.error('Error deleting meta individual:', error);
    throw error;
  }
};

export const useMetasIndividuais = () => {
  const queryClient = useQueryClient();
  const [searchField, setSearchField] = useState('colaborador');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMeta, setSelectedMeta] = useState('');
  const [selectedColaborador, setSelectedColaborador] = useState('');

  // Query to fetch all metas individuais
  const {
    data: metasIndividuais = [],
    isLoading,
    error,
    refetch: refetchMetasIndividuais,
  } = useQuery({
    queryKey: ['metasIndividuais'],
    queryFn: fetchMetasIndividuais,
    staleTime: 5 * 60 * 1000, // 5 minutes
    onError: (error) => {
      console.error('Failed to fetch metas individuais:', error);
      toast.error('Falha ao carregar metas individuais', errorToastObject);
    }
  });

  // Custom hook for fetching a single meta individual
  const useMetaIndividualById = (id) => {
    return useQuery({
      queryKey: ['metaIndividual', id],
      queryFn: () => fetchMetaIndividualById(id),
      enabled: !!id, // Only run if ID is provided
      staleTime: 0,
      cacheTime: 5 * 60 * 1000,
      onError: (error) => {
        console.error(`Failed to fetch meta individual with id ${id}:`, error);
        toast.error('Falha ao carregar detalhes da meta individual', errorToastObject);
      }
    });
  };

  // Custom hook for fetching metas individuais by user
  const useMetasIndividuaisByUser = (userId) => {
    return useQuery({
      queryKey: ['metasIndividuais', 'user', userId],
      queryFn: () => fetchMetasIndividuaisByUser(userId),
      enabled: !!userId, // Only run if user ID is provided
      staleTime: 5 * 60 * 1000,
      onError: (error) => {
        console.error(`Failed to fetch metas individuais for user ${userId}:`, error);
        toast.error('Falha ao carregar metas individuais do usuário', errorToastObject);
      }
    });
  };

  // Mutation to create a new meta individual
  const createMutation = useMutation({
    mutationFn: createMetaIndividual,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['metasIndividuais'] });
      toast.success('Meta individual criada com sucesso!');
    },
    onError: (error) => {
      console.error('Error creating meta individual:', error);
      const errorMessage = error.response?.data?.error || 'Erro ao criar meta individual';
      
      // Show warning toast for validation errors
      if (errorMessage.includes('valor realizado') && errorMessage.includes('receita')) {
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

  // Mutation to update an existing meta individual
  const updateMutation = useMutation({
    mutationFn: updateMetaIndividual,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['metasIndividuais'] });
      queryClient.invalidateQueries({ queryKey: ['metaIndividual', data.id] });
      toast.success('Meta individual atualizada com sucesso!');
    },
    onError: (error) => {
      console.error('Error updating meta individual:', error);
      const errorMessage = error.response?.data?.error || 'Erro ao atualizar meta individual';
      
      // Show warning toast for validation errors
      if (errorMessage.includes('valor realizado') && errorMessage.includes('receita')) {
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

  // Mutation to delete a meta individual
  const deleteMutation = useMutation({
    mutationFn: deleteMetaIndividual,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['metasIndividuais'] });
      toast.success('Meta individual excluída com sucesso!');
    },
    onError: (error) => {
      console.error('Error deleting meta individual:', error);
      toast.error(error.response?.data?.error || 'Erro ao excluir meta individual', errorToastObject);
    }
  });

  // Use useMemo for filtering
  const filteredMetasIndividuais = useMemo(() => {
    let filtered = metasIndividuais;
    
    if (searchQuery) {
      filtered = metasIndividuais.filter(metaIndividual => {
        if (searchField === 'colaborador') {
          const colaboradorName = metaIndividual.colaborador?.username || metaIndividual.colaborador?.email || '';
          return colaboradorName.toLowerCase().includes(searchQuery.toLowerCase());
        }
        if (searchField === 'meta') {
          const metaName = metaIndividual.meta?.nome || '';
          return metaName.toLowerCase().includes(searchQuery.toLowerCase());
        }
        if (searchField === 'valor_meta') {
          const valorMeta = String(metaIndividual.valor_meta || '');
          return valorMeta.includes(searchQuery);
        }
        if (searchField === 'valor_realizado') {
          const valorRealizado = String(metaIndividual.valor_realizado || '');
          return valorRealizado.includes(searchQuery);
        }
        return false;
      });
    }
    
    if (selectedMeta) {
      filtered = filtered.filter(metaIndividual => metaIndividual.meta_id === selectedMeta);
    }
    
    if (selectedColaborador) {
      filtered = filtered.filter(metaIndividual => metaIndividual.colaborador_id === selectedColaborador);
    }
    
    return filtered;
  }, [metasIndividuais, searchQuery, searchField, selectedMeta, selectedColaborador]);

  // Function to get a meta individual by ID from the cached metas
  const getMetaIndividualById = (id) => {
    return metasIndividuais.find(metaIndividual => metaIndividual.id === id) || null;
  };

  return {
    // Data
    metasIndividuais,
    filteredMetasIndividuais,
    
    // Filters
    searchField,
    searchQuery,
    selectedMeta,
    selectedColaborador,
    setSearchField,
    setSearchQuery,
    setSelectedMeta,
    setSelectedColaborador,
    
    // Status
    isLoading,
    error,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    
    // Actions
    refetchMetasIndividuais,
    getMetaIndividualById,
    useMetaIndividualById,
    useMetasIndividuaisByUser,
    createMetaIndividual: createMutation.mutateAsync,
    updateMetaIndividual: updateMutation.mutateAsync,
    deleteMetaIndividual: deleteMutation.mutateAsync
  };
};

// Export standalone service for components that don't use hooks
export const metaIndividualService = {
  getAllMetasIndividuais: fetchMetasIndividuais,
  getMetaIndividualById: fetchMetaIndividualById,
  getMetasIndividuaisByUser: fetchMetasIndividuaisByUser,
  createMetaIndividual,
  updateMetaIndividual,
  deleteMetaIndividual
};

