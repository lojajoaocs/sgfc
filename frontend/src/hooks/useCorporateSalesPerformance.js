import { useState, useEffect, useCallback } from 'react';
import { instance } from '../services/axios';

export const useCorporateSalesPerformance = (filters = {}) => {
    const [corporateSalesData, setCorporateSalesData] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchCorporateSalesPerformance = useCallback(async () => {
        try {
            setIsLoading(true);
            setError(null);

            console.log('Fetching corporate sales performance with filters:', filters);

            const response = await instance.post(
                'dashboard/admin/venda-corporativa-performance',
                filters
            );

            console.log('Corporate sales performance response:', response.data);

            if (response.data.success) {
                setCorporateSalesData(response.data.data || []);
            } else {
                setError(response.data.error || 'Erro ao buscar dados das VCGs');
                setCorporateSalesData([]);
            }
        } catch (err) {
            console.error('Error fetching corporate sales performance:', err);
            setError(err.response?.data?.error || err.message || 'Erro ao buscar dados das VCGs');
            setCorporateSalesData([]);
        } finally {
            setIsLoading(false);
        }
    }, [filters]);

    useEffect(() => {
        fetchCorporateSalesPerformance();
    }, [fetchCorporateSalesPerformance]);

    return {
        corporateSalesData,
        isLoading,
        error,
        refetch: fetchCorporateSalesPerformance
    };
};

export const useCorporateSaleDetails = (corporateSaleId, filters = {}) => {
    const [detailedData, setDetailedData] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchCorporateSaleDetails = useCallback(async () => {
        if (!corporateSaleId) {
            return;
        }

        try {
            setIsLoading(true);
            setError(null);

            console.log('Fetching corporate sale details for:', corporateSaleId, 'with filters:', filters);

            const response = await instance.post(
                `dashboard/admin/corporate-sale-details/${corporateSaleId}`,
                filters
            );

            console.log('Corporate sale details response:', response.data);

            if (response.data.success) {
                setDetailedData(response.data.data);
            } else {
                setError(response.data.error || 'Erro ao buscar detalhes da VCG');
                setDetailedData(null);
            }
        } catch (err) {
            console.error('Error fetching corporate sale details:', err);
            setError(err.response?.data?.error || err.message || 'Erro ao buscar detalhes da VCG');
            setDetailedData(null);
        } finally {
            setIsLoading(false);
        }
    }, [corporateSaleId, filters]);

    useEffect(() => {
        if (corporateSaleId) {
            fetchCorporateSaleDetails();
        }
    }, [fetchCorporateSaleDetails]);

    return {
        data: detailedData,
        isLoading,
        error,
        refetch: fetchCorporateSaleDetails
    };
};
