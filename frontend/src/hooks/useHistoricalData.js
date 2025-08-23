import { useQuery } from '@tanstack/react-query';
import { instance } from '../services/axios';

// Hook to check if there's data for a specific year
export const useYearDataCheck = (year) => {
  return useQuery({
    queryKey: ['yearDataCheck', year],
    queryFn: async () => {
      try {
        const [caixaRes, despesaRes] = await Promise.all([
          instance.get('registro-caixa/count', { params: { year } }),
          instance.get('registro-despesa/count', { params: { year } })
        ]);
        
        const caixaCount = caixaRes.data?.count || 0;
        const despesaCount = despesaRes.data?.count || 0;
        
        return {
          year,
          hasData: caixaCount + despesaCount > 0,
          caixaCount,
          despesaCount,
          totalRecords: caixaCount + despesaCount
        };
      } catch (error) {
        console.warn(`Error checking data for year ${year}:`, error);
        return {
          year,
          hasData: false,
          caixaCount: 0,
          despesaCount: 0,
          totalRecords: 0
        };
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
    retry: 1
  });
};

// Hook to get annual comparison data for multiple years
export const useAnnualComparisonData = (years) => {
  return useQuery({
    queryKey: ['annualComparison', years],
    queryFn: async () => {
      try {
        const yearlyData = await Promise.all(
          years.map(async (year) => {
            const [caixaRes, despesaRes] = await Promise.all([
              instance.get('registro-caixa/all', {
                params: { 
                  startDate: `${year}-01-01`,
                  endDate: `${year}-12-31`
                }
              }),
              instance.get('registro-despesa/all', {
                params: {
                  startDate: `${year}-01-01`, 
                  endDate: `${year}-12-31`
                }
              })
            ]);
            
            // Process monthly totals (receita total = receita + despesas)
            const monthlyTotals = Array(12).fill(0);
            
            // Add caixa (receita)
            caixaRes.data?.forEach(registro => {
              const month = new Date(registro.data).getMonth();
              monthlyTotals[month] += parseFloat(registro.valor) || 0;
            });
            
            // Add despesas
            despesaRes.data?.forEach(registro => {
              const month = new Date(registro.data).getMonth();
              monthlyTotals[month] += parseFloat(registro.valor) || 0;
            });
            
            return {
              year,
              monthlyTotals,
              hasData: caixaRes.data?.length > 0 || despesaRes.data?.length > 0,
              totalRecords: (caixaRes.data?.length || 0) + (despesaRes.data?.length || 0)
            };
          })
        );
        
        return yearlyData;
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
