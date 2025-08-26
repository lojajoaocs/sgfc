import { useQuery } from '@tanstack/react-query';
import { instance } from '../services/axios';

/**
 * Hook to validate meta individual values against store revenue
 */
export const useMetaIndividualValidation = (metaId, excludeMetaIndividualId = null) => {
    const {
        data: validationData,
        isLoading,
        error,
        refetch
    } = useQuery({
        queryKey: ['meta-individual-validation', metaId, excludeMetaIndividualId],
        queryFn: async () => {
            if (!metaId) return null;
            
            const params = new URLSearchParams({
                metaId: metaId,
                ...(excludeMetaIndividualId && { excludeMetaIndividualId })
            });
            
            const response = await instance.get(`meta-individual/available-revenue?${params}`);
            return response.data;
        },
        enabled: !!metaId,
        staleTime: 30000, // 30 seconds
        retry: false
    });

    /**
     * Validate if a new valor_realizado would be valid
     */
    const validateValue = (newValorRealizado) => {
        if (!validationData) return { isValid: true };

        const newSum = validationData.currentSum + newValorRealizado;
        const isValid = newSum <= validationData.storeRevenue;

        return {
            isValid,
            storeRevenue: validationData.storeRevenue,
            currentSum: validationData.currentSum,
            availableRevenue: validationData.availableRevenue,
            newSum,
            lojaName: validationData.lojaName,
            metaName: validationData.metaName,
            period: validationData.period,
            message: !isValid 
                ? `⚠️ Valor realizado excede a receita real da loja. Disponível: R$ ${validationData.availableRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                : null
        };
    };

    return {
        validationData,
        isLoading,
        error,
        refetch,
        validateValue
    };
};
