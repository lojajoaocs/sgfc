import { useState, useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { errorToastObject } from '../utils/toastObject';
import { instance } from '../services/axios';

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

export const useAdminDashboard = () => {
    //const queryClient = useQueryClient();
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

    // Prepare chart data for revenue vs expenses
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

    // Prepare chart data for yearly comparison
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

    // Prepare chart data for monthly comparison
    const monthlyComparisonChartData = useMemo(() => {
        if (!dashboardData.monthlyData) return null;

        return {
            labels: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
            datasets: [
                {
                    label: `Receita ${filters.year}`,
                    data: dashboardData.monthlyData.map(item => item.revenue || 0),
                    backgroundColor: 'rgba(53, 162, 235, 0.5)',
                    borderColor: 'rgb(53, 162, 235)',
                    borderWidth: 1,
                    tension: 0.1
                },
                {
                    label: `Receita ${filters.year - 1}`,
                    data: dashboardData.monthlyData.map(item => item.previous_year_revenue || 0),
                    backgroundColor: 'rgba(75, 192, 192, 0.5)',
                    borderColor: 'rgb(75, 192, 192)',
                    borderWidth: 1,
                    tension: 0.1,
                    borderDash: [5, 5]
                }
            ]
        };
    }, [dashboardData.monthlyData, filters.year]);

    // Prepare chart data for expense categories
    const expenseCategoriesChartData = useMemo(() => {
        if (!dashboardData.expensesByCategory) return null;

        return {
            labels: dashboardData.expensesByCategory.slice(0, 7).map(item => item.category_name),
            datasets: [
                {
                    label: 'Despesas por Categoria',
                    data: dashboardData.expensesByCategory.slice(0, 7).map(item => item.amount || 0),
                    backgroundColor: [
                        'rgba(255, 99, 132, 0.5)',
                        'rgba(54, 162, 235, 0.5)',
                        'rgba(255, 206, 86, 0.5)',
                        'rgba(75, 192, 192, 0.5)',
                        'rgba(153, 102, 255, 0.5)',
                        'rgba(255, 159, 64, 0.5)',
                        'rgba(199, 199, 199, 0.5)'
                    ],
                    borderColor: [
                        'rgba(255, 99, 132, 1)',
                        'rgba(54, 162, 235, 1)',
                        'rgba(255, 206, 86, 1)',
                        'rgba(75, 192, 192, 1)',
                        'rgba(153, 102, 255, 1)',
                        'rgba(255, 159, 64, 1)',
                        'rgba(199, 199, 199, 1)'
                    ],
                    borderWidth: 1
                }
            ]
        };
    }, [dashboardData.expensesByCategory]);

    return {
        // Data
        dashboardData,
        filters,

        // Chart data
        revenueVsExpensesChartData,
        yearlyComparisonChartData,
        monthlyComparisonChartData,
        expenseCategoriesChartData,

        // Status
        isLoading: isLoadingSummary,
        error: summaryError,

        // Actions
        updateFilters,
        resetFilters,
        refetchDashboardSummary,

        // Custom hooks
        useStorePerformance,
        useExpenseAnalysis,
        useRevenueAnalysis,
        useUserPerformance
    };
};

// Export standalone service for components that don't use hooks
export const adminDashboardService = {
    getDashboardSummary: fetchDashboardSummary,
    getStorePerformance: fetchStorePerformance,
    getExpenseAnalysis: fetchExpenseAnalysis,
    getRevenueAnalysis: fetchRevenueAnalysis,
    getUserPerformance: fetchUserPerformance
};

