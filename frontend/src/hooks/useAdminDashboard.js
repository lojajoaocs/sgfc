import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { errorToastObject } from '../utils/toastObject';
import { instance } from '../services/axios';
import { usePermissions } from './usePermissions';

/**
 * FIXED Admin Dashboard Hook with working endpoints
 * Replacement for the complex useAdminDashboard.js
 */

// Working API functions
const fetchComprehensiveDashboard = async (filters) => {
    try {
        const response = await instance.post('dashboard/admin/comprehensive', filters);
        return response.data;
    } catch (error) {
        console.error('Error fetching comprehensive dashboard:', error);
        throw error;
    }
};

const fetchDashboardSummary = async (filters) => {
    try {
        const response = await instance.post('dashboard/admin/summary', filters);
        return response.data;
    } catch (error) {
        console.error('Error fetching dashboard summary:', error);
        throw error;
    }
};

const fetchMetaAchievement = async (filters) => {
    try {
        const response = await instance.post('dashboard/admin/meta-achievement', filters);
        return response.data;
    } catch (error) {
        console.error('Error fetching meta achievement:', error);
        throw error;
    }
};

export const useAdminDashboardFixed = () => {
    const { checkPermission, isLoading: permissionsLoading } = usePermissions();
    
    // Check if user has admin permissions
    const hasAdminAccess = useMemo(() => 
        checkPermission(['ADMIN']),
        [checkPermission]
    );

    const [filters, setFilters] = useState({
        time_range: 'month',
        comparison_type: 'year',
        loja_id: null,
        year: new Date().getFullYear(),
        month: new Date().getMonth() + 1,
        start_date: null,
        end_date: null,
        include_ponto_extra: true,
        include_venda_corporativa: true
    });

    // Query to fetch comprehensive dashboard data - only if admin
    const {
        data: comprehensiveData = {},
        isLoading: isLoadingComprehensive,
        error: comprehensiveError,
        refetch: refetchComprehensive,
    } = useQuery({
        queryKey: ['adminDashboard', 'comprehensive', filters],
        queryFn: () => fetchComprehensiveDashboard(filters),
        staleTime: 5 * 60 * 1000, // 5 minutes
        enabled: hasAdminAccess && !permissionsLoading,
        retry: (failureCount, error) => {
            // Don't retry if it's a permission error (401/403)
            if (error?.response?.status === 401 || error?.response?.status === 403) {
                return false;
            }
            return failureCount < 3;
        },
        onError: (error) => {
            // Only show error toast if it's not a permission issue
            if (error?.response?.status !== 401 && error?.response?.status !== 403) {
                console.error('Failed to fetch comprehensive dashboard data:', error);
                toast.error('Falha ao carregar dados do dashboard', errorToastObject);
            }
        }
    });

    // Query to fetch dashboard summary - only if admin
    const {
        data: dashboardData = {},
        isLoading: isLoadingSummary,
        error: summaryError,
        refetch: refetchDashboardSummary,
    } = useQuery({
        queryKey: ['adminDashboard', 'summary', filters],
        queryFn: () => fetchDashboardSummary(filters),
        staleTime: 5 * 60 * 1000,
        enabled: hasAdminAccess && !permissionsLoading,
        retry: (failureCount, error) => {
            if (error?.response?.status === 401 || error?.response?.status === 403) {
                return false;
            }
            return failureCount < 3;
        },
        onError: (error) => {
            if (error?.response?.status !== 401 && error?.response?.status !== 403) {
                console.error('Failed to fetch dashboard summary:', error);
                toast.error('Falha ao carregar resumo do dashboard', errorToastObject);
            }
        }
    });

    // Custom hook for meta achievement data - only if admin
    const useMetaAchievement = (options = {}) => {
        const { data, isLoading, error } = useQuery({
            queryKey: ['adminDashboard', 'metaAchievement', filters],
            queryFn: () => fetchMetaAchievement(filters),
            staleTime: 5 * 60 * 1000,
            enabled: (options.enabled !== false) && hasAdminAccess && !permissionsLoading,
            retry: (failureCount, error) => {
                if (error?.response?.status === 401 || error?.response?.status === 403) {
                    return false;
                }
                return failureCount < 3;
            },
            onError: (error) => {
                if (error?.response?.status !== 401 && error?.response?.status !== 403) {
                    console.error('Failed to fetch meta achievement data:', error);
                    toast.error('Falha ao carregar dados de metas', errorToastObject);
                }
            }
        });

        return { data, isLoading, error };
    };

    // Custom hook for detailed store performance - WORKING VERSION
    const useDetailedStorePerformance = (storeId, customFilters = {}) => {
        const storeFilters = {
            ...filters,
            ...customFilters,
            loja_id: storeId
        };

        return useQuery({
            queryKey: ['adminDashboard', 'detailedStorePerformance', storeId, storeFilters],
            queryFn: async () => {
                try {
                    const response = await instance.post('dashboard/admin/detailed-store-performance', storeFilters);
                    console.log('Detailed store response:', response.data);
                    return response.data;
                } catch (error) {
                    console.error('Error fetching detailed store performance:', error);
                    throw error;
                }
            },
            enabled: !!storeId,
            staleTime: 5 * 60 * 1000,
            onError: (error) => {
                console.error(`Failed to fetch detailed store performance for store ${storeId}:`, error);
                toast.error('Falha ao carregar desempenho detalhado da loja', errorToastObject);
            }
        });
    };

    // Prepare chart data from comprehensive data
    const chartData = useMemo(() => {
        if (comprehensiveData?.charts) {
            return comprehensiveData.charts;
        }
        
        // Fallback chart structure
        return {
            revenueVsExpenses: {
                labels: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
                datasets: [{
                    label: 'Receita',
                    data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                    backgroundColor: 'rgba(53, 162, 235, 0.5)',
                    borderColor: 'rgb(53, 162, 235)',
                    borderWidth: 1
                }, {
                    label: 'Despesas',
                    data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                    backgroundColor: 'rgba(255, 99, 132, 0.5)',
                    borderColor: 'rgb(255, 99, 132)',
                    borderWidth: 1
                }]
            },
            expenseCategories: {
                labels: [],
                datasets: [{
                    label: 'Despesas por Categoria',
                    data: [],
                    backgroundColor: []
                }]
            },
            metaAchievement: {
                labels: [],
                datasets: [{
                    label: 'Progresso das Metas',
                    data: [],
                    backgroundColor: 'rgba(53, 162, 235, 0.5)'
                }]
            }
        };
    }, [comprehensiveData]);

    // Function to update filters
    const updateFilters = (newFilters) => {
        setFilters(prev => ({
            ...prev,
            ...newFilters
        }));
    };

    return {
        // Data
        dashboardData,
        comprehensiveData,
        chartData,
        filters,

        // Permissions
        hasAdminAccess,
        permissionsLoading,

        // Status
        isLoading: isLoadingSummary || isLoadingComprehensive,
        error: summaryError || comprehensiveError,

        // Actions
        updateFilters,
        refetchDashboardSummary,
        refetchComprehensive,

        // Custom hooks
        useMetaAchievement,
        useDetailedStorePerformance,
        
        // Placeholder hooks for compatibility
        usePontoExtraPerformance: () => ({ data: null, isLoading: false, error: null }),
        useVendaCorporativaPerformance: () => ({ data: null, isLoading: false, error: null }),
        useStorePerformance: () => ({ data: null, isLoading: false, error: null }),
        useExpenseAnalysis: () => ({ data: null, isLoading: false, error: null }),
        useRevenueAnalysis: () => ({ data: null, isLoading: false, error: null }),
        useUserPerformance: () => ({ data: null, isLoading: false, error: null })
    };
};

// Export as both names for compatibility
export const useAdminDashboard = useAdminDashboardFixed;
