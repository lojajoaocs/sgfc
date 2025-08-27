import prisma from '../db/db.js';
import { centsToMoneyBRL } from "./moneyToCents.service.js";

/**
 * Dashboard Metas Service
 * Handles meta achievement and progress data
 */
export class DashboardMetasService {
    
    /**
     * Get meta achievement data with real calculations
     */
    static async getMetaAchievement(startDate, endDate, lojaId = null) {
        // console.log('Getting metas for period:', { startDate, endDate, lojaId });
        
        // Ensure connection
        await prisma.$connect();
        
        // First, let's get ALL active metas to see what we have
        const allActiveMetas = await prisma.meta.count({ where: { ativo: true } });
        // console.log('Total active metas in database:', allActiveMetas);
        
        // Filter metas based on the selected period - STRICT FILTERING
        const selectedYear = startDate.getFullYear();
        const selectedMonth = startDate.getMonth() + 1;
        const isYearFilter = (endDate.getFullYear() === startDate.getFullYear()) && 
                           (endDate.getMonth() - startDate.getMonth() >= 11);
        
        // console.log('Filtering metas for:', { selectedYear, selectedMonth, isYearFilter });
        
        let whereClause;
        
        if (isYearFilter) {
            // For year filter, get metas for the entire year
            whereClause = {
                ativo: true,
                AND: [
                    { ano_inicial: { lte: selectedYear } },
                    { ano_final: { gte: selectedYear } }
                ]
            };
        } else {
            // For month filter, get metas specifically for that month
            whereClause = {
                ativo: true,
                AND: [
                    { mes_inicial: { lte: selectedMonth } },
                    { mes_final: { gte: selectedMonth } },
                    { ano_inicial: { lte: selectedYear } },
                    { ano_final: { gte: selectedYear } }
                ]
            };
        }

        if (lojaId) {
            whereClause.lojaCampanha = {
                loja_id: lojaId
            };
        }

        const metas = await prisma.meta.findMany({
            where: whereClause,
            include: {
                loja_campanha: {
                    include: {
                        loja: true,
                        campanha: true
                    }
                }
            },
            orderBy: { created_at: 'desc' },
            take: 20
        });

        // console.log('Metas found:', metas.length);
        
        // Handle empty metas case
        if (metas.length === 0) {
            console.log(`No metas found for ${isYearFilter ? 'year' : 'month'} ${selectedYear}${!isYearFilter ? '/' + selectedMonth : ''}`);
            return {
                metas: [],
                totalMetas: 0,
                completedMetas: 0,
                completionRate: 0,
                chartData: {
                    labels: [],
                    datasets: []
                }
            };
        }
        
        if (metas.length > 0) {
            console.log('Metas details for filter:', metas.map(meta => ({
                nome: meta.nome,
                mes_inicial: meta.mes_inicial,
                mes_final: meta.mes_final,
                ano_inicial: meta.ano_inicial,
                ano_final: meta.ano_final,
                valor: meta.valor,
                valor_realizado: meta.valor_realizado,
                loja: meta.lojaCampanha?.loja?.nome,
                matchesFilter: isYearFilter ? 
                    (meta.ano_inicial <= selectedYear && meta.ano_final >= selectedYear) :
                    (meta.mes_inicial <= selectedMonth && meta.mes_final >= selectedMonth && 
                     meta.ano_inicial <= selectedYear && meta.ano_final >= selectedYear)
            })));
        }

        const formattedMetas = metas.map(meta => {
            const metaValor = Number(meta.valor) || 0;
            const valorRealizado = Number(meta.valor_realizado) || 0;
            
            const achievementPercentage = metaValor > 0
                ? (valorRealizado / metaValor) * 100
                : 0;

            const desafioThreshold = 100 + (meta.desafio_percentual || 0);
            const superMetaThreshold = 100 + (meta.super_meta_percentual || 0);

            return {
                id: meta.id,
                name: meta.nome,
                store: meta.loja_campanha?.loja?.nome || 'N/A',
                campaign: meta.loja_campanha?.campanha?.nome || 'N/A',
                target: {
                    total: metaValor,
                    formatted: centsToMoneyBRL(metaValor),
                    raw: metaValor / 100
                },
                achieved: {
                    total: valorRealizado,
                    formatted: centsToMoneyBRL(valorRealizado),
                    raw: valorRealizado / 100
                },
                achievementPercentage: Math.round(achievementPercentage * 100) / 100,
                isCompleted: achievementPercentage >= 100,
                isDesafio: achievementPercentage >= desafioThreshold,
                isSuperMeta: achievementPercentage >= superMetaThreshold,
                desafioPercentual: meta.desafio_percentual || 0,
                superMetaPercentual: meta.super_meta_percentual || 0,
                period: {
                    start: meta.data_inicial,
                    end: meta.data_final,
                    monthStart: meta.mes_inicial,
                    monthEnd: meta.mes_final,
                    yearStart: meta.ano_inicial,
                    yearEnd: meta.ano_final
                }
            };
        });

        // Get all active lojas to ensure all appear in chart
        const allLojas = await prisma.loja.findMany({
            where: { ativo: true },
            select: { id: true, nome: true }
        });

        // Create chart data with all lojas (with or without meta)
        const lojasChartData = allLojas.map(loja => {
            const metaForLoja = formattedMetas.find(meta => meta.store === loja.nome);
            if (metaForLoja) {
                console.log(`DEBUG - Loja ${loja.nome} com meta:`, {
                    target: metaForLoja.target,
                    achieved: metaForLoja.achieved,
                    achievementPercentage: metaForLoja.achievementPercentage
                });
                return {
                    loja: loja.nome,
                    percentage: metaForLoja.achievementPercentage,
                    hasMeta: true,
                    meta: metaForLoja
                };
            } else {
                console.log(`DEBUG - Loja ${loja.nome} sem meta`);
                return {
                    loja: loja.nome,
                    percentage: 0,
                    hasMeta: false,
                    meta: null
                };
            }
        });

        // Prepare chart data
        console.log('DEBUG - Final chart data:', {
            lojasChartData,
            dataArray: lojasChartData.map(item => Math.min(170, item.percentage))
        });

        const chartData = {
            labels: lojasChartData.map(item => item.hasMeta ? item.loja : `${item.loja} - Sem meta`),
            datasets: [{
                label: 'Progresso das Metas (%)',
                data: lojasChartData.map(item => Math.min(170, item.percentage)),
                backgroundColor: lojasChartData.map(item => {
                    if (!item.hasMeta) return 'rgba(201, 203, 207, 0.3)'; // No meta - Light Gray
                    const percentage = item.percentage;
                    if (percentage >= 169) return 'rgba(239, 68, 68, 0.6)';   // Desafio - Red
                    if (percentage >= 130) return 'rgba(245, 158, 11, 0.6)';  // Super Meta - Orange
                    if (percentage >= 100) return 'rgba(34, 197, 94, 0.6)';   // Meta Atingida - Green
                    if (percentage >= 80) return 'rgba(59, 130, 246, 0.6)';   // Próxima - Blue
                    return 'rgba(156, 163, 175, 0.6)'; // Em Progresso - Gray
                }),
                borderColor: lojasChartData.map(item => {
                    if (!item.hasMeta) return 'rgba(201, 203, 207, 0.8)'; // No meta - Gray border
                    const percentage = item.percentage;
                    if (percentage >= 169) return 'rgb(239, 68, 68)';   // Desafio - Red
                    if (percentage >= 130) return 'rgb(245, 158, 11)';  // Super Meta - Orange
                    if (percentage >= 100) return 'rgb(34, 197, 94)';   // Meta Atingida - Green
                    if (percentage >= 80) return 'rgb(59, 130, 246)';   // Próxima - Blue
                    return 'rgb(156, 163, 175)'; // Em Progresso - Gray
                }),
                borderWidth: 1
            }]
        };

        return {
            metas: formattedMetas,
            chartData,
            summary: {
                total: formattedMetas.length,
                completed: formattedMetas.filter(m => m.isCompleted).length,
                desafio: formattedMetas.filter(m => m.isDesafio).length,
                superMeta: formattedMetas.filter(m => m.isSuperMeta).length,
                completionRate: formattedMetas.length > 0 
                    ? (formattedMetas.filter(m => m.isCompleted).length / formattedMetas.length) * 100 
                    : 0
            }
        };
    }

