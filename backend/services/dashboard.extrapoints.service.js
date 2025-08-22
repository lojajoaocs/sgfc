import prisma from '../db/db.js';
import { centsToMoney } from './moneytocents.service.js';

export const getExtraPointsPerformance = async (filters = {}) => {
    try {
        const {
            time_range = 'month',
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            start_date,
            end_date,
            store_id
        } = filters;

        console.log('Getting extra points performance with filters:', filters);
        
        // Ensure connection
        await prisma.$connect();

        // Build date filters
        let dateFilter = {};
        if (time_range === 'custom' && start_date && end_date) {
            dateFilter.data = {
                gte: new Date(start_date),
                lte: new Date(end_date)
            };
        } else if (time_range === 'month') {
            const startOfMonth = new Date(year, month - 1, 1);
            const endOfMonth = new Date(year, month, 0, 23, 59, 59);
            dateFilter.data = {
                gte: startOfMonth,
                lte: endOfMonth
            };
        } else if (time_range === 'year') {
            const startOfYear = new Date(year, 0, 1);
            const endOfYear = new Date(year, 11, 31, 23, 59, 59);
            dateFilter.data = {
                gte: startOfYear,
                lte: endOfYear
            };
        }

        // Build store filter
        let storeFilter = {};
        if (store_id) {
            storeFilter.loja_id = store_id;
        }

        // Get all extra points with their associated store data
        const extraPointsData = await prisma.ponto_extra.findMany({
            where: {
                ativo: true,
                ...storeFilter
            },
            include: {
                loja: {
                    select: {
                        id: true,
                        nome: true,
                        codigo: true
                    }
                },
                registrosCaixasPontosExtras: {
                    where: dateFilter,
                    select: {
                        valor: true,
                        data: true,
                        descricao: true,
                        categoriaPagamento: {
                            select: {
                                nome: true
                            }
                        }
                    }
                },
                registrosDespesasPontosExtras: {
                    where: dateFilter,
                    select: {
                        valor: true,
                        data: true,
                        descricao: true,
                        categoriaDespesa: {
                            select: {
                                nome: true
                            }
                        }
                    }
                }
            },
            orderBy: {
                nome: 'asc'
            }
        });

        console.log(`Found ${extraPointsData.length} extra points`);

        // Handle empty data case
        if (extraPointsData.length === 0) {
            return {
                success: true,
                data: []
            };
        }

        // Process each extra point's performance data
        const processedData = extraPointsData.map(extraPoint => {
            // Calculate revenue from cash registers
            const revenue = extraPoint.registrosCaixasPontosExtras.reduce((total, record) => {
                return total + (record.valor || 0);
            }, 0);

            // Calculate expenses
            const expenses = extraPoint.registrosDespesasPontosExtras.reduce((total, record) => {
                return total + (record.valor || 0);
            }, 0);

            const profit = revenue - expenses;
            const profitMargin = revenue > 0 ? (profit / revenue) * 100 : 0;

            // Group revenue by category
            const revenueByCategory = extraPoint.registrosCaixasPontosExtras.reduce((acc, record) => {
                const category = record.categoriaPagamento?.nome || 'Sem Categoria';
                if (!acc[category]) {
                    acc[category] = 0;
                }
                acc[category] += record.valor || 0;
                return acc;
            }, {});

            // Group expenses by category
            const expensesByCategory = extraPoint.registrosDespesasPontosExtras.reduce((acc, record) => {
                const category = record.categoriaDespesa?.nome || 'Sem Categoria';
                if (!acc[category]) {
                    acc[category] = 0;
                }
                acc[category] += record.valor || 0;
                return acc;
            }, {});

            return {
                id: extraPoint.id,
                name: extraPoint.nome,
                storeName: extraPoint.loja.nome,
                storeCode: extraPoint.loja.codigo,
                storeId: extraPoint.loja.id,
                revenue: {
                    raw: revenue,
                    formatted: centsToMoney(revenue)
                },
                expenses: {
                    raw: expenses,
                    formatted: centsToMoney(expenses)
                },
                profit: {
                    raw: profit,
                    formatted: centsToMoney(profit)
                },
                profitMargin: profitMargin,
                revenueByCategory,
                expensesByCategory,
                revenueCount: extraPoint.registrosCaixasPontosExtras.length,
                expensesCount: extraPoint.registrosDespesasPontosExtras.length
            };
        });

        // Group by store to show store summary and individual extra points
        const storeGroups = processedData.reduce((acc, extraPoint) => {
            const storeId = extraPoint.storeId;
            if (!acc[storeId]) {
                acc[storeId] = {
                    storeId: storeId,
                    storeName: extraPoint.storeName,
                    storeCode: extraPoint.storeCode,
                    extraPoints: [],
                    totalRevenue: 0,
                    totalExpenses: 0,
                    totalProfit: 0
                };
            }

            acc[storeId].extraPoints.push(extraPoint);
            acc[storeId].totalRevenue += extraPoint.revenue.raw;
            acc[storeId].totalExpenses += extraPoint.expenses.raw;
            acc[storeId].totalProfit += extraPoint.profit.raw;

            return acc;
        }, {});

        // Convert to array and calculate final metrics
        const finalData = Object.values(storeGroups).map(group => {
            const totalProfitMargin = group.totalRevenue > 0 ? 
                (group.totalProfit / group.totalRevenue) * 100 : 0;

            return {
                ...group,
                totalRevenue: {
                    raw: group.totalRevenue,
                    formatted: centsToMoney(group.totalRevenue)
                },
                totalExpenses: {
                    raw: group.totalExpenses,
                    formatted: centsToMoney(group.totalExpenses)
                },
                totalProfit: {
                    raw: group.totalProfit,
                    formatted: centsToMoney(group.totalProfit)
                },
                totalProfitMargin: totalProfitMargin,
                extraPointsCount: group.extraPoints.length,
                hasExtraPoints: group.extraPoints.length > 0
            };
        });

        console.log(`Processed ${finalData.length} store groups with extra points performance`);

        return {
            success: true,
            data: finalData
        };

    } catch (error) {
        console.error('Error getting extra points performance:', error);
        return {
            success: false,
            error: 'Erro ao buscar dados de desempenho dos pontos extras',
            details: error.message
        };
    }
};

