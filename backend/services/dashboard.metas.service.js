import prisma from '../db/db.js';
import { centsToMoneyBRL } from './moneytocents.service.js';

/**
 * Dashboard Metas Service
 * Handles meta achievement and progress data
 */
export class DashboardMetasService {
    
    /**
     * Get meta achievement data with real calculations
     */
    static async getMetaAchievement(startDate, endDate, lojaId = null) {
        console.log('Getting metas for period:', { startDate, endDate, lojaId });
        
        // Ensure connection
        await prisma.$connect();
        
        // First, let's get ALL active metas to see what we have
        const allActiveMetas = await prisma.meta.count({ where: { ativo: true } });
        console.log('Total active metas in database:', allActiveMetas);
        
        // Filter metas based on the selected period - STRICT FILTERING
        const selectedYear = startDate.getFullYear();
        const selectedMonth = startDate.getMonth() + 1;
        const isYearFilter = (endDate.getFullYear() === startDate.getFullYear()) && 
                           (endDate.getMonth() - startDate.getMonth() >= 11);
        
        console.log('Filtering metas for:', { 
            selectedYear, 
            selectedMonth, 
            isYearFilter,
            dateRange: { startDate, endDate }
        });
        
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
            take: 20 // Increased to show more metas
        });

        console.log('Metas found:', metas.length);
        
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
                store: meta.lojaCampanha?.loja?.nome || 'N/A',
                campaign: meta.lojaCampanha?.campanha?.nome || 'N/A',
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

        // Prepare chart data
        const chartData = {
            labels: formattedMetas.map(meta => meta.name),
            datasets: [{
                label: 'Progresso das Metas (%)',
                data: formattedMetas.map(meta => meta.achievementPercentage),
                backgroundColor: formattedMetas.map(meta => {
                    if (meta.isSuperMeta) return 'rgba(147, 51, 234, 0.5)'; // Purple
                    if (meta.isDesafio) return 'rgba(245, 158, 11, 0.5)'; // Yellow
                    if (meta.isCompleted) return 'rgba(34, 197, 94, 0.5)'; // Green
                    return 'rgba(59, 130, 246, 0.5)'; // Blue
                }),
                borderColor: formattedMetas.map(meta => {
                    if (meta.isSuperMeta) return 'rgb(147, 51, 234)';
                    if (meta.isDesafio) return 'rgb(245, 158, 11)';
                    if (meta.isCompleted) return 'rgb(34, 197, 94)';
                    return 'rgb(59, 130, 246)';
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
