import { useState, useEffect, useCallback } from 'react';
import { instance } from '../services/axios';
import { toast } from 'react-toastify';
import { errorToastObject } from '../utils/toastObject';

export const useMetasIndividuais = () => {
    const [metasIndividuais, setMetasIndividuais] = useState([]);
    const [filteredMetasIndividuais, setFilteredMetasIndividuais] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchField, setSearchField] = useState('colaborador');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedMeta, setSelectedMeta] = useState('');
    const [selectedColaborador, setSelectedColaborador] = useState('');

    const fetchMetasIndividuais = useCallback(async () => {
        setIsLoading(true);
        try {
            const response = await instance.get('meta-individual/all');
            setMetasIndividuais(response.data);
            setFilteredMetasIndividuais(response.data);
        } catch (error) {
            console.error('Failed to fetch metas individuais:', error);
            toast.error('Falha ao carregar metas individuais', errorToastObject);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchMetasIndividuais();
    }, [fetchMetasIndividuais]);

    useEffect(() => {
        filterMetasIndividuais();
    }, [searchQuery, searchField, selectedMeta, selectedColaborador, metasIndividuais]);

    const filterMetasIndividuais = () => {
        let filtered = [...metasIndividuais];

        // Filter by search query
        if (searchQuery) {
            filtered = filtered.filter(metaIndividual => {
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

        // Filter by selected meta
        if (selectedMeta) {
            filtered = filtered.filter(metaIndividual => metaIndividual.meta_id === selectedMeta);
        }

        // Filter by selected colaborador
        if (selectedColaborador) {
            filtered = filtered.filter(metaIndividual => metaIndividual.colaborador_id === selectedColaborador);
        }

        setFilteredMetasIndividuais(filtered);
    };

    const deleteMetaIndividual = async (id, hasPermission) => {
        if (!hasPermission) {
            toast.warning('Você não tem permissão para excluir metas individuais');
            return false;
        }

        try {
            await instance.delete('meta-individual/delete/id', { data: { id } });
            toast.success('Meta individual excluída com sucesso');
            fetchMetasIndividuais();
            return true;
        } catch (error) {
            console.error('Failed to delete meta individual:', error);
            toast.error('Falha ao excluir meta individual', errorToastObject);
            return false;
        }
    };

    return {
        metasIndividuais,
        filteredMetasIndividuais,
        isLoading,
        searchField,
        searchQuery,
        selectedMeta,
        selectedColaborador,
        fetchMetasIndividuais,
        deleteMetaIndividual,
        setSearchField,
        setSearchQuery,
        setSelectedMeta,
        setSelectedColaborador
    };
};