export const getExtraPointDetails = async (extraPointId, filters = {}) => {
    try {
        const {
            time_range = 'month',
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            start_date,
            end_date
        } = filters;

        console.log('Getting extra point details for:', extraPointId, 'with filters:', filters);

        // Build date filters
        let dateFilter = {};
        if (time_range === 'custom' && start_date && end_date) {
            dateFilter.data = {
                gte: new Date(start_date),
                lte: new Date(end_date)
            };
        } else if (time_range === 'month') {
            const startOfMonth = new Date(year, month - 1, 1);
            const endOfMonth = new Date(year, month, 0, 23, 59, 59);
            dateFilter.data = {
                gte: startOfMonth,
                lte: endOfMonth
            };
        } else if (time_range === 'year') {
            const startOfYear = new Date(year, 0, 1);
            const endOfYear = new Date(year, 11, 31, 23, 59, 59);
            dateFilter.data = {
                gte: startOfYear,
                lte: endOfYear
            };
        }

        // Get detailed data for specific extra point
        const extraPointDetails = await prisma.ponto_extra.findUnique({
            where: {
                id: extraPointId
            },
            include: {
                loja: {
                    select: {
                        nome: true,
                        codigo: true
                    }
                },
                registrosCaixasPontosExtras: {
                    where: dateFilter,
                    include: {
                        categoriaPagamento: {
                            select: {
                                nome: true
                            }
                        }
                    },
                    orderBy: {
                        data: 'desc'
                    }
                },
                registrosDespesasPontosExtras: {
                    where: dateFilter,
                    include: {
                        categoriaDespesa: {
                            select: {
                                nome: true
                            }
                        }
                    },
                    orderBy: {
                        data: 'desc'
                    }
                }
            }
        });

        if (!extraPointDetails) {
            return {
                success: false,
                error: 'Ponto extra não encontrado'
            };
        }

        // Process revenue details by category
        const revenueDetails = Object.entries(
            extraPointDetails.registrosCaixasPontosExtras.reduce((acc, record) => {
                const category = record.categoriaPagamento?.nome || 'Sem Categoria';
                if (!acc[category]) {
                    acc[category] = 0;
                }
                acc[category] += record.valor || 0;
                return acc;
            }, {})
        ).map(([category, amount]) => ({
            category,
            amount: amount
        }));

        // Process expenses details by category
        const expensesDetails = Object.entries(
            extraPointDetails.registrosDespesasPontosExtras.reduce((acc, record) => {
                const category = record.categoriaDespesa?.nome || 'Sem Categoria';
                if (!acc[category]) {
                    acc[category] = 0;
                }
                acc[category] += record.valor || 0;
                return acc;
            }, {})
        ).map(([category, amount]) => ({
            category,
            amount: amount
        }));

        // Get recent activity (latest 5 records)
        const allRecords = [
            ...extraPointDetails.registrosCaixasPontosExtras.map(record => ({
                type: 'revenue',
                description: record.descricao || `Receita - ${record.categoriaPagamento?.nome}`,
                amount: record.valor,
                date: record.data.toLocaleDateString('pt-BR'),
                timestamp: record.data
            })),
            ...extraPointDetails.registrosDespesasPontosExtras.map(record => ({
                type: 'expense',
                description: record.descricao || `Despesa - ${record.categoriaDespesa?.nome}`,
                amount: -(record.valor),
                date: record.data.toLocaleDateString('pt-BR'),
                timestamp: record.data
            }))
        ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 5);

        return {
            success: true,
            data: {
                id: extraPointDetails.id,
                name: extraPointDetails.nome,
                storeName: extraPointDetails.loja.nome,
                storeCode: extraPointDetails.loja.codigo,
                revenueDetails,
                expensesDetails,
                recentActivity: allRecords
            }
        };

    } catch (error) {
        console.error('Error getting extra point details:', error);
        return {
            success: false,
            error: 'Erro ao buscar detalhes do ponto extra',
            details: error.message
        };
    }
};
