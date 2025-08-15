import { useState, useEffect, useCallback } from 'react';
import { instance } from '../services/axios';

export const useExtraPointsPerformance = (filters = {}) => {
    const [extraPointsData, setExtraPointsData] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchExtraPointsPerformance = useCallback(async () => {
        try {
            setIsLoading(true);
            setError(null);

            console.log('Fetching extra points performance with filters:', filters);

            const response = await instance.post(
                'dashboard/admin/ponto-extra-performance',
                filters
            );

            console.log('Extra points performance response:', response.data);

            if (response.data.success) {
                setExtraPointsData(response.data.data || []);
            } else {
                setError(response.data.error || 'Erro ao buscar dados dos pontos extras');
                setExtraPointsData([]);
            }
        } catch (err) {
            console.error('Error fetching extra points performance:', err);
            setError(err.response?.data?.error || err.message || 'Erro ao buscar dados dos pontos extras');
            setExtraPointsData([]);
        } finally {
            setIsLoading(false);
        }
    }, [filters]);

    useEffect(() => {
        fetchExtraPointsPerformance();
    }, [fetchExtraPointsPerformance]);

    return {
        extraPointsData,
        isLoading,
        error,
        refetch: fetchExtraPointsPerformance
    };
};

export const useExtraPointDetails = (extraPointId, filters = {}) => {
    const [detailedData, setDetailedData] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchExtraPointDetails = useCallback(async () => {
        if (!extraPointId) {
            return;
        }

        try {
            setIsLoading(true);
            setError(null);

            console.log('Fetching extra point details for:', extraPointId, 'with filters:', filters);

            const response = await instance.post(
                `dashboard/admin/extra-point-details/${extraPointId}`,
                filters
            );

            console.log('Extra point details response:', response.data);

            if (response.data.success) {
                setDetailedData(response.data.data);
            } else {
                setError(response.data.error || 'Erro ao buscar detalhes do ponto extra');
                setDetailedData(null);
            }
        } catch (err) {
            console.error('Error fetching extra point details:', err);
            setError(err.response?.data?.error || err.message || 'Erro ao buscar detalhes do ponto extra');
            setDetailedData(null);
        } finally {
            setIsLoading(false);
        }
    }, [extraPointId, filters]);

    useEffect(() => {
        if (extraPointId) {
            fetchExtraPointDetails();
        }
    }, [fetchExtraPointDetails]);

    return {
        data: detailedData,
        isLoading,
        error,
        refetch: fetchExtraPointDetails
    };
};
