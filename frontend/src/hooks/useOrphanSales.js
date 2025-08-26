import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'react-toastify';
import axiosInstance from '../api/axiosInstance';
import { errorToastObject, successToastObject } from '../utils/toastObject';

// API Service functions
const orphanSalesService = {
    async getOrphanSalesByColaboradorAndDateRange({ colaboradorId, dataInicial, dataFinal }) {
        try {
            const response = await axiosInstance.post('/orphan-sales/by-colaborador-and-date', {
                colaboradorId,
                dataInicial,
                dataFinal
            });
            return response.data;
        } catch (error) {
            console.error('Error fetching orphan sales by colaborador and date range:', error);
            throw error;
        }
    },

    async linkOrphanSalesToMeta({ colaboradorId, metaIndividualId, salesIds, dataInicial, dataFinal }) {
        try {
            const response = await axiosInstance.post('/orphan-sales/link-to-meta', {
                colaboradorId,
                metaIndividualId,
                salesIds,
                dataInicial,
                dataFinal
            });
            return response.data;
        } catch (error) {
            console.error('Error linking orphan sales to meta:', error);
            throw error;
        }
    },

    async checkForOrphanSalesInPeriod({ colaboradorId, dataInicial, dataFinal, excludeMetaIndividualId }) {
        try {
            const response = await axiosInstance.post('/orphan-sales/check-in-period', {
                colaboradorId,
                dataInicial,
                dataFinal,
                excludeMetaIndividualId
            });
            return response.data;
        } catch (error) {
            console.error('Error checking for orphan sales in period:', error);
            throw error;
        }
    }
};

// Main hook
export const useOrphanSales = () => {
    const [isLoading, setIsLoading] = useState(false);

    // Get orphan sales by colaborador and date range
    const getOrphanSalesByColaboradorAndDateRangeMutation = useMutation({
        mutationFn: orphanSalesService.getOrphanSalesByColaboradorAndDateRange,
        onError: (error) => {
            console.error('Error in getOrphanSalesByColaboradorAndDateRange mutation:', error);
            toast.error(
                error.response?.data?.message || 'Erro ao buscar vendas órfãs',
                errorToastObject
            );
        }
    });

    // Link orphan sales to meta
    const linkOrphanSalesToMetaMutation = useMutation({
        mutationFn: orphanSalesService.linkOrphanSalesToMeta,
        onError: (error) => {
            console.error('Error in linkOrphanSalesToMeta mutation:', error);
            toast.error(
                error.response?.data?.message || 'Erro ao vincular vendas órfãs',
                errorToastObject
            );
        },
        onSuccess: (data) => {
            toast.success(
                data.message || 'Vendas órfãs vinculadas com sucesso!',
                successToastObject
            );
        }
    });

    // Check for orphan sales in period
    const checkForOrphanSalesInPeriodMutation = useMutation({
        mutationFn: orphanSalesService.checkForOrphanSalesInPeriod,
        onError: (error) => {
            console.error('Error in checkForOrphanSalesInPeriod mutation:', error);
            toast.error(
                error.response?.data?.message || 'Erro ao verificar vendas órfãs no período',
                errorToastObject
            );
        }
    });

    // Wrapper functions with loading state management
    const getOrphanSalesByColaboradorAndDateRange = async (params) => {
        setIsLoading(true);
        try {
            const result = await getOrphanSalesByColaboradorAndDateRangeMutation.mutateAsync(params);
            return result;
        } finally {
            setIsLoading(false);
        }
    };

    const linkOrphanSalesToMeta = async (params) => {
        const result = await linkOrphanSalesToMetaMutation.mutateAsync(params);
        return result;
    };

    const checkForOrphanSalesInPeriod = async (params) => {
        setIsLoading(true);
        try {
            const result = await checkForOrphanSalesInPeriodMutation.mutateAsync(params);
            return result;
        } finally {
            setIsLoading(false);
        }
    };

    return {
        // Main functions
        getOrphanSalesByColaboradorAndDateRange,
        linkOrphanSalesToMeta,
        checkForOrphanSalesInPeriod,

        // Loading states
        isLoading: isLoading || 
                   getOrphanSalesByColaboradorAndDateRangeMutation.isPending ||
                   checkForOrphanSalesInPeriodMutation.isPending,
        
        isLinking: linkOrphanSalesToMetaMutation.isPending,

        // Error states
        getOrphanSalesError: getOrphanSalesByColaboradorAndDateRangeMutation.error,
        linkOrphanSalesError: linkOrphanSalesToMetaMutation.error,
        checkOrphanSalesError: checkForOrphanSalesInPeriodMutation.error,

        // Success states
        isGetOrphanSalesSuccess: getOrphanSalesByColaboradorAndDateRangeMutation.isSuccess,
        isLinkOrphanSalesSuccess: linkOrphanSalesToMetaMutation.isSuccess,
        isCheckOrphanSalesSuccess: checkForOrphanSalesInPeriodMutation.isSuccess,

        // Reset functions
        resetGetOrphanSales: getOrphanSalesByColaboradorAndDateRangeMutation.reset,
        resetLinkOrphanSales: linkOrphanSalesToMetaMutation.reset,
        resetCheckOrphanSales: checkForOrphanSalesInPeriodMutation.reset,
    };
};

// Export service for non-hook usage
export const orphanSalesServiceExport = orphanSalesService;

export default useOrphanSales;
