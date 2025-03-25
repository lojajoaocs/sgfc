import { useState, useEffect, useCallback } from 'react';
import { instance } from '../services/axios';
import { toast } from 'react-toastify';
import { errorToastObject } from '../utils/toastObject';

export const useColaboradores = () => {
    const [colaboradores, setColaboradores] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchColaboradores = useCallback(async () => {
        setIsLoading(true);
        try {
            const response = await instance.get('user/all');
            setColaboradores(response.data);
        } catch (error) {
            console.error('Failed to fetch colaboradores:', error);
            toast.error('Falha ao carregar colaboradores', errorToastObject);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchColaboradores();
    }, [fetchColaboradores]);

    // Function to get colaboradores not already assigned to a specific meta
    const getAvailableColaboradoresForMeta = useCallback(async (metaId) => {
        if (!metaId) return colaboradores;
        
        try {
            // This endpoint should return colaboradores not already assigned to this meta
            const response = await instance.post('meta-individual/available-user', { meta_id: metaId });
            return response.data;
        } catch (error) {
            console.error('Failed to fetch available colaboradores:', error);
            toast.error('Falha ao carregar colaboradores disponíveis', errorToastObject);
            return colaboradores;
        }
    }, [colaboradores]);

    return {
        colaboradores,
        isLoading,
        fetchColaboradores,
        getAvailableColaboradoresForMeta
    };
};
