import prisma from '../db/db.js';
import { centsToMoneyBRL } from './moneytocents.service.js';

/**
 * Dashboard Stores Service
 * Handles store performance data
 */
export class DashboardStoresService {
    
    /**
     * Get store performance data with real calculations
     */
    static async getStorePerformance(startDate, endDate, limit = 10) {
        console.log('Getting store performance for period:', { startDate, endDate });
        
        // Ensure connection
        await prisma.$connect();
        
        // Get active stores
        const stores = await prisma.loja.findMany({
            where: { ativo: true },
            take: limit,
            select: {
                id: true,
                nome: true,
                codigo: true,
                cidade: true,
                estado: true
            },
            orderBy: { nome: 'asc' }
        });

        // Get metas for the same period to associate with stores
        const selectedYear = startDate.getFullYear();
        const selectedMonth = startDate.getMonth() + 1;
        const isYearFilter = (endDate.getFullYear() === startDate.getFullYear()) && 
                           (endDate.getMonth() - startDate.getMonth() >= 10);

        let metasWhere;
        if (isYearFilter) {
            metasWhere = {
                ativo: true,
                AND: [
                    { ano_inicial: { lte: selectedYear } },
                    { ano_final: { gte: selectedYear } }
                ]
            };
        } else {
            metasWhere = {
                ativo: true,
                AND: [
                    { mes_inicial: { lte: selectedMonth } },
                    { mes_final: { gte: selectedMonth } },
                    { ano_inicial: { lte: selectedYear } },
                    { ano_final: { gte: selectedYear } }
                ]
            };
        }

        const metas = await prisma.meta.findMany({
            where: metasWhere,
            include: {
                loja_campanha: {
                    include: {
                        loja: true
                    }
                }
            }
        });

        console.log(`Found ${metas.length} metas for period (${isYearFilter ? 'year' : 'month'} filter)`);

        // Create a map of loja_id to metas (can have multiple metas per store)
        const metasByLoja = new Map();
        metas.forEach(meta => {
            if (meta.loja_campanha?.loja_id) {
                if (!metasByLoja.has(meta.loja_campanha.loja_id)) {
                    metasByLoja.set(meta.loja_campanha.loja_id, []);
                }
                metasByLoja.get(meta.loja_campanha.loja_id).push(meta);
            }
        });

        // Calculate performance for each store in parallel
        const storePerformancePromises = stores.map(async (store) => {
            let storeRevenue = { _sum: { valor: 0 } };
            let storeExpenses = { _sum: { valor: 0 } };
            
            try {
                [storeRevenue, storeExpenses] = await Promise.all([
                    prisma.registro_caixa.aggregate({
                        where: {
                            loja_id: store.id,
                            data: { gte: startDate, lte: endDate }
                        },
                        _sum: { valor: true }
                    }).catch(error => {
                        console.warn(`Warning: Failed to get revenue for store ${store.nome}:`, error.message);
                        return { _sum: { valor: 0 } };
                    }),
                    prisma.registro_despesa.aggregate({
                        where: {
                            loja_id: store.id,
                            data: { gte: startDate, lte: endDate }
                        },
                        _sum: { valor: true }
                    }).catch(error => {
                        console.warn(`Warning: Failed to get expenses for store ${store.nome}:`, error.message);
                        return { _sum: { valor: 0 } };
                    })
                ]);
            } catch (error) {
                console.warn(`Warning: Failed to get data for store ${store.nome}:`, error.message);
            }

            const revenue = Number(storeRevenue._sum.valor || 0);
            const expenses = Number(storeExpenses._sum.valor || 0);
            const profit = revenue - expenses;
            const profitMargin = revenue > 0 ? (profit / revenue) * 100 : 0;

            // Get metas for this store
            const storeMetas = metasByLoja.get(store.id) || [];
            const metaCount = storeMetas.length;
            const completedMetaCount = storeMetas.filter(meta => {
                const achievement = meta.valor > 0 ? (meta.valor_realizado / Number(meta.valor)) * 100 : 0;
                return achievement >= 100;
            }).length;

            console.log(`Store ${store.nome} has ${metaCount} metas, ${completedMetaCount} completed`);

            return {
                id: store.id,
                name: store.nome,
                code: store.codigo,
                city: store.cidade,
                state: store.estado,
                revenue: {
                    total: revenue,
                    formatted: centsToMoneyBRL(revenue),
                    raw: revenue / 100
                },
                expenses: {
                    total: expenses,
                    formatted: centsToMoneyBRL(expenses),
                    raw: expenses / 100
                },
                profit: {
                    total: profit,
                    formatted: centsToMoneyBRL(profit),
                    raw: profit / 100
                },
                profitMargin: Math.round(profitMargin * 100) / 100,
                metaCount,
                completedMetaCount
            };
        });

        return await Promise.all(storePerformancePromises);
    }

