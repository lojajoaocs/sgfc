import { useState, useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { errorToastObject } from '../utils/toastObject';
import { instance } from '../services/axios';
//import { parseCurrencyValue } from '../utils/formattDateCurrency';

// API functions
const fetchDashboardSummary = async (params) => {
    try {
        const response = await instance.post('dashboard/admin/summary', params);
        return response.data;
    } catch (error) {
        console.error('Error fetching dashboard summary:', error);
        throw error;
    }
};

const fetchStorePerformance = async (params) => {
    try {
        const response = await instance.post('dashboard/admin/store-performance', params);
        return response.data;
    } catch (error) {
        console.error('Error fetching store performance:', error);
        throw error;
    }
};

const fetchExpenseAnalysis = async (params) => {
    try {
        const response = await instance.post('dashboard/admin/expense-analysis', params);
        return response.data;
    } catch (error) {
        console.error('Error fetching expense analysis:', error);
        throw error;
    }
};

const fetchRevenueAnalysis = async (params) => {
    try {
        const response = await instance.post('dashboard/admin/revenue-analysis', params);
        return response.data;
    } catch (error) {
        console.error('Error fetching revenue analysis:', error);
        throw error;
    }
};

const fetchUserPerformance = async (params) => {
    try {
        const response = await instance.post('dashboard/admin/user-performance', params);
        return response.data;
    } catch (error) {
        console.error('Error fetching user performance:', error);
        throw error;
    }
};

// New API functions based on the controller
const fetchDetailedStorePerformance = async (params) => {
    try {
        const response = await instance.post('dashboard/admin/detailed-store-performance', params);
        return response.data;
    } catch (error) {
        console.error('Error fetching detailed store performance:', error);
        throw error;
    }
};

const fetchPontoExtraPerformance = async (params) => {
    try {
        const response = await instance.post('dashboard/admin/ponto-extra-performance', params);
        return response.data;
    } catch (error) {
        console.error('Error fetching ponto extra performance:', error);
        throw error;
    }
};

const fetchVendaCorporativaPerformance = async (params) => {
    try {
        const response = await instance.post('dashboard/admin/venda-corporativa-performance', params);
        return response.data;
    } catch (error) {
        console.error('Error fetching venda corporativa performance:', error);
        throw error;
    }
};

const fetchMetaAchievement = async (params) => {
    try {
        const response = await instance.post('dashboard/admin/meta-achievement', params);
        console.log('Response data fetchMetaAchievement:', response.data);
        return response.data;
    } catch (error) {
        console.error('Error fetching meta achievement data:', error);
        throw error;
    }
};

const fetchComprehensiveDashboard = async (params) => {
    try {
        const response = await instance.post('dashboard/admin/comprehensive', params);
        console.log('Response data fetchComprehensiveDashboard:', response.data);
        return response.data;
    } catch (error) {
        console.error('Error fetching comprehensive dashboard data:', error);
        throw error;
    }
};

export const useAdminDashboard = () => {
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

    // Query to fetch comprehensive dashboard data
    const {
        data: comprehensiveData = {},
        isLoading: isLoadingComprehensive,
        error: comprehensiveError,
        refetch: refetchComprehensive,
    } = useQuery({
        queryKey: ['adminDashboard', 'comprehensive', filters],
        queryFn: () => fetchComprehensiveDashboard(filters),
        staleTime: 5 * 60 * 1000, // 5 minutes
        onError: (error) => {
            console.error('Failed to fetch comprehensive dashboard data:', error);
            toast.error('Falha ao carregar dados do dashboard', errorToastObject);
        }
    });

    // Query to fetch dashboard summary
    const {
        data: dashboardData = {},
        isLoading: isLoadingSummary,
        error: summaryError,
        refetch: refetchDashboardSummary,
    } = useQuery({
        queryKey: ['adminDashboard', 'summary', filters],
        queryFn: () => fetchDashboardSummary(filters),
        staleTime: 5 * 60 * 1000, // 5 minutes
        onError: (error) => {
            console.error('Failed to fetch dashboard summary:', error);
            toast.error('Falha ao carregar resumo do dashboard', errorToastObject);
        }
    });

    const useMetaAchievement = (options = {}) => {
        const { data, isLoading, error } = useQuery({
            queryKey: ['adminDashboard', 'metaAchievement', filters],
            queryFn: () => fetchMetaAchievement(filters),
            staleTime: 5 * 60 * 1000,
            enabled: options.enabled !== false,
            onError: (error) => {
                console.error('Failed to fetch meta achievement data:', error);
                toast.error('Falha ao carregar dados de metas', errorToastObject);
            }
        });

        return { data, isLoading, error };
    };

    // Custom hook for fetching meta achievement data
    /* const useMetaAchievement = (customFilters = {}) => {
        const metaFilters = { ...filters, ...customFilters };

        return useQuery({
            queryKey: ['adminDashboard', 'metaAchievement', metaFilters],
            queryFn: () => fetchMetaAchievement(metaFilters),
            staleTime: 5 * 60 * 1000,
            onError: (error) => {
                console.error('Failed to fetch meta achievement data:', error);
                toast.error('Falha ao carregar dados de metas', errorToastObject);
            }
        });
    };
 */
    // Custom hook for fetching detailed store performance
    const useDetailedStorePerformance = (storeId, customFilters = {}) => {
        const storeFilters = {
            ...filters,
            ...customFilters,
            loja_id: storeId
        };

        return useQuery({
            queryKey: ['adminDashboard', 'detailedStorePerformance', storeId, storeFilters],
            queryFn: () => fetchDetailedStorePerformance(storeFilters),
            enabled: !!storeId,
            staleTime: 5 * 60 * 1000,
            onError: (error) => {
                console.error(`Failed to fetch detailed store performance for store ${storeId}:`, error);
                toast.error('Falha ao carregar desempenho detalhado da loja', errorToastObject);
            }
        });
    };

    // Custom hook for fetching ponto extra performance
    const usePontoExtraPerformance = (pontoExtraId, storeId = null, customFilters = {}) => {
        const peFilters = {
            ...filters,
            ...customFilters,
            ponto_extra_id: pontoExtraId,
            loja_id: storeId
        };

        return useQuery({
            queryKey: ['adminDashboard', 'pontoExtraPerformance', pontoExtraId, storeId, peFilters],
            queryFn: () => fetchPontoExtraPerformance(peFilters),
            enabled: !!pontoExtraId,
            staleTime: 5 * 60 * 1000,
            onError: (error) => {
                console.error(`Failed to fetch ponto extra performance for ${pontoExtraId}:`, error);
                toast.error('Falha ao carregar desempenho do ponto extra', errorToastObject);
            }
        });
    };

    // Custom hook for fetching venda corporativa performance
    const useVendaCorporativaPerformance = (vendaCorporativaId, storeId = null, customFilters = {}) => {
        const vcFilters = {
            ...filters,
            ...customFilters,
            venda_corporativa_id: vendaCorporativaId,
            loja_id: storeId
        };

        return useQuery({
            queryKey: ['adminDashboard', 'vendaCorporativaPerformance', vendaCorporativaId, storeId, vcFilters],
            queryFn: () => fetchVendaCorporativaPerformance(vcFilters),
            enabled: !!vendaCorporativaId,
            staleTime: 5 * 60 * 1000,
            onError: (error) => {
                console.error(`Failed to fetch venda corporativa performance for ${vendaCorporativaId}:`, error);
                toast.error('Falha ao carregar desempenho da venda corporativa', errorToastObject);
            }
        });
    };

    // Custom hook for fetching store performance
    const useStorePerformance = (storeId) => {
        return useQuery({
            queryKey: ['adminDashboard', 'storePerformance', storeId, filters.year],
            queryFn: () => fetchStorePerformance({
                loja_id: storeId,
                year: filters.year
            }),
            enabled: !!storeId,
            staleTime: 5 * 60 * 1000,
            onError: (error) => {
                console.error(`Failed to fetch store performance for store ${storeId}:`, error);
                toast.error('Falha ao carregar desempenho da loja', errorToastObject);
            }
        });
    };

    // Custom hook for fetching expense analysis
    const useExpenseAnalysis = (customFilters = {}) => {
        const expenseFilters = { ...filters, ...customFilters };

        return useQuery({
            queryKey: ['adminDashboard', 'expenseAnalysis', expenseFilters],
            queryFn: () => fetchExpenseAnalysis(expenseFilters),
            staleTime: 5 * 60 * 1000,
            onError: (error) => {
                console.error('Failed to fetch expense analysis:', error);
                toast.error('Falha ao carregar análise de despesas', errorToastObject);
            }
        });
    };

    // Custom hook for fetching revenue analysis
    const useRevenueAnalysis = (customFilters = {}) => {
        const revenueFilters = { ...filters, ...customFilters };

        return useQuery({
            queryKey: ['adminDashboard', 'revenueAnalysis', revenueFilters],
            queryFn: () => fetchRevenueAnalysis(revenueFilters),
            staleTime: 5 * 60 * 1000,
            onError: (error) => {
                console.error('Failed to fetch revenue analysis:', error);
                toast.error('Falha ao carregar análise de receitas', errorToastObject);
            }
        });
    };


    // Prepare chart data for revenue vs expenses (fallback)
    const revenueVsExpensesChartData = useMemo(() => {
        if (!dashboardData.monthlyData) return null;

        return {
            labels: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
            datasets: [
                {
                    label: 'Receita',
                    data: dashboardData.monthlyData.map(item => item.revenue || 0),
                    backgroundColor: 'rgba(53, 162, 235, 0.5)',
                    borderColor: 'rgb(53, 162, 235)',
                    borderWidth: 1
                },
                {
                    label: 'Despesas',
                    data: dashboardData.monthlyData.map(item => item.expenses || 0),
                    backgroundColor: 'rgba(255, 99, 132, 0.5)',
                    borderColor: 'rgb(255, 99, 132)',
                    borderWidth: 1
                },
                {
                    label: 'Lucro Líquido',
                    data: dashboardData.monthlyData.map(item => item.net_profit || 0),
                    backgroundColor: 'rgba(75, 192, 192, 0.5)',
                    borderColor: 'rgb(75, 192, 192)',
                    borderWidth: 1
                }
            ]
        };
    }, [dashboardData.monthlyData]);

    // Prepare chart data for yearly comparison (fallback)
    const yearlyComparisonChartData = useMemo(() => {
        if (!dashboardData.yearlyComparison) return null;

        return {
            labels: dashboardData.yearlyComparison.map(item => item.year.toString()),
            datasets: [
                {
                    label: 'Receita',
                    data: dashboardData.yearlyComparison.map(item => item.revenue || 0),
                    backgroundColor: 'rgba(53, 162, 235, 0.5)',
                    borderColor: 'rgb(53, 162, 235)',
                    borderWidth: 1
                },
                {
                    label: 'Despesas',
                    data: dashboardData.yearlyComparison.map(item => item.expenses || 0),
                    backgroundColor: 'rgba(255, 99, 132, 0.5)',
                    borderColor: 'rgb(255, 99, 132)',
                    borderWidth: 1
                },
                {
                    label: 'Lucro Líquido',
                    data: dashboardData.yearlyComparison.map(item => item.net_profit || 0),
                    backgroundColor: 'rgba(75, 192, 192, 0.5)',
                    borderColor: 'rgb(75, 192, 192)',
                    borderWidth: 1
                }
            ]
        };
    }, [dashboardData.yearlyComparison]);

    // Prepare chart data for expense categories (fallback)
    const expenseCategoriesChartData = useMemo(() => {
        if (!dashboardData.expensesByCategory) return null;

        return {
            labels: dashboardData.expensesByCategory.map(item => item.category),
            datasets: [
                {
                    label: 'Despesas por Categoria',
                    data: dashboardData.expensesByCategory.map(item => item.amount || 0),
                    backgroundColor: [
                        'rgba(255, 99, 132, 0.5)',
                        'rgba(54, 162, 235, 0.5)',
                        'rgba(255, 206, 86, 0.5)',
                        'rgba(75, 192, 192, 0.5)',
                        'rgba(153, 102, 255, 0.5)',
                        'rgba(255, 159, 64, 0.5)',
                        'rgba(199, 199, 199, 0.5)',
                        'rgba(83, 102, 255, 0.5)',
                        'rgba(78, 252, 3, 0.5)',
                        'rgba(252, 186, 3, 0.5)'
                    ],
                    borderColor: [
                        'rgb(255, 99, 132)',
                        'rgb(54, 162, 235)',
                        'rgb(255, 206, 86)',
                        'rgb(75, 192, 192)',
                        'rgb(153, 102, 255)',
                        'rgb(255, 159, 64)',
                        'rgb(199, 199, 199)',
                        'rgb(83, 102, 255)',
                        'rgb(78, 252, 3)',
                        'rgb(252, 186, 3)'
                    ],
                    borderWidth: 1
                }
            ]
        };
    }, [dashboardData.expensesByCategory]);

    // Prepare chart data for monthly comparison (fallback)
    const monthlyComparisonChartData = useMemo(() => {
        if (!dashboardData.monthlyComparison) return null;

        // Check if monthlyComparison has the new structure
        if (dashboardData.monthlyComparison.currentYear && dashboardData.monthlyComparison.previousYear) {
            // New structure with currentYear and previousYear objects
            const currentYearData = dashboardData.monthlyComparison.currentYear.data || [];
            const previousYearData = dashboardData.monthlyComparison.previousYear.data || [];

            // Make sure we have data to work with
            if (currentYearData.length === 0) return null;

            return {
                labels: currentYearData.map(item => item.month),
                datasets: [
                    {
                        label: `${dashboardData.monthlyComparison.currentYear.year}`,
                        data: currentYearData.map(item => item.revenue || 0),
                        backgroundColor: 'rgba(53, 162, 235, 0.5)',
                        borderColor: 'rgb(53, 162, 235)',
                        borderWidth: 1
                    },
                    {
                        label: `${dashboardData.monthlyComparison.previousYear.year}`,
                        data: previousYearData.map(item => item.revenue || 0),
                        backgroundColor: 'rgba(255, 99, 132, 0.5)',
                        borderColor: 'rgb(255, 99, 132)',
                        borderWidth: 1
                    }
                ]
            };
        } else {
            // Old structure (array of objects with month, current_year, previous_year)
            return {
                labels: dashboardData.monthlyComparison.map(item => item.month),
                datasets: [
                    {
                        label: 'Este Ano',
                        data: dashboardData.monthlyComparison.map(item => item.current_year || 0),
                        backgroundColor: 'rgba(53, 162, 235, 0.5)',
                        borderColor: 'rgb(53, 162, 235)',
                        borderWidth: 1
                    },
                    {
                        label: 'Ano Anterior',
                        data: dashboardData.monthlyComparison.map(item => item.previous_year || 0),
                        backgroundColor: 'rgba(255, 99, 132, 0.5)',
                        borderColor: 'rgb(255, 99, 132)',
                        borderWidth: 1
                    }
                ]
            };
        }
    }, [dashboardData.monthlyComparison]);

    // Use chart data from comprehensive dashboard if available
    const chartData = useMemo(() => {
        if (comprehensiveData?.charts) {
            // If comprehensiveData.charts exists, we need to process the data to convert cents to base currency
            console.log('Using charts from comprehensiveData:', comprehensiveData.charts);

            const processedCharts = { ...comprehensiveData.charts };

            // Process revenueVsExpenses chart data
            if (processedCharts.revenueVsExpenses) {
                processedCharts.revenueVsExpenses = {
                    ...processedCharts.revenueVsExpenses,
                    datasets: processedCharts.revenueVsExpenses.datasets.map(dataset => ({
                        ...dataset,
                        // Convert data from cents to base currency
                        data: dataset.data.map(value => typeof value === 'number' ? value / 100 : value)
                    }))
                };
            }

            // Process expenseCategories chart data
            if (processedCharts.expenseCategories) {
                processedCharts.expenseCategories = {
                    ...processedCharts.expenseCategories,
                    datasets: processedCharts.expenseCategories.datasets.map(dataset => ({
                        ...dataset,
                        // Convert data from cents to base currency
                        data: dataset.data.map(value => typeof value === 'number' ? value / 100 : value)
                    }))
                };
            }

            // Process metaAchievement chart data (this one likely doesn't need conversion as it's percentages)

            return processedCharts;
        }

        // If we have dashboardData with charts, we need to process those too
        if (dashboardData) {
            const processedData = {};

            if (revenueVsExpensesChartData) {
                processedData.revenueVsExpenses = {
                    ...revenueVsExpensesChartData,
                    datasets: revenueVsExpensesChartData.datasets.map(dataset => ({
                        ...dataset,
                        // Convert data from cents to base currency
                        data: dataset.data.map(value => typeof value === 'number' ? value / 100 : value)
                    }))
                };
            }

            if (expenseCategoriesChartData) {
                processedData.expenseCategories = {
                    ...expenseCategoriesChartData,
                    datasets: expenseCategoriesChartData.datasets.map(dataset => ({
                        ...dataset,
                        // Convert data from cents to base currency
                        data: dataset.data.map(value => typeof value === 'number' ? value / 100 : value)
                    }))
                };
            }

            if (monthlyComparisonChartData) {
                processedData.monthlyComparison = {
                    ...monthlyComparisonChartData,
                    datasets: monthlyComparisonChartData.datasets.map(dataset => ({
                        ...dataset,
                        // Convert data from cents to base currency
                        data: dataset.data.map(value => typeof value === 'number' ? value / 100 : value)
                    }))
                };
            }

            if (yearlyComparisonChartData) {
                processedData.yearlyComparison = {
                    ...yearlyComparisonChartData,
                    datasets: yearlyComparisonChartData.datasets.map(dataset => ({
                        ...dataset,
                        // Convert data from cents to base currency
                        data: dataset.data.map(value => typeof value === 'number' ? value / 100 : value)
                    }))
                };
            }

            return processedData;
        }

        // Fallback to null if no data is available
        return null;
    }, [comprehensiveData, dashboardData, revenueVsExpensesChartData, yearlyComparisonChartData, monthlyComparisonChartData, expenseCategoriesChartData]);


    // Custom hook for fetching user performance
    const useUserPerformance = (userId = null, customFilters = {}) => {
        const userFilters = { ...filters, ...customFilters, user_id: userId };

        return useQuery({
            queryKey: ['adminDashboard', 'userPerformance', userId, userFilters],
            queryFn: () => fetchUserPerformance(userFilters),
            staleTime: 5 * 60 * 1000,
            onError: (error) => {
                console.error('Failed to fetch user performance:', error);
                toast.error('Falha ao carregar desempenho dos usuários', errorToastObject);
            }
        });
    };

    // Function to update filters
    const updateFilters = useCallback((newFilters) => {
        setFilters(prev => ({
            ...prev,
            ...newFilters
        }));
    }, []);

    // Function to reset filters to defaults
    const resetFilters = () => {
        setFilters({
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
    };

    return {
        // Data
        dashboardData,
        comprehensiveData,
        chartData,
        filters,

        // Status
        isLoading: isLoadingSummary || isLoadingComprehensive,
        error: summaryError || comprehensiveError,

        // Actions
        updateFilters,
        resetFilters,
        refetchDashboardSummary,
        refetchComprehensive,

        // Custom hooks for specific data
        useMetaAchievement,
        useDetailedStorePerformance,
        usePontoExtraPerformance,
        useVendaCorporativaPerformance,
        useStorePerformance,
        useExpenseAnalysis,
        useRevenueAnalysis,
        useUserPerformance
    };
};