    /**
     * Get individual meta progress for a user
     */
    static async getUserMetaProgress(userId, currentMonth, currentYear) {
        try {
            const metaIndividual = await prisma.meta_individual.findFirst({
                where: {
                    colaborador_id: userId,
                    meta: {
                        mes_inicial: { lte: currentMonth },
                        mes_final: { gte: currentMonth },
                        ano_inicial: { lte: currentYear },
                        ano_final: { gte: currentYear }
                    },
                    ativo: true
                },
                include: {
                    meta: {
                        include: {
                            loja_campanha: {
                                include: {
                                    loja: true,
                                    campanha: true
                                }
                            }
                        }
                    }
                },
                orderBy: { created_at: 'desc' }
            });

            if (!metaIndividual) {
                return { metaIndividual: null };
            }

            const valorMeta = Number(metaIndividual.valor_meta || 0);
            const valorRealizado = Number(metaIndividual.valor_realizado || 0);
            
            const progresso = valorMeta > 0 
                ? Math.min(Math.round((valorRealizado / valorMeta) * 100), 100) 
                : 0;
                
            const desafioThreshold = valorMeta * (1 + (metaIndividual.desafio_percentual / 100));
            const superMetaThreshold = valorMeta * (1 + (metaIndividual.super_meta_percentual / 100));
            
            let achievementLevel = "normal";
            if (valorRealizado >= superMetaThreshold) {
                achievementLevel = "super";
            } else if (valorRealizado >= desafioThreshold) {
                achievementLevel = "desafio";
            }

            return {
                metaIndividual: {
                    id: metaIndividual.id,
                    meta_id: metaIndividual.meta_id,
                    meta_nome: metaIndividual.meta?.nome || 'Meta não especificada',
                    loja_nome: metaIndividual.meta?.lojaCampanha?.loja?.nome || 'Loja não especificada',
                    campanha_nome: metaIndividual.meta?.lojaCampanha?.campanha?.nome || 'Campanha não especificada',
                    valor_meta: centsToMoneyBRL(valorMeta),
                    valor_realizado: centsToMoneyBRL(valorRealizado),
                    desafio_percentual: metaIndividual.desafio_percentual,
                    super_meta_percentual: metaIndividual.super_meta_percentual,
                    desafio_valor: centsToMoneyBRL(desafioThreshold),
                    super_meta_valor: centsToMoneyBRL(superMetaThreshold),
                    progresso,
                    achievement_level: achievementLevel,
                    raw: {
                        valor_meta: valorMeta,
                        valor_realizado: valorRealizado
                    }
                }
            };
        } catch (error) {
            console.error('Error fetching user meta progress:', error);
            return { metaIndividual: null };
        }
    }

    /**
     * Get metas summary for dashboard cards
     */
    static async getMetasSummary(startDate, endDate, lojaId = null) {
        const whereClause = {
            ativo: true,
            data_inicial: { lte: endDate },
            data_final: { gte: startDate }
        };

        if (lojaId) {
            whereClause.lojaCampanha = {
                loja_id: lojaId
            };
        }

        const metas = await prisma.meta.findMany({
            where: whereClause
        });

        const completedMetas = metas.filter(meta => {
            const achievement = meta.valor > 0 ? (meta.valor_realizado / Number(meta.valor)) * 100 : 0;
            return achievement >= 100;
        });

        return {
            total: metas.length,
            completed: completedMetas.length,
            completionRate: metas.length > 0 ? (completedMetas.length / metas.length) * 100 : 0
        };
    }
}
