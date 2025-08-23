import { useQuery } from '@tanstack/react-query';
import { instance } from '../services/axios';

// Hook to get historical data availability for multiple years
export const useHistoricalDataAvailability = () => {
  return useQuery({
    queryKey: ['historicalDataAvailability'],
    queryFn: async () => {
      try {
        const response = await instance.get('annual-comparison/availability');
        return response.data?.data || [];
      } catch (error) {
        console.warn('Error checking historical data availability:', error);
        return [];
      }
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    cacheTime: 30 * 60 * 1000, // 30 minutes
    retry: 1
  });
};

// Hook to get annual comparison data for multiple years
export const useAnnualComparisonData = (years) => {
  return useQuery({
    queryKey: ['annualComparison', years],
    queryFn: async () => {
      try {
        const response = await instance.get('annual-comparison/data', {
          params: { years }
        });
        return response.data?.data || [];
      } catch (error) {
        console.error('Error fetching annual comparison data:', error);
        return [];
      }
    },
    enabled: years && years.length > 0,
    staleTime: 10 * 60 * 1000, // 10 minutes
    cacheTime: 30 * 60 * 1000, // 30 minutes
    retry: 1
  });
};
