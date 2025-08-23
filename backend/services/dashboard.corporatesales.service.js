import prisma from '../db/db.js';
import { centsToMoney } from "./moneyToCents.service.js";

export const getCorporateSalesPerformance = async (filters = {}) => {
    try {
        const {
            time_range = 'month',
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            start_date,
            end_date,
            store_id
        } = filters;

        console.log('Getting corporate sales performance with filters:', filters);
        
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

        // Get all corporate sales with their associated store data
        const corporateSalesData = await prisma.venda_corporativa.findMany({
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
                registrosCaixasVendasCorporativas: {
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
                registrosDespesasVendasCorporativas: {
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

        console.log(`Found ${corporateSalesData.length} corporate sales`);

        // Handle empty data case
        if (corporateSalesData.length === 0) {
            return {
                success: true,
                data: []
            };
        }

        // Process each corporate sale's performance data
        const processedData = corporateSalesData.map(corporateSale => {
            // Calculate revenue from cash registers
            const revenue = corporateSale.registrosCaixasVendasCorporativas.reduce((total, record) => {
                return total + (record.valor || 0);
            }, 0);

            // Calculate expenses
            const expenses = corporateSale.registrosDespesasVendasCorporativas.reduce((total, record) => {
                return total + (record.valor || 0);
            }, 0);

            // Group revenue by category
            const revenueByCategory = corporateSale.registrosCaixasVendasCorporativas.reduce((acc, record) => {
                const category = record.categoriaPagamento?.nome || 'Sem Categoria';
                if (!acc[category]) {
                    acc[category] = 0;
                }
                acc[category] += record.valor || 0;
                return acc;
            }, {});

            // Group expenses by category
            const expensesByCategory = corporateSale.registrosDespesasVendasCorporativas.reduce((acc, record) => {
                const category = record.categoriaDespesa?.nome || 'Sem Categoria';
                if (!acc[category]) {
                    acc[category] = 0;
                }
                acc[category] += record.valor || 0;
                return acc;
            }, {});

            return {
                id: corporateSale.id,
                name: corporateSale.nome,
                storeName: corporateSale.loja.nome,
                storeCode: corporateSale.loja.codigo,
                storeId: corporateSale.loja.id,
                revenue: {
                    raw: revenue,
                    formatted: centsToMoney(revenue)
                },
                expenses: {
                    raw: expenses,
                    formatted: centsToMoney(expenses)
                },
                revenueByCategory,
                expensesByCategory,
                revenueCount: corporateSale.registrosCaixasVendasCorporativas.length,
                expensesCount: corporateSale.registrosDespesasVendasCorporativas.length
            };
        });

        // Group by store to show store summary and individual corporate sales
        const storeGroups = processedData.reduce((acc, corporateSale) => {
            const storeId = corporateSale.storeId;
            if (!acc[storeId]) {
                acc[storeId] = {
                    storeId: storeId,
                    storeName: corporateSale.storeName,
                    storeCode: corporateSale.storeCode,
                    corporateSales: [],
                    totalRevenue: 0,
                    totalExpenses: 0
                };
            }

            acc[storeId].corporateSales.push(corporateSale);
            acc[storeId].totalRevenue += corporateSale.revenue.raw;
            acc[storeId].totalExpenses += corporateSale.expenses.raw;

            return acc;
        }, {});

        // Convert to array and calculate final metrics
        const finalData = Object.values(storeGroups).map(group => {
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
                corporateSalesCount: group.corporateSales.length,
                hasCorporateSales: group.corporateSales.length > 0
            };
        });

        console.log(`Processed ${finalData.length} store groups with corporate sales performance`);

        return {
            success: true,
            data: finalData
        };

    } catch (error) {
        console.error('Error getting corporate sales performance:', error);
        return {
            success: false,
            error: 'Erro ao buscar dados de desempenho das vendas corporativas',
            details: error.message
        };
    }
};

export const getCorporateSaleDetails = async (corporateSaleId, filters = {}) => {
    try {
        const {
            time_range = 'month',
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            start_date,
            end_date
        } = filters;

        console.log('Getting corporate sale details for:', corporateSaleId, 'with filters:', filters);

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

        // Get detailed data for specific corporate sale
        const corporateSaleDetails = await prisma.venda_corporativa.findUnique({
            where: {
                id: corporateSaleId
            },
            include: {
                loja: {
                    select: {
                        nome: true,
                        codigo: true
                    }
                },
                registrosCaixasVendasCorporativas: {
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
                registrosDespesasVendasCorporativas: {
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

        if (!corporateSaleDetails) {
            return {
                success: false,
                error: 'Venda corporativa não encontrada'
            };
        }

        // Process revenue details by category
        const revenueDetails = Object.entries(
            corporateSaleDetails.registrosCaixasVendasCorporativas.reduce((acc, record) => {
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
            corporateSaleDetails.registrosDespesasVendasCorporativas.reduce((acc, record) => {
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
            ...corporateSaleDetails.registrosCaixasVendasCorporativas.map(record => ({
                type: 'revenue',
                description: record.descricao || `Receita - ${record.categoriaPagamento?.nome}`,
                amount: record.valor,
                date: record.data.toLocaleDateString('pt-BR'),
                timestamp: record.data
            })),
            ...corporateSaleDetails.registrosDespesasVendasCorporativas.map(record => ({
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
                id: corporateSaleDetails.id,
                name: corporateSaleDetails.nome,
                storeName: corporateSaleDetails.loja.nome,
                storeCode: corporateSaleDetails.loja.codigo,
                revenueDetails,
                expensesDetails,
                recentActivity: allRecords
            }
        };

    } catch (error) {
        console.error('Error getting corporate sale details:', error);
        return {
            success: false,
            error: 'Erro ao buscar detalhes da venda corporativa',
            details: error.message
        };
    }
};