    /**
     * Get store performance for specific store with detailed breakdown
     */
    static async getDetailedStorePerformance(storeId, startDate, endDate) {
        console.log('Getting detailed performance for store:', { storeId, startDate, endDate });
        
        const store = await prisma.loja.findUnique({
            where: { id: storeId },
            include: {
                loja_campanha: {
                    include: {
                        campanha: true
                    }
                }
            }
        });

        if (!store) {
            throw new Error('Store not found');
        }

        console.log('Store found:', store.nome);

        // Get detailed financial data
        const [
            regularRevenue,
            regularExpenses,
            pontoExtraRevenue,
            pontoExtraExpenses,
            vendaCorporativaRevenue,
            vendaCorporativaExpenses
        ] = await Promise.all([
            // Regular revenue
            prisma.registro_caixa.aggregate({
                where: {
                    loja_id: storeId,
                    data: { gte: startDate, lte: endDate }
                },
                _sum: { valor: true },
                _count: true
            }),
            // Regular expenses
            prisma.registro_despesa.aggregate({
                where: {
                    loja_id: storeId,
                    data: { gte: startDate, lte: endDate }
                },
                _sum: { valor: true },
                _count: true
            }),
            // Ponto Extra revenue
            prisma.registro_caixa_ponto_extra.aggregate({
                where: {
                    loja_id: storeId,
                    data: { gte: startDate, lte: endDate }
                },
                _sum: { valor: true },
                _count: true
            }),
            // Ponto Extra expenses
            prisma.registro_despesa_ponto_extra.aggregate({
                where: {
                    loja_id: storeId,
                    data: { gte: startDate, lte: endDate }
                },
                _sum: { valor: true },
                _count: true
            }),
            // Venda Corporativa revenue
            prisma.registro_caixa_venda_corporativa.aggregate({
                where: {
                    loja_id: storeId,
                    data: { gte: startDate, lte: endDate }
                },
                _sum: { valor: true },
                _count: true
            }),
            // Venda Corporativa expenses
            prisma.registro_despesa_venda_corporativa.aggregate({
                where: {
                    loja_id: storeId,
                    data: { gte: startDate, lte: endDate }
                },
                _sum: { valor: true },
                _count: true
            })
        ]);

        // Calculate totals
        const totalRevenue = 
            (regularRevenue._sum.valor || 0) +
            (pontoExtraRevenue._sum.valor || 0) +
            (vendaCorporativaRevenue._sum.valor || 0);

        const totalExpenses = 
            (regularExpenses._sum.valor || 0) +
            (pontoExtraExpenses._sum.valor || 0) +
            (vendaCorporativaExpenses._sum.valor || 0);

        const totalProfit = totalRevenue - totalExpenses;

        console.log('Detailed store calculations:', {
            storeId,
            storeName: store.nome,
            regular: {
                revenue: regularRevenue._sum.valor || 0,
                expenses: regularExpenses._sum.valor || 0
            },
            pontoExtra: {
                revenue: pontoExtraRevenue._sum.valor || 0,
                expenses: pontoExtraExpenses._sum.valor || 0
            },
            vendaCorporativa: {
                revenue: vendaCorporativaRevenue._sum.valor || 0,
                expenses: vendaCorporativaExpenses._sum.valor || 0
            },
            totals: {
                revenue: totalRevenue,
                expenses: totalExpenses,
                profit: totalProfit
            }
        });

        return {
            store: {
                id: store.id,
                name: store.nome,
                code: store.codigo,
                city: store.cidade,
                state: store.estado,
                campaigns: store.loja_campanha.map(lc => lc.campanha.nome)
            },
            performance: {
                regular: {
                    revenue: {
                        total: regularRevenue._sum.valor || 0,
                        formatted: centsToMoneyBRL(regularRevenue._sum.valor || 0),
                        count: regularRevenue._count || 0
                    },
                    expenses: {
                        total: regularExpenses._sum.valor || 0,
                        formatted: centsToMoneyBRL(regularExpenses._sum.valor || 0),
                        count: regularExpenses._count || 0
                    }
                },
                pontoExtra: {
                    revenue: {
                        total: pontoExtraRevenue._sum.valor || 0,
                        formatted: centsToMoneyBRL(pontoExtraRevenue._sum.valor || 0),
                        count: pontoExtraRevenue._count || 0
                    },
                    expenses: {
                        total: pontoExtraExpenses._sum.valor || 0,
                        formatted: centsToMoneyBRL(pontoExtraExpenses._sum.valor || 0),
                        count: pontoExtraExpenses._count || 0
                    }
                },
                vendaCorporativa: {
                    revenue: {
                        total: vendaCorporativaRevenue._sum.valor || 0,
                        formatted: centsToMoneyBRL(vendaCorporativaRevenue._sum.valor || 0),
                        count: vendaCorporativaRevenue._count || 0
                    },
                    expenses: {
                        total: vendaCorporativaExpenses._sum.valor || 0,
                        formatted: centsToMoneyBRL(vendaCorporativaExpenses._sum.valor || 0),
                        count: vendaCorporativaExpenses._count || 0
                    }
                },
                totals: {
                    revenue: {
                        total: totalRevenue,
                        formatted: centsToMoneyBRL(totalRevenue),
                        raw: totalRevenue / 100
                    },
                    expenses: {
                        total: totalExpenses,
                        formatted: centsToMoneyBRL(totalExpenses),
                        raw: totalExpenses / 100
                    },
                    profit: {
                        total: totalProfit,
                        formatted: centsToMoneyBRL(totalProfit),
                        raw: totalProfit / 100
                    },
                    profitMargin: totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0
                }
            }
        };
    }
}
