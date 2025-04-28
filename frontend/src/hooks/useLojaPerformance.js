import { useState, useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { errorToastObject } from '../utils/toastObject';
import { instance } from '../services/axios';

// API functions
const fetchStorePerformance = async (storeId, filters = {}) => {
  try {
    const response = await instance.post('loja/performance/id', { id: storeId, ...filters });
    return response.data;
  } catch (error) {
    console.error('Error fetching store performance:', error);
    throw error;
  }
};

const fetchStoreEmployees = async (storeId, filters = {}) => {
  try {
    const response = await instance.post('loja/performance/employees/id', { id: storeId, ...filters });
    return response.data;
  } catch (error) {
    console.error('Error fetching store employees:', error);
    throw error;
  }
};

const fetchStorePaymentMethods = async (storeId, filters = {}) => {
  try {
    const response = await instance.post('loja/performance/payment-methods/id', { id: storeId, ...filters });
    return response.data;
  } catch (error) {
    console.error('Error fetching store payment methods:', error);
    throw error;
  }
};

export const useStorePerformance = (storeId) => {
  // State for filters
  const [filters, setFilters] = useState({
    dateRange: 'month', // 'day', 'week', 'month', 'year', 'custom'
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    endDate: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().split('T')[0],
    compareWithPrevious: true
  });

  // Update filters
  const updateFilters = useCallback((newFilters) => {
    setFilters(prev => ({
      ...prev,
      ...newFilters
    }));
  }, []);

  // Handle date range change
  const handleDateRangeChange = useCallback((range) => {
    const now = new Date();
    let start, end;

    switch (range) {
      case 'day':
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        end = now;
        break;
      case 'week':
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
        end = now;
        break;
      case 'month':
        start = new Date(now.getFullYear(), now.getMonth(), 1);
        end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        break;
      case 'year':
        start = new Date(now.getFullYear(), 0, 1);
        end = new Date(now.getFullYear(), 11, 31);
        break;
      default:
        // Keep current custom dates for 'custom' range
        updateFilters({ dateRange: range });
        return;
    }

    updateFilters({
      dateRange: range,
      startDate: start.toISOString().split('T')[0],
      endDate: end.toISOString().split('T')[0]
    });
  }, [updateFilters]);

  // Query to fetch store performance data
  const {
    data: performanceData,
    isLoading: isLoadingPerformance,
    error: performanceError,
    refetch: refetchPerformance,
  } = useQuery({
    queryKey: ['storePerformance', storeId, filters],
    queryFn: () => fetchStorePerformance(storeId, filters),
    enabled: !!storeId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    onError: (error) => {
      console.error('Failed to fetch store performance:', error);
      toast.error('Falha ao carregar dados de desempenho da loja', errorToastObject);
    }
  });

  // Query to fetch store employees data
  const {
    data: employeesData,
    isLoading: isLoadingEmployees,
    error: employeesError,
    refetch: refetchEmployees,
  } = useQuery({
    queryKey: ['storeEmployees', storeId, filters],
    queryFn: () => fetchStoreEmployees(storeId, filters),
    enabled: !!storeId,
    staleTime: 5 * 60 * 1000,
    onError: (error) => {
      console.error('Failed to fetch store employees:', error);
      toast.error('Falha ao carregar dados dos funcionários da loja', errorToastObject);
    }
  });

  // Query to fetch store payment methods data
  const {
    data: paymentMethodsData,
    isLoading: isLoadingPaymentMethods,
    error: paymentMethodsError,
    refetch: refetchPaymentMethods,
  } = useQuery({
    queryKey: ['storePaymentMethods', storeId, filters],
    queryFn: () => fetchStorePaymentMethods(storeId, filters),
    enabled: !!storeId,
    staleTime: 5 * 60 * 1000,
    onError: (error) => {
      console.error('Failed to fetch store payment methods:', error);
      toast.error('Falha ao carregar dados dos métodos de pagamento da loja', errorToastObject);
    }
  });

  // Prepare chart data for monthly performance
  const monthlyPerformanceChartData = useMemo(() => {
    if (!performanceData?.monthlyData) return null;

    return {
      labels: performanceData.monthlyData.map(item => item.month),
      datasets: [
        {
          label: 'Receita',
          data: performanceData.monthlyData.map(item => item.revenue),
          backgroundColor: 'rgba(53, 162, 235, 0.5)',
          borderColor: 'rgb(53, 162, 235)',
          borderWidth: 1
        },
        {
          label: 'Despesas',
          data: performanceData.monthlyData.map(item => item.expenses),
          backgroundColor: 'rgba(255, 99, 132, 0.5)',
          borderColor: 'rgb(255, 99, 132)',
          borderWidth: 1
        },
        {
          label: 'Lucro',
          data: performanceData.monthlyData.map(item => item.profit),
          backgroundColor: 'rgba(75, 192, 192, 0.5)',
          borderColor: 'rgb(75, 192, 192)',
          borderWidth: 1
        }
      ]
    };
  }, [performanceData]);

  // Prepare chart data for payment methods
  const paymentMethodsChartData = useMemo(() => {
    if (!paymentMethodsData) return null;

    return {
      labels: paymentMethodsData.map(item => item.method),
      datasets: [
        {
          data: paymentMethodsData.map(item => item.amount),
          backgroundColor: [
            'rgba(53, 162, 235, 0.5)',
            'rgba(255, 99, 132, 0.5)',
            'rgba(75, 192, 192, 0.5)',
            'rgba(255, 206, 86, 0.5)',
            'rgba(153, 102, 255, 0.5)',
            'rgba(255, 159, 64, 0.5)'
          ],
          borderColor: [
            'rgb(53, 162, 235)',
            'rgb(255, 99, 132)',
            'rgb(75, 192, 192)',
            'rgb(255, 206, 86)',
            'rgb(153, 102, 255)',
            'rgb(255, 159, 64)'
          ],
          borderWidth: 1
        }
      ]
    };
  }, [paymentMethodsData]);

  // Refetch all data
  const refetchAllData = useCallback(() => {
    refetchPerformance();
    refetchEmployees();
    refetchPaymentMethods();
  }, [refetchPerformance, refetchEmployees, refetchPaymentMethods]);

  return {
    // Data
    performanceData,
    employeesData,
    paymentMethodsData,
    filters,

    // Chart data
    monthlyPerformanceChartData,
    paymentMethodsChartData,

    // Loading states
    isLoading: isLoadingPerformance || isLoadingEmployees || isLoadingPaymentMethods,
    isLoadingPerformance,
    isLoadingEmployees,
    isLoadingPaymentMethods,

    // Errors
    error: performanceError || employeesError || paymentMethodsError,
    performanceError,
    employeesError,
    paymentMethodsError,

    // Actions
    updateFilters,
    handleDateRangeChange,
    refetchAllData,
    refetchPerformance,
    refetchEmployees,
    refetchPaymentMethods
  };
};

// Export standalone service for components that don't use hooks
export const storePerformanceService = {
  getStorePerformance: fetchStorePerformance,
  getStoreEmployees: fetchStoreEmployees,
  getStorePaymentMethods: fetchStorePaymentMethods
};
