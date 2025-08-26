import { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { instance } from '../services/axios';

// Cache para campanhas dos últimos 6 meses
const CACHE_DURATION = 6 * 30 * 24 * 60 * 60 * 1000; // 6 meses em ms
const DEBOUNCE_DELAY = 500; // 500ms

// API para buscar todas as campanhas (já que não há endpoint by-date-range)
const fetchAllCampaigns = async () => {
    try {
        const response = await instance.get('campanha/all');
        return response.data;
    } catch (error) {
        console.error('Error fetching campaigns:', error);
        throw error;
    }
};

// Filtrar campanhas por período (no frontend)
const filterCampaignsByDateRange = (campaigns, startDate, endDate) => {
    if (!campaigns || campaigns.length === 0) return [];
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    return campaigns.filter(campaign => {
        const campaignStart = new Date(campaign.data_inicial);
        const campaignEnd = new Date(campaign.data_final);
        
        // Verifica se há sobreposição entre os períodos
        return campaignStart <= end && campaignEnd >= start;
    });
};

export const useCampaignCache = () => {
    const [cachedCampaigns, setCachedCampaigns] = useState([]);
    const [cacheStartDate, setCacheStartDate] = useState(null);
    const [cacheEndDate, setCacheEndDate] = useState(null);
    const debounceTimer = useRef(null);

    // Cache inicial de todas as campanhas
    const { 
        data: allCampaigns, 
        isLoading: isLoadingInitial 
    } = useQuery({
        queryKey: ['campaigns-cache'],
        queryFn: fetchAllCampaigns,
        staleTime: 1000 * 60 * 30, // 30 minutos
        cacheTime: 1000 * 60 * 60, // 1 hora
    });

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const today = new Date();

    // Inicializar cache
    useEffect(() => {
        if (allCampaigns && !cacheStartDate) {
            setCachedCampaigns(allCampaigns);
            setCacheStartDate(sixMonthsAgo);
            setCacheEndDate(today);
        }
    }, [allCampaigns, cacheStartDate, sixMonthsAgo, today]);

    // Função para verificar campanhas válidas em uma data específica
    const getCampaignsForDate = useCallback((targetDate, colaboradorId = null) => {
        if (!cachedCampaigns || cachedCampaigns.length === 0) {
            return [];
        }

        const date = new Date(targetDate);
        
        // Verificar se a data está no cache
        if (date < cacheStartDate || date > cacheEndDate) {
            console.warn('Data fora do cache, seria necessária nova consulta:', targetDate);
            return null; // Indica que precisa de consulta externa
        }

        // Filtrar campanhas válidas para a data
        const validCampaigns = cachedCampaigns.filter(campaign => {
            const campaignStart = new Date(campaign.data_inicial);
            const campaignEnd = new Date(campaign.data_final);
            
            const isDateInRange = date >= campaignStart && date <= campaignEnd;
            
            // Se colaboradorId especificado, verificar se tem acesso à campanha
            if (colaboradorId && isDateInRange) {
                // Aqui você pode adicionar lógica específica de acesso por colaborador
                // Por exemplo, verificar se o colaborador está na loja da campanha
                return true; // Por enquanto, retorna todas
            }
            
            return isDateInRange;
        });

        return validCampaigns;
    }, [cachedCampaigns, cacheStartDate, cacheEndDate]);

    // Função debounced para validação de data
    const validateDateWithDebounce = useCallback((targetDate, colaboradorId, callback) => {
        // Limpar timer anterior
        if (debounceTimer.current) {
            clearTimeout(debounceTimer.current);
        }

        // Criar novo timer
        debounceTimer.current = setTimeout(() => {
            const campaigns = getCampaignsForDate(targetDate, colaboradorId);
            
            if (campaigns === null) {
                // Para datas antigas, usar todas as campanhas e filtrar
                fetchAllCampaigns().then(allCampaigns => {
                    const filteredCampaigns = filterCampaignsByDateRange(allCampaigns, targetDate, targetDate);
                    callback({
                        campaigns: filteredCampaigns,
                        fromCache: false,
                        needsExternalCall: true
                    });
                }).catch(error => {
                    console.error('Error fetching external campaigns:', error);
                    callback({
                        campaigns: [],
                        fromCache: false,
                        error: error.message
                    });
                });
            } else {
                // Usar dados do cache
                callback({
                    campaigns,
                    fromCache: true,
                    needsExternalCall: false
                });
            }
        }, DEBOUNCE_DELAY);
    }, [getCampaignsForDate]);

    // Função para validar metas em uma data específica
    const getMetasForDate = useCallback((targetDate, colaboradorId, allMetasIndividuais) => {
        if (!allMetasIndividuais || allMetasIndividuais.length === 0) {
            return {
                validMetas: [],
                hasValidMeta: false,
                isOutsideAllPeriods: true
            };
        }

        const date = new Date(targetDate);
        
        // Filtrar metas do colaborador
        const colaboradorMetas = allMetasIndividuais.filter(meta => 
            meta.colaborador_id === colaboradorId && meta.ativo === true
        );

        // Verificar quais metas são válidas para a data
        const validMetas = colaboradorMetas.filter(meta => {
            const metaStart = new Date(meta.data_inicial);
            const metaEnd = new Date(meta.data_final);
            return date >= metaStart && date <= metaEnd;
        });

        return {
            validMetas,
            hasValidMeta: validMetas.length > 0,
            isOutsideAllPeriods: validMetas.length === 0 && colaboradorMetas.length > 0,
            allMetasForColaborador: colaboradorMetas
        };
    }, []);

    // Cleanup do timer
    useEffect(() => {
        return () => {
            if (debounceTimer.current) {
                clearTimeout(debounceTimer.current);
            }
        };
    }, []);

    return {
        cachedCampaigns,
        isLoadingInitial,
        cacheStartDate,
        cacheEndDate,
        getCampaignsForDate,
        validateDateWithDebounce,
        getMetasForDate
    };
};
