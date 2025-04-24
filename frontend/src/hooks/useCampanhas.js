import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { errorToastObject } from '../utils/toastObject';
import { instance } from '../services/axios';

// API functions with corrected endpoints
const fetchCampanhas = async () => {
  try {
    const response = await instance.get('campanha/all');
    console.log('Fetched campanhas:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error fetching campanhas:', error);
    throw error;
  }
};

const fetchCampanhaById = async (id) => {
  try {
    const response = await instance.post('campanha/get-by-id/id', { id });
    return response.data;
  } catch (error) {
    console.error(`Error fetching campanha with id ${id}:`, error);
    throw error;
  }
};

const createCampanha = async (data) => {
  try {
    const response = await instance.post('campanha/create', data);
    return response.data;
  } catch (error) {
    console.error('Error creating campanha:', error);
    throw error;
  }
};

const updateCampanha = async (data) => {
  try {
    const response = await instance.put('campanha/update/id', data);
    return response.data;
  } catch (error) {
    console.error('Error updating campanha:', error);
    throw error;
  }
};

const updateCampanhaStatus = async ({ id, ativo }) => {
  try {
    const response = await instance.put('campanha/update/id', { id, ativo });
    return response.data;
  } catch (error) {
    console.error('Error updating campanha status:', error);
    throw error;
  }
};

const deleteCampanha = async (id) => {
  try {
    const response = await instance.delete('campanha/delete/id', { data: { id } });
    return response.data;
  } catch (error) {
    console.error('Error deleting campanha:', error);
    throw error;
  }
};

// Rest of the hook remains the same


export const useCampanhas = () => {
  const queryClient = useQueryClient();
  const [searchField, setSearchField] = useState('nome');
  const [searchQuery, setSearchQuery] = useState('');
  const [showActive, setShowActive] = useState(false);

  // Query to fetch all campanhas
  const {
    data: campanhas = [],
    isLoading,
    error,
    refetch: refetchCampanhas,
  } = useQuery({
    queryKey: ['campanhas'],
    queryFn: fetchCampanhas,
    staleTime: 5 * 60 * 1000, // 5 minutes
    onError: (error) => {
      console.error('Failed to fetch campanhas:', error);
      toast.error('Falha ao carregar campanhas', errorToastObject);
    }
  });

  // Custom hook for fetching a single campanha
  const useCampanhaById = (id) => {
    return useQuery({
      queryKey: ['campanha', id],
      queryFn: () => fetchCampanhaById(id),
      enabled: !!id, // Only run if ID is provided
      staleTime: 5 * 60 * 1000,
      onError: (error) => {
        console.error(`Failed to fetch campanha with id ${id}:`, error);
        toast.error('Falha ao carregar detalhes da campanha', errorToastObject);
      }
    });
  };

  // Mutation to create a new campanha
  const createMutation = useMutation({
    mutationFn: createCampanha,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campanhas'] });
      toast.success('Campanha criada com sucesso!');
    },
    onError: (error) => {
      console.error('Error creating campanha:', error);
      toast.error(error.response?.data?.error || 'Erro ao criar campanha', errorToastObject);
    }
  });

  // Mutation to update an existing campanha
  const updateMutation = useMutation({
    mutationFn: updateCampanha,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['campanhas'] });
      queryClient.invalidateQueries({ queryKey: ['campanha', data.id] });
      toast.success('Campanha atualizada com sucesso!');
    },
    onError: (error) => {
      console.error('Error updating campanha:', error);
      toast.error(error.response?.data?.error || 'Erro ao atualizar campanha', errorToastObject);
    }
  });

  // Mutation to update campanha status
  const statusMutation = useMutation({
    mutationFn: updateCampanhaStatus,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['campanhas'] });
      queryClient.invalidateQueries({ queryKey: ['campanha', data.id] });
      toast.success(`Campanha ${data.ativo ? 'ativada' : 'desativada'} com sucesso!`);
    },
    onError: (error) => {
      console.error('Error updating campanha status:', error);
      toast.error(error.response?.data?.error || 'Erro ao atualizar status da campanha', errorToastObject);
    }
  });

  // Mutation to delete a campanha
  const deleteMutation = useMutation({
    mutationFn: deleteCampanha,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campanhas'] });
      toast.success('Campanha excluída com sucesso!');
    },
    onError: (error) => {
      console.error('Error deleting campanha:', error);
      toast.error(error.response?.data?.error || 'Erro ao excluir campanha', errorToastObject);
    }
  });

  // Use useMemo for filtering
  const filteredCampanhas = useMemo(() => {
    let filtered = campanhas;
    
    if (searchQuery) {
      filtered = campanhas.filter(campanha => {
        return String(campanha[searchField] || '').toLowerCase().includes(searchQuery.toLowerCase());
      });
    }
    
    if (showActive) {
      filtered = filtered.filter(campanha => campanha.ativo);
    }
    
    return filtered;
  }, [campanhas, searchQuery, searchField, showActive]);

  // Function to get a campanha by ID from the cached campanhas
  const getCampanhaById = (id) => {
    return campanhas.find(campanha => campanha.id === id) || null;
  };

  return {
    // Data
    campanhas,
    filteredCampanhas,
    
    // Filters
    searchField,
    searchQuery,
    showActive,
    setSearchField,
    setSearchQuery,
    setShowActive,
    
    // Status
    isLoading,
    error,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isUpdatingStatus: statusMutation.isPending,
    isDeleting: deleteMutation.isPending,
    
    // Actions
    refetchCampanhas,
    getCampanhaById,
    useCampanhaById,
    createCampanha: createMutation.mutateAsync,
    updateCampanha: updateMutation.mutateAsync,
    updateCampanhaStatus: statusMutation.mutateAsync,
    deleteCampanha: deleteMutation.mutateAsync
  };
};

// Export standalone service for components that don't use hooks
export const campanhaService = {
  getAllCampanhas: fetchCampanhas,
  getCampanhaById: fetchCampanhaById,
  createCampanha,
  updateCampanha,
  updateCampanhaStatus,
  deleteCampanha
};
