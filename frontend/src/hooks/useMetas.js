import { useState, useCallback, useEffect, useMemo } from 'react';
import { toast } from 'react-toastify';
import { errorToastObject } from '../utils/toastObject';
import { instance } from '../services/axios';

export const useMetas = () => {
  const [metas, setMetas] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchField, setSearchField] = useState('nome');
  const [searchQuery, setSearchQuery] = useState('');
  const [showActive, setShowActive] = useState(false);
  const [selectedLoja, setSelectedLoja] = useState('');

  const fetchMetas = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await instance.get('meta/all');
      setMetas(response.data);
      console.log('Metas:', response.data);
    } catch (error) {
      console.error('Failed to fetch metas:', error);
      toast.error('Falha ao carregar metas', errorToastObject);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMetas();
  }, [fetchMetas]);

  // Use useMemo instead of useEffect for filtering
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

  const updateMetaStatus = useCallback(async (id, ativo, hasPermission) => {
    if (!hasPermission) {
      toast.warning('Você não tem permissão para alterar o status');
      return false;
    }
    
    try {
      await instance.post('meta/get-by-id/id', {
        id,
        ativo: !ativo
      });
      fetchMetas();
      toast.success('Status atualizado com sucesso');
      return true;
    } catch (error) {
      console.error('Failed to update status:', error);
      toast.error('Falha ao atualizar status');
      return false;
    }
  }, [fetchMetas]);

  const deleteMeta = useCallback(async (id, hasPermission) => {
    if (!hasPermission) {
      toast.warning('Você não tem permissão para excluir metas');
      return false;
    }
    
    try {
      await instance.delete('meta/delete/id', { data: { id } });
      toast.success('Meta excluída com sucesso');
      fetchMetas();
      return true;
    } catch (error) {
      console.error('Failed to delete meta:', error);
      toast.error('Falha ao excluir meta');
      return false;
    }
  }, [fetchMetas]);

  return {
    metas,
    filteredMetas,
    isLoading,
    searchField,
    searchQuery,
    showActive,
    selectedLoja,
    fetchMetas,
    updateMetaStatus,
    deleteMeta,
    setSearchField,
    setSearchQuery,
    setShowActive,
    setSelectedLoja
  };
};
