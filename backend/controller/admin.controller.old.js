import prisma from '../db/db.js';
import { centsToMoney, centsToMoneyBRL } from '../services/moneytocents.service.js';

/**
 * Get comprehensive dashboard data including summary, charts, and detailed breakdowns
 */
export const getComprehensiveDashboardAdmin = async (req, res, next) => {
    try {
        const {
            time_range = 'month',
            comparison_type = 'year',
            loja_id = null,
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            start_date = null,
            end_date = null,
            include_ponto_extra = true,
            include_venda_corporativa = true
        } = req.body;

        // Calculate date range based on filters
        const { startDate, endDate, comparisonStartDate, comparisonEndDate } =
            calculateDateRange(time_range, comparison_type, year, month, start_date, end_date);

        // Build where clause for queries
        const whereClause = buildWhereClause(loja_id, startDate, endDate, include_ponto_extra, include_venda_corporativa);
        const comparisonWhereClause = buildWhereClause(loja_id, comparisonStartDate, comparisonEndDate, include_ponto_extra, include_venda_corporativa);

        // Fetch data in parallel for better performance
        const [
            revenue,
            expenses,
            comparisonRevenue,
            comparisonExpenses,
            stores,
            users,
            metas,
            recentActivity,
            expenseCategories,
            monthlyData,
            pontoExtras,
            vendasCorporativas
        ] = await Promise.all([
            // Current period revenue
            fetchRevenue(whereClause),

            // Current period expenses
            fetchExpenses(whereClause),

            // Comparison period revenue
            fetchRevenue(comparisonWhereClause),

            // Comparison period expenses
            fetchExpenses(comparisonWhereClause),

            // Store data
            fetchStores(loja_id, startDate, endDate, include_ponto_extra, include_venda_corporativa),

            // User data
            fetchUsers(loja_id),

            // Meta achievement data
            fetchMetas(loja_id, startDate, endDate),

            // Recent activity
            fetchRecentActivity(loja_id, 10),

            // Expense categories
            fetchExpenseCategories(whereClause),

            // Monthly data for charts
            fetchMonthlyData(year, loja_id, include_ponto_extra, include_venda_corporativa),

            // Ponto Extra data
            fetchPontoExtras(loja_id, startDate, endDate),

            // Venda Corporativa data
            fetchVendasCorporativas(loja_id, startDate, endDate)
        ]);

        // Calculate summary metrics
        const profit = revenue.total - expenses.total;
        const comparisonProfit = comparisonRevenue.total - comparisonExpenses.total;
        const profitMargin = revenue.total > 0 ? (profit / revenue.total) * 100 : 0;

        // Calculate trends
        const revenueTrend = calculateTrend(revenue.total, comparisonRevenue.total);
        const expensesTrend = calculateTrend(expenses.total, comparisonExpenses.total);
        const profitTrend = calculateTrend(profit, comparisonProfit);

        // Calculate meta statistics
        const metaCount = metas.length;
        const completedMetaCount = metas.filter(meta => meta.isCompleted).length;

        // Calculate ponto extra statistics
        const pontoExtraCount = pontoExtras.length;
        const pontoExtraRevenue = pontoExtras.reduce((sum, pe) => sum + (pe.revenue?.total || 0), 0);
        const pontoExtraExpenses = pontoExtras.reduce((sum, pe) => sum + (pe.expenses?.total || 0), 0);
        const pontoExtraProfit = pontoExtraRevenue - pontoExtraExpenses;

        // Calculate venda corporativa statistics
        const vendaCorporativaCount = vendasCorporativas.length;
        const vendaCorporativaRevenue = vendasCorporativas.reduce((sum, vc) => sum + (vc.revenue?.total || 0), 0);
        const vendaCorporativaExpenses = vendasCorporativas.reduce((sum, vc) => sum + (vc.expenses?.total || 0), 0);
        const vendaCorporativaProfit = vendaCorporativaRevenue - vendaCorporativaExpenses;

        // Prepare chart data
        const charts = prepareChartData(monthlyData, expenseCategories, metas, year);

        // Prepare response object with both complex and simple structures
        const response = {
            summary: {
                // Complex structure
                revenue: {
                    total: revenue.total,
                    formatted: centsToMoney(revenue.total),
                    raw: revenue.total / 100,
                    count: revenue.count
                },
                expenses: {
                    total: expenses.total,
                    formatted: centsToMoney(expenses.total),
                    raw: expenses.total / 100,
                    count: expenses.count
                },
                profit: {
                    total: profit,
                    formatted: centsToMoney(profit),
                    raw: profit / 100
                },
                profitMargin,
                revenueTrend,
                expensesTrend,
                profitTrend,

                // Ponto Extra summary
                pontoExtra: {
                    count: pontoExtraCount,
                    revenue: {
                        total: pontoExtraRevenue,
                        formatted: centsToMoney(pontoExtraRevenue),
                        raw: pontoExtraRevenue / 100
                    },
                    expenses: {
                        total: pontoExtraExpenses,
                        formatted: centsToMoney(pontoExtraExpenses),
                        raw: pontoExtraExpenses / 100
                    },
                    profit: {
                        total: pontoExtraProfit,
                        formatted: centsToMoney(pontoExtraProfit),
                        raw: pontoExtraProfit / 100
                    }
                },

                // Venda Corporativa summary
                vendaCorporativa: {
                    count: vendaCorporativaCount,
                    revenue: {
                        total: vendaCorporativaRevenue,
                        formatted: centsToMoney(vendaCorporativaRevenue),
                        raw: vendaCorporativaRevenue / 100
                    },
                    expenses: {
                        total: vendaCorporativaExpenses,
                        formatted: centsToMoney(vendaCorporativaExpenses),
                        raw: vendaCorporativaExpenses / 100
                    },
                    profit: {
                        total: vendaCorporativaProfit,
                        formatted: centsToMoney(vendaCorporativaProfit),
                        raw: vendaCorporativaProfit / 100
                    }
                },

                // Simple structure for direct use in dashboard cards
                revenueRaw: revenue.total / 100,
                expensesRaw: expenses.total / 100,
                profitRaw: profit / 100,
                revenueCount: revenue.count,
                expensesCount: expenses.count,
                storeCount: stores.length,
                userCount: users.length,
                metaCount,
                completedMetaCount,
                pontoExtraCount,
                vendaCorporativaCount
            },
            stores,
            users,
            metas,
            pontoExtras,
            vendasCorporativas,
            recentActivity,
            charts
        };

        return res.status(200).json(response);
    } catch (error) {
        console.error('Error in getComprehensiveDashboard:', error);
        next(error);
    }
};


/**
 * Get dashboard summary data
 */
export const getDashboardSummaryAdmin = async (req, res, next) => {
    try {
        const {
            time_range = 'month',
            comparison_type = 'year',
            loja_id = null,
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            start_date = null,
            end_date = null,
            include_ponto_extra = true,
            include_venda_corporativa = true
        } = req.body;

        // Calculate date range based on filters
        const { startDate, endDate, comparisonStartDate, comparisonEndDate } =
            calculateDateRange(time_range, comparison_type, year, month, start_date, end_date);

        // Build where clause for queries
        const whereClause = buildWhereClause(loja_id, startDate, endDate, include_ponto_extra, include_venda_corporativa);
        const comparisonWhereClause = buildWhereClause(loja_id, comparisonStartDate, comparisonEndDate, include_ponto_extra, include_venda_corporativa);

        // Fetch data in parallel
        const [
            revenue,
            expenses,
            comparisonRevenue,
            comparisonExpenses,
            monthlyData,
            yearlyComparison,
            monthlyComparison,
            expensesByCategory,
            stores,
            users,
            metas
        ] = await Promise.all([
            fetchRevenue(whereClause),
            fetchExpenses(whereClause),
            fetchRevenue(comparisonWhereClause),
            fetchExpenses(comparisonWhereClause),
            fetchMonthlyData(year, loja_id, include_ponto_extra, include_venda_corporativa),
            fetchYearlyComparison(year, 3, loja_id, include_ponto_extra, include_venda_corporativa),
            fetchMonthlyComparison(year, loja_id, include_ponto_extra, include_venda_corporativa),
            fetchExpenseCategories(whereClause),
            fetchStores(loja_id, startDate, endDate, include_ponto_extra, include_venda_corporativa),
            fetchUsers(loja_id),
            fetchMetas(loja_id, startDate, endDate)
        ]);

        // Calculate summary metrics
        const profit = revenue.total - expenses.total;
        const comparisonProfit = comparisonRevenue.total - comparisonExpenses.total;
        const profitMargin = revenue.total > 0 ? (profit / revenue.total) * 100 : 0;

        // Calculate trends
        const revenueTrend = calculateTrend(revenue.total, comparisonRevenue.total);
        const expenseTrend = calculateTrend(expenses.total, comparisonExpenses.total);
        const profitTrend = calculateTrend(profit, comparisonProfit);

        // Calculate meta statistics
        const metaCount = metas.length;
        const completedMetaCount = metas.filter(meta => meta.isCompleted).length;

        // Prepare response with both raw and formatted data
        const response = {
            summary: {
                // Complex structure with raw and formatted values
                revenue: {
                    raw: revenue.total,
                    formatted: centsToMoney(revenue.total),
                    count: revenue.count
                },
                expenses: {
                    raw: expenses.total,
                    formatted: centsToMoney(expenses.total),
                    count: expenses.count
                },
                profit: {
                    raw: profit,
                    formatted: centsToMoney(profit)
                },
                profitMargin,
                revenueTrend,
                expenseTrend,
                profitTrend,

                // Simple structure for direct use
                revenueRaw: revenue.total / 100, // Convert cents to base currency
                expensesRaw: expenses.total / 100, // Convert cents to base currency
                profitRaw: profit / 100, // Convert cents to base currency
                revenueCount: revenue.count,
                expensesCount: expenses.count,
                storeCount: stores.length,
                userCount: users.length,
                metaCount,
                completedMetaCount
            },
            monthlyData,
            yearlyComparison,
            monthlyComparison,
            expensesByCategory,
            stores,
            users,
            metas
        };

        // Format monetary values for the complex structure
        const formattedResponse = formatMonetaryValues(response);

        // Ensure the simple structure is preserved
        formattedResponse.summary.revenueRaw = response.summary.revenueRaw;
        formattedResponse.summary.expensesRaw = response.summary.expensesRaw;
        formattedResponse.summary.profitRaw = response.summary.profitRaw;
        formattedResponse.summary.revenueCount = response.summary.revenueCount;
        formattedResponse.summary.expensesCount = response.summary.expensesCount;
        formattedResponse.summary.storeCount = response.summary.storeCount;
        formattedResponse.summary.userCount = response.summary.userCount;
        formattedResponse.summary.metaCount = response.summary.metaCount;
        formattedResponse.summary.completedMetaCount = response.summary.completedMetaCount;

        return res.status(200).json(formattedResponse);
    } catch (error) {
        console.error('Error in getDashboardSummary:', error);
        next(error);
    }
};

/**
 * Get detailed store performance data
 */

export const getDetailedStorePerformanceAdmin = async (req, res, next) => {
    try {
        const {
            loja_id,
            time_range = 'month',
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            start_date = null,
            end_date = null,
            include_ponto_extra = true,
            include_venda_corporativa = true
        } = req.body;

        if (!loja_id) {
            return res.status(400).json({ error: "Store ID is required" });
        }

        // Calculate date range
        const { startDate, endDate } =
            calculateDateRange(time_range, 'year', year, month, start_date, end_date);

        // Fetch store details
        const store = await prisma.loja.findUnique({
            where: { id: loja_id },
            include: {
                loja_campanha: true
            }
        });

        if (!store) {
            return res.status(404).json({ error: "Store not found" });
        }

        // Build where clause for store-only data
        const storeWhereClause = buildWhereClause(loja_id, startDate, endDate, false, false);

        // Fetch store-only performance data
        const [
            storeRevenue,
            storeExpenses,
            monthlyPerformance,
            topCategories,
            metas
        ] = await Promise.all([
            fetchRevenue(storeWhereClause),
            fetchExpenses(storeWhereClause),
            fetchMonthlyPerformanceByStore(loja_id, year, 6),
            fetchExpenseCategories(storeWhereClause),
            fetchMetas(loja_id, startDate, endDate)
        ]);

        // Calculate store-only metrics
        const storeProfit = storeRevenue.total - storeExpenses.total;
        const storeProfitMargin = storeRevenue.total > 0 ? (storeProfit / storeRevenue.total) * 100 : 0;

        // Initialize ponto extra and venda corporativa data
        let pontoExtraData = [];
        let vendaCorporativaData = [];
        let pontoExtraRevenue = { total: 0, count: 0, raw: 0, formatted: '0,00' };
        let pontoExtraExpenses = { total: 0, count: 0, raw: 0, formatted: '0,00' };
        let vendaCorporativaRevenue = { total: 0, count: 0, raw: 0, formatted: '0,00' };
        let vendaCorporativaExpenses = { total: 0, count: 0, raw: 0, formatted: '0,00' };

        // Fetch ponto extra data if included
        if (include_ponto_extra) {
            // Get all pontos extras for this store
            const pontosExtras = await prisma.ponto_extra.findMany({
                where: {
                    loja_id: loja_id,
                    ativo: true,
                    data: { lte: endDate },
                    data: { gte: startDate }
                }
            });

            // Fetch performance data for each ponto extra
            pontoExtraData = await Promise.all(pontosExtras.map(async (pe) => {
                const peWhereClause = {
                    ...storeWhereClause,
                    ponto_extra_id: pe.id
                };

                const [peRevenue, peExpenses] = await Promise.all([
                    fetchRevenue(peWhereClause),
                    fetchExpenses(peWhereClause)
                ]);

                // Calculate profit and profit margin
                const profit = peRevenue.total - peExpenses.total;
                const profitMargin = peRevenue.total > 0 ? (profit / peRevenue.total) * 100 : 0;

                return {
                    id: pe.id,
                    name: pe.nome,
                    description: pe.descricao,
                    startDate: pe.data_inicial,
                    endDate: pe.data_final,
                    revenue: {
                        total: peRevenue.total,
                        count: peRevenue.count,
                        raw: peRevenue.total / 100,
                        formatted: centsToMoney(peRevenue.total)
                    },
                    expenses: {
                        total: peExpenses.total,
                        count: peExpenses.count,
                        raw: peExpenses.total / 100,
                        formatted: centsToMoney(peExpenses.total)
                    },
                    profit: {
                        total: profit,
                        raw: profit / 100,
                        formatted: centsToMoney(profit)
                    },
                    profitMargin
                };
            }));

            // Sum up all ponto extra revenue and expenses
            pontoExtraRevenue.total = pontoExtraData.reduce((sum, pe) => sum + pe.revenue.total, 0);
            pontoExtraRevenue.count = pontoExtraData.reduce((sum, pe) => sum + pe.revenue.count, 0);
            pontoExtraRevenue.raw = pontoExtraRevenue.total / 100;
            pontoExtraRevenue.formatted = centsToMoney(pontoExtraRevenue.total);

            pontoExtraExpenses.total = pontoExtraData.reduce((sum, pe) => sum + pe.expenses.total, 0);
            pontoExtraExpenses.count = pontoExtraData.reduce((sum, pe) => sum + pe.expenses.count, 0);
            pontoExtraExpenses.raw = pontoExtraExpenses.total / 100;
            pontoExtraExpenses.formatted = centsToMoney(pontoExtraExpenses.total);
        }

        // Fetch venda corporativa data if included
        if (include_venda_corporativa) {
            // Get all vendas corporativas for this store
            const vendasCorporativas = await prisma.venda_corporativa.findMany({
                where: {
                    loja_id: loja_id,
                    ativo: true,
                    data_inicial: { lte: endDate },
                    data_final: { gte: startDate }
                }
            });

            // Fetch performance data for each venda corporativa
            vendaCorporativaData = await Promise.all(vendasCorporativas.map(async (vc) => {
                const vcWhereClause = {
                    ...storeWhereClause,
                    venda_corporativa_id: vc.id
                };

                const [vcRevenue, vcExpenses] = await Promise.all([
                    fetchRevenue(vcWhereClause),
                    fetchExpenses(vcWhereClause)
                ]);

                // Calculate profit and profit margin
                const profit = vcRevenue.total - vcExpenses.total;
                const profitMargin = vcRevenue.total > 0 ? (profit / vcRevenue.total) * 100 : 0;

                return {
                    id: vc.id,
                    name: vc.nome,
                    description: vc.descricao,
                    startDate: vc.data_inicial,
                    endDate: vc.data_final,
                    revenue: {
                        total: vcRevenue.total,
                        count: vcRevenue.count,
                        raw: vcRevenue.total / 100,
                        formatted: centsToMoney(vcRevenue.total)
                    },
                    expenses: {
                        total: vcExpenses.total,
                        count: vcExpenses.count,
                        raw: vcExpenses.total / 100,
                        formatted: centsToMoney(vcExpenses.total)
                    },
                    profit: {
                        total: profit,
                        raw: profit / 100,
                        formatted: centsToMoney(profit)
                    },
                    profitMargin
                };
            }));

            // Sum up all venda corporativa revenue and expenses
            vendaCorporativaRevenue.total = vendaCorporativaData.reduce((sum, vc) => sum + vc.revenue.total, 0);
            vendaCorporativaRevenue.count = vendaCorporativaData.reduce((sum, vc) => sum + vc.revenue.count, 0);
            vendaCorporativaRevenue.raw = vendaCorporativaRevenue.total / 100;
            vendaCorporativaRevenue.formatted = centsToMoney(vendaCorporativaRevenue.total);

            vendaCorporativaExpenses.total = vendaCorporativaData.reduce((sum, vc) => sum + vc.expenses.total, 0);
            vendaCorporativaExpenses.count = vendaCorporativaData.reduce((sum, vc) => sum + vc.expenses.count, 0);
            vendaCorporativaExpenses.raw = vendaCorporativaExpenses.total / 100;
            vendaCorporativaExpenses.formatted = centsToMoney(vendaCorporativaExpenses.total);
        }

        // Calculate total revenue and expenses (store + ponto extra + venda corporativa)
        const totalRevenue = {
            total: storeRevenue.total + pontoExtraRevenue.total + vendaCorporativaRevenue.total,
            count: storeRevenue.count + pontoExtraRevenue.count + vendaCorporativaRevenue.count,
            raw: (storeRevenue.total + pontoExtraRevenue.total + vendaCorporativaRevenue.total) / 100,
            formatted: centsToMoney(storeRevenue.total + pontoExtraRevenue.total + vendaCorporativaRevenue.total)
        };

        const totalExpenses = {
            total: storeExpenses.total + pontoExtraExpenses.total + vendaCorporativaExpenses.total,
            count: storeExpenses.count + pontoExtraExpenses.count + vendaCorporativaExpenses.count,
            raw: (storeExpenses.total + pontoExtraExpenses.total + vendaCorporativaExpenses.total) / 100,
            formatted: centsToMoney(storeExpenses.total + pontoExtraExpenses.total + vendaCorporativaExpenses.total)
        };

        // Calculate total profit and profit margin
        const totalProfit = totalRevenue.total - totalExpenses.total;
        const totalProfitMargin = totalRevenue.total > 0 ? (totalProfit / totalRevenue.total) * 100 : 0;

        // Prepare response
        const response = {
            id: store.id,
            name: store.nome,
            code: store.codigo,

            // Store-only performance
            storeRevenue: {
                total: storeRevenue.total,
                count: storeRevenue.count,
                raw: storeRevenue.total / 100,
                formatted: centsToMoney(storeRevenue.total)
            },
            storeExpenses: {
                total: storeExpenses.total,
                count: storeExpenses.count,
                raw: storeExpenses.total / 100,
                formatted: centsToMoney(storeExpenses.total)
            },
            storeProfit: {
                total: storeProfit,
                raw: storeProfit / 100,
                formatted: centsToMoney(storeProfit)
            },
            storeProfitMargin,

            // Ponto Extra performance
            pontoExtraRevenue,
            pontoExtraExpenses,
            pontoExtraData,
            pontoExtraCount: pontoExtraData.length,

            // Venda Corporativa performance
            vendaCorporativaRevenue,
            vendaCorporativaExpenses,
            vendaCorporativaData,
            vendaCorporativaCount: vendaCorporativaData.length,

            // Total performance (store + ponto extra + venda corporativa)
            revenue: totalRevenue,
            expenses: totalExpenses,
            profit: {
                total: totalProfit,
                raw: totalProfit / 100,
                formatted: centsToMoney(totalProfit)
            },
            profitMargin: totalProfitMargin,

            // Additional data
            monthlyPerformance,
            topCategories,
            metas
        };

        return res.status(200).json(response);
    } catch (error) {
        console.error('Error in getDetailedStorePerformance:', error);
        next(error);
    }
};

/**
 * Get ponto extra performance data
 */
export const getPontoExtraPerformanceAdmin = async (req, res, next) => {
    try {
        const {
            ponto_extra_id,
            loja_id = null,
            time_range = 'month',
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            start_date = null,
            end_date = null
        } = req.body;

        if (!ponto_extra_id) {
            return res.status(400).json({ error: "Ponto Extra ID is required" });
        }

        // Calculate date range
        const { startDate, endDate } =
            calculateDateRange(time_range, 'year', year, month, start_date, end_date);

        // Fetch ponto extra details
        const pontoExtra = await prisma.ponto_extra.findUnique({
            where: { id: ponto_extra_id },
            include: {
                lojas: true
            }
        });

        if (!pontoExtra) {
            return res.status(404).json({ error: "Ponto Extra not found" });
        }

        // Build where clause
        const whereClause = {
            ponto_extra_id,
            data: {
                gte: startDate,
                lte: endDate
            }
        };

        // Add loja filter if specified
        if (loja_id) {
            whereClause.loja_id = loja_id;
        }

        // Fetch performance data
        const [
            revenue,
            expenses,
            monthlyPerformance,
            storeBreakdown,
            userPerformance
        ] = await Promise.all([
            fetchPontoExtraRevenue(whereClause),
            fetchPontoExtraExpenses(whereClause),
            fetchMonthlyPerformanceByPontoExtra(ponto_extra_id, loja_id, year, 6),
            fetchStoreBreakdownByPontoExtra(ponto_extra_id, startDate, endDate),
            fetchUserPerformanceByPontoExtra(ponto_extra_id, loja_id, startDate, endDate, 5)
        ]);

        // Calculate metrics
        const profit = revenue.total - expenses.total;
        const profitMargin = revenue.total > 0 ? (profit / revenue.total) * 100 : 0;

        // Prepare response
        const response = {
            pontoExtra: {
                id: pontoExtra.id,
                name: pontoExtra.nome,
                description: pontoExtra.descricao,
                storeCount: pontoExtra.lojas.length
            },
            summary: {
                revenue,
                expenses,
                profit,
                profitMargin
            },
            monthlyPerformance,
            storeBreakdown,
            userPerformance
        };

        const formattedResponse = formatMonetaryValues(response);

        return res.status(200).json(formattedResponse);
    } catch (error) {
        console.error('Error in getPontoExtraPerformance:', error);
        next(error);
    }
};

/**
 * Get venda corporativa performance data
 */
export const getVendaCorporativaPerformanceAdmin = async (req, res, next) => {
    try {
        const {
            venda_corporativa_id,
            loja_id = null,
            time_range = 'month',
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            start_date = null,
            end_date = null
        } = req.body;

        if (!venda_corporativa_id) {
            return res.status(400).json({ error: "Venda Corporativa ID is required" });
        }
        // Calculate date range
        const { startDate, endDate } =
            calculateDateRange(time_range, 'year', year, month, start_date, end_date);

        // Fetch venda corporativa details
        const vendaCorporativa = await prisma.venda_corporativa.findUnique({
            where: { id: venda_corporativa_id },
            include: {
                lojas: true
            }
        });

        if (!vendaCorporativa) {
            return res.status(404).json({ error: "Venda Corporativa not found" });
        }

        // Build where clause
        const whereClause = {
            venda_corporativa_id,
            data: {
                gte: startDate,
                lte: endDate
            }
        };

        // Add loja filter if specified
        if (loja_id) {
            whereClause.loja_id = loja_id;
        }

        // Fetch performance data
        const [
            revenue,
            expenses,
            monthlyPerformance,
            storeBreakdown,
            userPerformance
        ] = await Promise.all([
            fetchVendaCorporativaRevenue(whereClause),
            fetchVendaCorporativaExpenses(whereClause),
            fetchMonthlyPerformanceByVendaCorporativa(venda_corporativa_id, loja_id, year, 6),
            fetchStoreBreakdownByVendaCorporativa(venda_corporativa_id, startDate, endDate),
            fetchUserPerformanceByVendaCorporativa(venda_corporativa_id, loja_id, startDate, endDate, 5)
        ]);

        // Calculate metrics
        const profit = revenue.total - expenses.total;
        const profitMargin = revenue.total > 0 ? (profit / revenue.total) * 100 : 0;

        // Prepare response
        const response = {
            vendaCorporativa: {
                id: vendaCorporativa.id,
                name: vendaCorporativa.nome,
                description: vendaCorporativa.descricao,
                storeCount: vendaCorporativa.lojas.length
            },
            summary: {
                revenue,
                expenses,
                profit,
                profitMargin
            },
            monthlyPerformance,
            storeBreakdown,
            userPerformance
        };

        const formattedResponse = formatMonetaryValues(response);

        return res.status(200).json(formattedResponse);
    } catch (error) {
        console.error('Error in getVendaCorporativaPerformance:', error);
        next(error);
    }
};

/**
 * Get meta achievement data
 */

export const getMetaAchievementAdmin = async (req, res, next) => {
    try {
        const {
            loja_id = null,
            time_range = 'month',
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            start_date = null,
            end_date = null,
            include_individual = true
        } = req.body;

        // Calculate date range
        const { startDate, endDate } =
            calculateDateRange(time_range, 'year', year, month, start_date, end_date);

        // Fetch metas data
        const metas = await fetchMetasWithAchievement(loja_id, startDate, endDate);

        // Fetch individual metas if requested
        let individualMetas = [];
        if (include_individual) {
            individualMetas = await fetchIndividualMetasWithAchievement(loja_id, startDate, endDate);
        }

        // Calculate summary statistics
        const totalMetas = metas.length;
        const completedMetas = metas.filter(meta => meta.isCompleted).length;
        const superMetasCount = metas.filter(meta => meta.isSuperMeta).length;
        const desafioCount = metas.filter(meta => meta.isDesafio && !meta.isSuperMeta).length;
        const completionRate = totalMetas > 0 ? (completedMetas / totalMetas) * 100 : 0;

        // Group metas by store
        const storeBreakdown = metas.reduce((acc, meta) => {
            const storeId = meta.loja_id;
            const storeName = meta.store || meta.loja?.nome || 'Unknown Store';

            if (!acc[storeId]) {
                acc[storeId] = {
                    id: storeId,
                    name: storeName,
                    totalMetas: 0,
                    completedMetas: 0,
                    superMetas: 0,
                    desafios: 0,
                    completionRate: 0,
                    totalTarget: 0,
                    totalAchieved: 0
                };
            }

            acc[storeId].totalMetas++;
            if (meta.isCompleted) acc[storeId].completedMetas++;
            if (meta.isSuperMeta) acc[storeId].superMetas++;
            if (meta.isDesafio && !meta.isSuperMeta) acc[storeId].desafios++;

            // Use target and achieved values correctly
            const targetValue = meta.target?.raw || meta.valor || 0;
            const achievedValue = meta.achieved?.raw || meta.valor_realizado || 0;

            acc[storeId].totalTarget += targetValue;
            acc[storeId].totalAchieved += achievedValue;

            return acc;
        }, {});

        // Calculate completion rates for each store
        Object.values(storeBreakdown).forEach(store => {
            store.completionRate = store.totalMetas > 0 ? (store.completedMetas / store.totalMetas) * 100 : 0;
        });

        // Create a proper chart data structure using percentages
        const metaAchievementChart = {
            labels: metas.slice(0, 5).map(meta => meta.name || meta.nome),
            datasets: [
                {
                    label: 'Progresso (%)',
                    data: metas.slice(0, 5).map(meta => meta.achievementPercentage || 0),
                    backgroundColor: metas.slice(0, 5).map(meta =>
                        meta.isCompleted ? 'rgba(75, 192, 192, 0.6)' : 'rgba(255, 206, 86, 0.6)'
                    ),
                    borderColor: metas.slice(0, 5).map(meta =>
                        meta.isCompleted ? 'rgba(75, 192, 192, 1)' : 'rgba(255, 206, 86, 1)'
                    ),
                    borderWidth: 1
                }
            ]
        };

        // Also create a chart with raw and formatted values for consistency
        const metaRawChart = {
            labels: metas.slice(0, 5).map(meta => meta.name || meta.nome),
            datasets: [
                {
                    label: 'Meta',
                    // Use raw values for consistency with other charts
                    data: metas.slice(0, 5).map(meta => {
                        const targetValue = meta.target?.raw || meta.valor || 0;
                        return targetValue / 100; // Convert cents to base currency
                    }),
                    backgroundColor: 'rgba(54, 162, 235, 0.2)',
                    borderColor: 'rgba(54, 162, 235, 1)',
                    borderWidth: 1
                },
                {
                    label: 'Realizado',
                    // Use raw values for consistency with other charts
                    data: metas.slice(0, 5).map(meta => {
                        const achievedValue = meta.achieved?.raw || meta.valor_realizado || 0;
                        return achievedValue / 100; // Convert cents to base currency
                    }),
                    backgroundColor: 'rgba(75, 192, 192, 0.2)',
                    borderColor: 'rgba(75, 192, 192, 1)',
                    borderWidth: 1
                }
            ]
        };

        // Prepare response
        const response = {
            summary: {
                totalMetas,
                completedMetas,
                superMetasCount,
                desafioCount,
                completionRate
            },
            metas,
            individualMetas,
            storeBreakdown: Object.values(storeBreakdown),
            charts: {
                metaAchievement: metaAchievementChart,
                metaRawValues: metaRawChart
            }
        };

        // Format monetary values but preserve the chart data structure
        const formattedResponse = formatMonetaryValues(response);

        // Ensure the metaAchievement chart is not modified by formatMonetaryValues
        formattedResponse.charts.metaAchievement = metaAchievementChart;

        return res.status(200).json(formattedResponse);
    } catch (error) {
        console.error('Error in getMetaAchievement:', error);
        next(error);
    }
};


/**
 * Get expense analysis data
 */
export const getExpenseAnalysisAdmin = async (req, res, next) => {
    try {
        const {
            loja_id = null,
            time_range = 'month',
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            start_date = null,
            end_date = null,
            include_ponto_extra = true,
            include_venda_corporativa = true,
            group_by = 'category' // category, store, month
        } = req.body;

        // Calculate date range
        const { startDate, endDate, comparisonStartDate, comparisonEndDate } =
            calculateDateRange(time_range, 'year', year, month, start_date, end_date);

        // Build where clauses
        const whereClause = buildWhereClause(loja_id, startDate, endDate, include_ponto_extra, include_venda_corporativa);
        const comparisonWhereClause = buildWhereClause(loja_id, comparisonStartDate, comparisonEndDate, include_ponto_extra, include_venda_corporativa);

        // Fetch expense data
        const [
            currentExpenses,
            comparisonExpenses,
            expensesByCategory,
            expensesByStore,
            expensesByMonth,
            topExpenses
        ] = await Promise.all([
            fetchExpenses(whereClause),
            fetchExpenses(comparisonWhereClause),
            fetchExpensesByCategory(whereClause),
            fetchExpensesByStore(whereClause),
            fetchExpensesByMonth(year, loja_id, include_ponto_extra, include_venda_corporativa),
            fetchTopExpenses(whereClause, 10)
        ]);

        // Calculate trend
        const expenseTrend = calculateTrend(currentExpenses.total, comparisonExpenses.total);

        // Prepare grouped data based on group_by parameter
        let groupedData;
        switch (group_by) {
            case 'store':
                groupedData = expensesByStore;
                break;
            case 'month':
                groupedData = expensesByMonth;
                break;
            case 'category':
            default:
                groupedData = expensesByCategory;
                break;
        }

        // Prepare response
        const response = {
            summary: {
                currentPeriod: currentExpenses,
                previousPeriod: comparisonExpenses,
                trend: expenseTrend
            },
            groupedData,
            byCategory: expensesByCategory,
            byStore: expensesByStore,
            byMonth: expensesByMonth,
            topExpenses
        };

        const formattedResponse = formatMonetaryValues(response);

        return res.status(200).json(formattedResponse);
    } catch (error) {
        console.error('Error in getExpenseAnalysis:', error);
        next(error);
    }
};

/**
 * Get revenue analysis data
 */
export const getRevenueAnalysisAdmin = async (req, res, next) => {
    try {
        const {
            loja_id = null,
            time_range = 'month',
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            start_date = null,
            end_date = null,
            include_ponto_extra = true,
            include_venda_corporativa = true,
            group_by = 'category' // category, store, month
        } = req.body;

        // Calculate date range
        const { startDate, endDate, comparisonStartDate, comparisonEndDate } =
            calculateDateRange(time_range, 'year', year, month, start_date, end_date);

        // Build where clauses
        const whereClause = buildWhereClause(loja_id, startDate, endDate, include_ponto_extra, include_venda_corporativa);
        const comparisonWhereClause = buildWhereClause(loja_id, comparisonStartDate, comparisonEndDate, include_ponto_extra, include_venda_corporativa);

        // Fetch revenue data
        const [
            currentRevenue,
            comparisonRevenue,
            revenueByCategory,
            revenueByStore,
            revenueByMonth,
            topRevenues
        ] = await Promise.all([
            fetchRevenue(whereClause),
            fetchRevenue(comparisonWhereClause),
            fetchRevenueByCategory(whereClause),
            fetchRevenueByStore(whereClause),
            fetchRevenueByMonth(year, loja_id, include_ponto_extra, include_venda_corporativa),
            fetchTopRevenues(whereClause, 10)
        ]);

        // Calculate trend
        const revenueTrend = calculateTrend(currentRevenue.total, comparisonRevenue.total);

        // Prepare grouped data based on group_by parameter
        let groupedData;
        switch (group_by) {
            case 'store':
                groupedData = revenueByStore;
                break;
            case 'month':
                groupedData = revenueByMonth;
                break;
            case 'category':
            default:
                groupedData = revenueByCategory;
                break;
        }

        // Prepare response
        const response = {
            summary: {
                currentPeriod: currentRevenue,
                previousPeriod: comparisonRevenue,
                trend: revenueTrend
            },
            groupedData,
            byCategory: revenueByCategory,
            byStore: revenueByStore,
            byMonth: revenueByMonth,
            topRevenues
        };

        const formattedResponse = formatMonetaryValues(response);

        return res.status(200).json(formattedResponse);
    } catch (error) {
        console.error('Error in getRevenueAnalysis:', error);
        next(error);
    }
};

/**
 * Get user performance data
 */
export const getUserPerformanceAdmin = async (req, res, next) => {
    try {
        const {
            user_id,
            loja_id = null,
            time_range = 'month',
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            start_date = null,
            end_date = null,
            include_ponto_extra = true,
            include_venda_corporativa = true
        } = req.body;

        if (!user_id) {
            return res.status(400).json({ error: "User ID is required" });
        }

        // Calculate date range
        const { startDate, endDate } =
            calculateDateRange(time_range, 'year', year, month, start_date, end_date);

        // Fetch user details
        const user = await prisma.user.findUnique({
            where: { id: user_id },
            include: {
                colaboradores: {
                    include: {
                        loja: true,
                        funcao: true
                    }
                },
                metasIndividuais: {
                    include: {
                        meta: true
                    }
                }
            }
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        // Build where clause for user
        const userWhereClause = {
            usuario_id: user_id,
            data: {
                gte: startDate,
                lte: endDate
            }
        };

        // Add loja filter if specified
        if (loja_id) {
            userWhereClause.loja_id = loja_id;
        }

        // Fetch performance data
        const [
            revenue,
            expenses,
            metaAchievement,
            monthlyPerformance,
            storeBreakdown,
            pontoExtraPerformance,
            vendaCorporativaPerformance
        ] = await Promise.all([
            fetchUserRevenue(userWhereClause),
            fetchUserExpenses(userWhereClause),
            fetchUserMetaAchievement(user_id, startDate, endDate),
            fetchMonthlyPerformanceByUser(user_id, loja_id, year, 6),
            fetchStoreBreakdownByUser(user_id, startDate, endDate),
            include_ponto_extra ? fetchUserPontoExtraPerformance(user_id, startDate, endDate) : Promise.resolve([]),
            include_venda_corporativa ? fetchUserVendaCorporativaPerformance(user_id, startDate, endDate) : Promise.resolve([])
        ]);

        // Calculate metrics
        const profit = revenue.total - expenses.total;
        const profitMargin = revenue.total > 0 ? (profit / revenue.total) * 100 : 0;

        // Prepare response
        const response = {
            usuario: {
                id: user.id,
                username: user.username,
                fullName: user.fullName,
                email: user.email,
                profile_img: user.profile_img,
                stores: user.colaboradores.map(col => ({
                    id: col.loja.id,
                    name: col.loja.nome,
                    role: col.funcao.nome
                }))
            },
            summary: {
                revenue,
                expenses,
                profit,
                profitMargin
            },
            metaAchievement,
            monthlyPerformance,
            storeBreakdown,
            pontoExtraPerformance,
            vendaCorporativaPerformance
        };

        const formattedResponse = formatMonetaryValues(response);

        return res.status(200).json(formattedResponse);
    } catch (error) {
        console.error('Error in getUserPerformance:', error);
        next(error);
    }
};

/**
 * Get store performance data
 */
export const getStorePerformanceAdmin = async (req, res, next) => {
    try {
        const {
            time_range = 'month',
            comparison_type = 'year',
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            start_date = null,
            end_date = null,
            include_ponto_extra = true,
            include_venda_corporativa = true
        } = req.body;

        // Calculate date range
        const { startDate, endDate, comparisonStartDate, comparisonEndDate } =
            calculateDateRange(time_range, comparison_type, year, month, start_date, end_date);

        // Fetch all stores
        const stores = await prisma.loja.findMany({
            where: {
                ativo: true
            },
            include: {
                loja_campanha: true
            }
        });

        // Prepare store performance data
        const storePerformanceData = await Promise.all(
            stores.map(async (store) => {
                // Build where clauses for this store
                const storeWhereClause = buildWhereClause(store.id, startDate, endDate, include_ponto_extra, include_venda_corporativa);
                const comparisonStoreWhereClause = buildWhereClause(store.id, comparisonStartDate, comparisonEndDate, include_ponto_extra, include_venda_corporativa);

                // Fetch store performance data
                const [
                    revenue,
                    expenses,
                    comparisonRevenue,
                    comparisonExpenses,
                    metaAchievement
                ] = await Promise.all([
                    fetchRevenue(storeWhereClause),
                    fetchExpenses(storeWhereClause),
                    fetchRevenue(comparisonStoreWhereClause),
                    fetchExpenses(comparisonStoreWhereClause),
                    fetchMetasByStore(store.id, startDate, endDate)
                ]);

                // Calculate metrics
                const profit = revenue.total - expenses.total;
                const comparisonProfit = comparisonRevenue.total - comparisonExpenses.total;
                const profitMargin = revenue.total > 0 ? (profit / revenue.total) * 100 : 0;

                // Calculate trends
                const revenueTrend = calculateTrend(revenue.total, comparisonRevenue.total);
                const expenseTrend = calculateTrend(expenses.total, comparisonExpenses.total);
                const profitTrend = calculateTrend(profit, comparisonProfit);

                // Calculate meta statistics
                const totalMetas = metaAchievement.length;
                const completedMetas = metaAchievement.filter(meta => meta.isCompleted).length;
                const metaCompletionRate = totalMetas > 0 ? (completedMetas / totalMetas) * 100 : 0;

                return {
                    id: store.id,
                    name: store.nome,
                    code: store.codigo,
                    address: store.endereco,
                    campaignCount: store.campanhas.length,
                    revenue: revenue.total,
                    expenses: expenses.total,
                    profit,
                    profitMargin,
                    revenueTrend,
                    expenseTrend,
                    profitTrend,
                    metaCount: totalMetas,
                    completedMetaCount: completedMetas,
                    metaCompletionRate
                };
            })
        );

        // Sort stores by profit (highest first)
        storePerformanceData.sort((a, b) => b.profit - a.profit);

        const formattedResponse = formatMonetaryValues(storePerformanceData);

        return res.status(200).json(formattedResponse);
    } catch (error) {
        console.error('Error in getStorePerformance:', error);
        next(error);
    }
};

// =============== HELPER FUNCTIONS ===============

/**
 * Build where clause for queries based on filters
 */
const buildWhereClause = (loja_id, startDate, endDate, include_ponto_extra, include_venda_corporativa, entityType = null) => {
    const whereClause = {
        data: {
            gte: startDate,
            lte: endDate
        }
    };

    // Add loja filter if specified
    if (loja_id) {
        // Special case for registroDespesa which uses lojaId instead of loja_id
        if (entityType === 'registroDespesa') {
            whereClause.lojaId = loja_id;
        } else {
            whereClause.loja_id = loja_id;
        }
    }

    if (entityType === 'registroCaixa' || 
        entityType === 'registroCaixaPontoExtra' || 
        entityType === 'registroCaixaVendaCorporativa') {
        whereClause.sistema = false;
    }

    /* if (entityType === 'registroCaixa') {
        whereClause.sistema = false;
    }

    if (entityType === 'registroCaixaPontoExtra') {
        whereClause.sistema = false;
    }

    if (entityType === 'registroCaixaVendaCorporativa') {
        whereClause.sistema = false;
    }
 */
    // For ponto extra and venda corporativa filtering
    if (!include_ponto_extra) {
        whereClause.ponto_extra_id = null;
    }

    if (!include_venda_corporativa) {
        whereClause.venda_corporativa_id = null;
    }

    return whereClause;
};

/**
 * Calculate trend percentage between current and previous values
 */
const calculateTrend = (current, previous) => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
};

/**
 * Fetch revenue data
 */
const fetchRevenue = async (whereClause) => {
    const caixaWhereClause = { ...whereClause };
    caixaWhereClause.sistema = false;

    const registrosCaixa = await prisma.registro_caixa.findMany({
        where: caixaWhereClause,
        include: {
            loja: true,
            categoriaPagamento: true,
            tipoPagamento: true
        }
    });

    const total = registrosCaixa.reduce((sum, registro) => sum + Number(registro.valor), 0);
    const count = registrosCaixa.length;

    return {
        total,
        count,
        registros: registrosCaixa,
        // Add formatted values
        formatted: centsToMoney(total),
        // Add base currency value (not in cents)
        raw: total / 100
    };
};

/**
 * Fetch expenses data
 */
const fetchExpenses = async (whereClause) => {
    const registroDespesaWhereClause = { ...whereClause };

    if (registroDespesaWhereClause.loja_id) {
        registroDespesaWhereClause.lojaId = registroDespesaWhereClause.loja_id;
        delete registroDespesaWhereClause.loja_id;
    }

    const registrosDespesa = await prisma.registro_despesa.findMany({
        where: registroDespesaWhereClause,
        include: {
            loja: true,
            categoriaDespesa: true,
            tipoDespesa: true
        }
    });

    const total = registrosDespesa.reduce((sum, registro) => sum + Number(registro.valor), 0);
    const count = registrosDespesa.length;

    return {
        total,
        count,
        registros: registrosDespesa,
        // Add formatted values
        formatted: centsToMoney(total),
        // Add base currency value (not in cents)
        raw: total / 100
    };
};

/**
 * Fetch stores data with performance metrics
 */
const fetchStores = async (loja_id, startDate, endDate, include_ponto_extra, include_venda_corporativa) => {
    // Build store query
    const storeQuery = {
        where: {
            ativo: true
        },
        include: {
            campanhas: true
        }
    };

    // Add loja filter if specified
    if (loja_id) {
        storeQuery.where.id = loja_id;
    }

    const stores = await prisma.loja.findMany(storeQuery);

    // Fetch detailed performance data for each store
    const storesWithPerformance = await Promise.all(stores.map(async (store) => {
        // Base store where clause
        const storeWhereClause = buildWhereClause(store.id, startDate, endDate, false, false);

        // Fetch store revenue and expenses
        const [storeRevenue, storeExpenses] = await Promise.all([
            fetchRevenue(storeWhereClause),
            fetchExpenses(storeWhereClause)
        ]);

        // Initialize ponto extra and venda corporativa data
        let pontoExtraData = [];
        let vendaCorporativaData = [];
        let pontoExtraRevenue = { total: 0, count: 0, raw: 0, formatted: '0,00' };
        let pontoExtraExpenses = { total: 0, count: 0, raw: 0, formatted: '0,00' };
        let vendaCorporativaRevenue = { total: 0, count: 0, raw: 0, formatted: '0,00' };
        let vendaCorporativaExpenses = { total: 0, count: 0, raw: 0, formatted: '0,00' };

        // Fetch ponto extra data if included
        if (include_ponto_extra) {
            // Get all pontos extras for this store
            const pontosExtras = await prisma.pontoExtra.findMany({
                where: {
                    loja_id: store.id,
                    ativo: true,
                    data_inicial: { lte: endDate },
                    data_final: { gte: startDate }
                }
            });

            // Fetch performance data for each ponto extra
            pontoExtraData = await Promise.all(pontosExtras.map(async (pe) => {
                const peWhereClause = {
                    ...storeWhereClause,
                    ponto_extra_id: pe.id
                };

                const [peRevenue, peExpenses] = await Promise.all([
                    fetchRevenue(peWhereClause),
                    fetchExpenses(peWhereClause)
                ]);

                // Calculate profit and profit margin
                const profit = peRevenue.total - peExpenses.total;
                const profitMargin = peRevenue.total > 0 ? (profit / peRevenue.total) * 100 : 0;

                return {
                    id: pe.id,
                    name: pe.nome,
                    description: pe.descricao,
                    startDate: pe.data_inicial,
                    endDate: pe.data_final,
                    revenue: peRevenue,
                    expenses: peExpenses,
                    profit: {
                        total: profit,
                        formatted: centsToMoney(profit),
                        raw: profit / 100
                    },
                    profitMargin
                };
            }));

            // Sum up all ponto extra revenue and expenses
            pontoExtraRevenue.total = pontoExtraData.reduce((sum, pe) => sum + pe.revenue.total, 0);
            pontoExtraRevenue.count = pontoExtraData.reduce((sum, pe) => sum + pe.revenue.count, 0);
            pontoExtraRevenue.raw = pontoExtraRevenue.total / 100;
            pontoExtraRevenue.formatted = centsToMoney(pontoExtraRevenue.total);

            pontoExtraExpenses.total = pontoExtraData.reduce((sum, pe) => sum + pe.expenses.total, 0);
            pontoExtraExpenses.count = pontoExtraData.reduce((sum, pe) => sum + pe.expenses.count, 0);
            pontoExtraExpenses.raw = pontoExtraExpenses.total / 100;
            pontoExtraExpenses.formatted = centsToMoney(pontoExtraExpenses.total);
        }

        // Fetch venda corporativa data if included
        if (include_venda_corporativa) {
            // Get all vendas corporativas for this store
            const vendasCorporativas = await prisma.vendaCorporativa.findMany({
                where: {
                    loja_id: store.id,
                    ativo: true,
                    data_inicial: { lte: endDate },
                    data_final: { gte: startDate }
                }
            });

            // Fetch performance data for each venda corporativa
            vendaCorporativaData = await Promise.all(vendasCorporativas.map(async (vc) => {
                const vcWhereClause = {
                    ...storeWhereClause,
                    venda_corporativa_id: vc.id
                };

                const [vcRevenue, vcExpenses] = await Promise.all([
                    fetchRevenue(vcWhereClause),
                    fetchExpenses(vcWhereClause)
                ]);

                // Calculate profit and profit margin
                const profit = vcRevenue.total - vcExpenses.total;
                const profitMargin = vcRevenue.total > 0 ? (profit / vcRevenue.total) * 100 : 0;

                return {
                    id: vc.id,
                    name: vc.nome,
                    description: vc.descricao,
                    startDate: vc.data_inicial,
                    endDate: vc.data_final,
                    revenue: vcRevenue,
                    expenses: vcExpenses,
                    profit: {
                        total: profit,
                        formatted: centsToMoney(profit),
                        raw: profit / 100
                    },
                    profitMargin
                };
            }));

            // Sum up all venda corporativa revenue and expenses
            vendaCorporativaRevenue.total = vendaCorporativaData.reduce((sum, vc) => sum + vc.revenue.total, 0);
            vendaCorporativaRevenue.count = vendaCorporativaData.reduce((sum, vc) => sum + vc.revenue.count, 0);
            vendaCorporativaRevenue.raw = vendaCorporativaRevenue.total / 100;
            vendaCorporativaRevenue.formatted = centsToMoney(vendaCorporativaRevenue.total);

            vendaCorporativaExpenses.total = vendaCorporativaData.reduce((sum, vc) => sum + vc.expenses.total, 0);
            vendaCorporativaExpenses.count = vendaCorporativaData.reduce((sum, vc) => sum + vc.expenses.count, 0);
            vendaCorporativaExpenses.raw = vendaCorporativaExpenses.total / 100;
            vendaCorporativaExpenses.formatted = centsToMoney(vendaCorporativaExpenses.total);
        }

        // Calculate total revenue and expenses (store + ponto extra + venda corporativa)
        const totalRevenue = {
            total: storeRevenue.total + pontoExtraRevenue.total + vendaCorporativaRevenue.total,
            count: storeRevenue.count + pontoExtraRevenue.count + vendaCorporativaRevenue.count,
            raw: (storeRevenue.total + pontoExtraRevenue.total + vendaCorporativaRevenue.total) / 100,
            formatted: centsToMoney(storeRevenue.total + pontoExtraRevenue.total + vendaCorporativaRevenue.total)
        };

        const totalExpenses = {
            total: storeExpenses.total + pontoExtraExpenses.total + vendaCorporativaExpenses.total,
            count: storeExpenses.count + pontoExtraExpenses.count + vendaCorporativaExpenses.count,
            raw: (storeExpenses.total + pontoExtraExpenses.total + vendaCorporativaExpenses.total) / 100,
            formatted: centsToMoney(storeExpenses.total + pontoExtraExpenses.total + vendaCorporativaExpenses.total)
        };

        // Calculate profit and profit margin
        const totalProfit = totalRevenue.total - totalExpenses.total;
        const totalProfitMargin = totalRevenue.total > 0 ? (totalProfit / totalRevenue.total) * 100 : 0;

        // Return store with detailed performance data
        return {
            id: store.id,
            name: store.nome,
            code: store.codigo,
            address: store.endereco,
            campaignCount: store.campanhas.length,

            // Store-only performance
            storeRevenue: storeRevenue,
            storeExpenses: storeExpenses,
            storeProfit: {
                total: storeRevenue.total - storeExpenses.total,
                formatted: centsToMoney(storeRevenue.total - storeExpenses.total),
                raw: (storeRevenue.total - storeExpenses.total) / 100
            },
            storeProfitMargin: storeRevenue.total > 0 ? ((storeRevenue.total - storeExpenses.total) / storeRevenue.total) * 100 : 0,

            // Ponto Extra performance
            pontoExtraRevenue,
            pontoExtraExpenses,
            pontoExtraData,
            pontoExtraCount: pontoExtraData.length,

            // Venda Corporativa performance
            vendaCorporativaRevenue,
            vendaCorporativaExpenses,
            vendaCorporativaData,
            vendaCorporativaCount: vendaCorporativaData.length,

            // Total performance (store + ponto extra + venda corporativa)
            revenue: totalRevenue,
            expenses: totalExpenses,
            profit: {
                total: totalProfit,
                formatted: centsToMoney(totalProfit),
                raw: totalProfit / 100
            },
            profitMargin: totalProfitMargin
        };
    }));

    return storesWithPerformance;
};

/**
 * Fetch users data with performance metrics
 */
const fetchUsers = async (loja_id) => {
    // Build user query
    const userQuery = {
        where: {
            ativo: true
        },
        include: {
            colaboradores: {
                include: {
                    loja: true,
                    funcao: true
                }
            }
        }
    };

    // Add loja filter if specified
    if (loja_id) {
        userQuery.where.colaboradores = {
            some: {
                loja_id
            }
        };
    }

    const users = await prisma.user.findMany(userQuery);

    return users.map(user => ({
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        email: user.email,
        profile_img: user.profile_img,
        stores: user.colaboradores.map(col => ({
            id: col.loja.id,
            name: col.loja.nome,
            role: col.funcao.nome
        }))
    }));
};

/**
 * Fetch metas data with achievement metrics
 */

const fetchMetas = async (loja_id, startDate, endDate) => {
    // Build meta query
    const metaQuery = {
        where: {
            ativo: true,
            data_inicial: { lte: endDate },
            data_final: { gte: startDate }
        },
        include: {
            loja_campanha: {
                include: {
                    loja: true,
                    campanha: true
                }
            }
        }
    };

    // Add loja filter if specified
    if (loja_id) {
        metaQuery.where.lojaCampanha = {
            loja_id
        };
    }

    const metas = await prisma.meta.findMany(metaQuery);

    return metas.map(meta => {
        const targetValue = meta.valor || 0;
        const achievedValue = meta.valor_realizado || 0;
        const achievementPercentage = targetValue > 0
            ? (achievedValue / targetValue) * 100
            : 0;

        const isCompleted = achievementPercentage >= 100;
        const isDesafio = achievementPercentage >= (100 + meta.desafio_percentual);
        const isSuperMeta = achievementPercentage >= (100 + meta.super_meta_percentual);

        return {
            id: meta.id,
            name: meta.nome,
            description: meta.descricao,
            target: {
                formatted: centsToMoneyBRL(targetValue),
                raw: targetValue
            },
            achieved: {
                formatted: centsToMoneyBRL(achievedValue),
                raw: achievedValue
            },
            achievementPercentage,
            isCompleted,
            isDesafio,
            isSuperMeta,
            desafioPercentual: meta.desafio_percentual,
            superMetaPercentual: meta.super_meta_percentual,
            startDate: meta.data_inicial,
            endDate: meta.data_final,
            loja_id: meta.lojaCampanha?.loja_id,
            store: meta.lojaCampanha?.loja?.nome,
            campanha: meta.lojaCampanha?.campanha?.nome
        };
    });
};

/**
 * Fetch recent activity data
 */
const fetchRecentActivity = async (loja_id, limit = 10) => {
    // Fetch recent caixa registros
    const recentCaixaQuery = {
        where: {
            sistema: true,
        },
        include: {
            loja: true,
            usuario: true
        },
        orderBy: {
            created_at: 'desc'
        },
        take: limit
    };

    // Add loja filter if specified
    if (loja_id) {
        recentCaixaQuery.where.loja_id = loja_id;
    }

    // Fetch recent despesa registros
    const recentDespesaQuery = {
        where: {},
        include: {
            loja: true,
            usuario: true
        },
        orderBy: {
            created_at: 'desc'
        },
        take: limit
    };

    // Add loja filter if specified
    if (loja_id) {
        recentDespesaQuery.where.loja_id = loja_id;
    }

    const [recentCaixa, recentDespesa] = await Promise.all([
        prisma.registro_caixa.findMany(recentCaixaQuery),
        prisma.registro_despesa.findMany(recentDespesaQuery)
    ]);

    // Combine and format activity data
    const combinedActivity = [
        ...recentCaixa.map(registro => ({
            id: registro.id,
            type: 'revenue',
            title: `Registro de caixa: ${registro.descricao || 'Sem descrição'}`,
            amount: {
                formatted: centsToMoneyBRL(Number(registro.valor)),
                raw: Number(registro.valor) / 100 // Provide raw value in base currency for calculations
            },
            date: registro.created_at,
            timeAgo: formatRelativeTime(registro.created_at),
            user: registro.usuario?.username || 'Sistema',
            store: registro.loja?.nome || 'Loja não especificada'
        })),
        ...recentDespesa.map(registro => ({
            id: registro.id,
            type: 'expense',
            title: `Despesa: ${registro.descricao || 'Sem descrição'}`,
            amount: {
                formatted: `-${centsToMoneyBRL(Number(registro.valor))}`,
                raw: -Number(registro.valor) / 100 // Negative raw value in base currency
            },
            date: registro.created_at,
            timeAgo: formatRelativeTime(registro.created_at),
            user: registro.usuario?.username || 'Sistema',
            store: registro.loja?.nome || 'Loja não especificada'
        }))
    ];
    // Sort by date (most recent first) and limit
    combinedActivity.sort((a, b) => b.date - a.date);
    return combinedActivity.slice(0, limit);
};

/**
 * Format relative time for display
 */
const formatRelativeTime = (date) => {
    const now = new Date();
    const diffMs = now - new Date(date);
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffSec < 60) return 'agora mesmo';
    if (diffMin < 60) return `${diffMin} min atrás`;
    if (diffHour < 24) return `${diffHour} h atrás`;
    if (diffDay < 7) return `${diffDay} dias atrás`;

    return new Date(date).toLocaleDateString('pt-BR');
};

/**
 * Fetch expense categories data
 */
const fetchExpenseCategories = async (whereClause) => {
    const registrosDespesa = await prisma.registro_despesa.findMany({
        where: whereClause,
        include: {
            categoriaDespesa: true
        }
    });

    // Group by category
    const categoriesMap = registrosDespesa.reduce((acc, registro) => {
        const categoryId = registro.categoria_despesa_id;
        const categoryName = registro.categoriaDespesa?.nome || 'Sem categoria';

        if (!acc[categoryId]) {
            acc[categoryId] = {
                id: categoryId,
                name: categoryName,
                total: 0,
                count: 0
            };
        }

        acc[categoryId].total += Number(registro.valor);
        acc[categoryId].count++;

        return acc;
    }, {});

    // Convert to array and sort by total (highest first)
    return Object.values(categoriesMap).sort((a, b) => b.total - a.total);
};

/**
 * Fetch monthly data for charts
 */
const fetchMonthlyData = async (year, loja_id, include_ponto_extra, include_venda_corporativa) => {
    const months = Array.from({ length: 12 }, (_, i) => i + 1);

    // Prepare monthly data
    return Promise.all(
        months.map(async (month) => {
            // Calculate start and end dates for this month
            const startDate = new Date(year, month - 1, 1);
            const endDate = new Date(year, month, 0, 23, 59, 59);

            // Build where clause for this month
            const monthWhereClause = buildWhereClause(loja_id, startDate, endDate, include_ponto_extra, include_venda_corporativa);

            // Fetch revenue and expenses for this month
            const [revenue, expenses] = await Promise.all([
                fetchRevenue(monthWhereClause),
                fetchExpenses(monthWhereClause)
            ]);

            // Calculate profit
            const profit = revenue.total - expenses.total;

            return {
                month: startDate.toLocaleString('pt-BR', { month: 'long' }),
                monthNumber: month,
                revenue: revenue.total,
                expenses: expenses.total,
                profit
            };
        })
    );
};

/**
 * Fetch ponto extra data with performance metrics
 */
const fetchPontoExtras = async (loja_id, startDate, endDate) => {
    // Build query to get all active ponto extras
    const pontoExtraQuery = {
        where: {
            ativo: true,
            data_inicial: { lte: endDate },
            data_final: { gte: startDate }
        }
    };

    // Add loja filter if specified
    if (loja_id) {
        pontoExtraQuery.where.loja_id = loja_id;
    }

    const pontosExtras = await prisma.ponto_extra.findMany(pontoExtraQuery);

    // Fetch performance data for each ponto extra
    return Promise.all(pontosExtras.map(async (pe) => {
        const peWhereClause = buildWhereClause(pe.loja_id, startDate, endDate, false, false);
        peWhereClause.ponto_extra_id = pe.id;

        const [peRevenue, peExpenses] = await Promise.all([
            fetchRevenue(peWhereClause),
            fetchExpenses(peWhereClause)
        ]);

        // Calculate profit and profit margin
        const profit = peRevenue.total - peExpenses.total;
        const profitMargin = peRevenue.total > 0 ? (profit / peRevenue.total) * 100 : 0;

        return {
            id: pe.id,
            name: pe.nome,
            description: pe.descricao,
            loja_id: pe.loja_id,
            startDate: pe.data_inicial,
            endDate: pe.data_final,
            revenue: {
                total: peRevenue.total,
                count: peRevenue.count,
                raw: peRevenue.total / 100,
                formatted: centsToMoney(peRevenue.total)
            },
            expenses: {
                total: peExpenses.total,
                count: peExpenses.count,
                raw: peExpenses.total / 100,
                formatted: centsToMoney(peExpenses.total)
            },
            profit: {
                total: profit,
                raw: profit / 100,
                formatted: centsToMoney(profit)
            },
            profitMargin
        };
    }));
};

/**
 * Fetch venda corporativa data with performance metrics
 */
const fetchVendasCorporativas = async (loja_id, startDate, endDate) => {
    // Build query to get all active vendas corporativas
    const vendaCorporativaQuery = {
        where: {
            ativo: true,
            data_inicial: { lte: endDate },
            data_final: { gte: startDate }
        }
    };

    // Add loja filter if specified
    if (loja_id) {
        vendaCorporativaQuery.where.loja_id = loja_id;
    }

    const vendasCorporativas = await prisma.venda_corporativa.findMany(vendaCorporativaQuery);

    // Fetch performance data for each venda corporativa
    return Promise.all(vendasCorporativas.map(async (vc) => {
        const vcWhereClause = buildWhereClause(vc.loja_id, startDate, endDate, false, false);
        vcWhereClause.venda_corporativa_id = vc.id;

        const [vcRevenue, vcExpenses] = await Promise.all([
            fetchRevenue(vcWhereClause),
            fetchExpenses(vcWhereClause)
        ]);

        // Calculate profit and profit margin
        const profit = vcRevenue.total - vcExpenses.total;
        const profitMargin = vcRevenue.total > 0 ? (profit / vcRevenue.total) * 100 : 0;

        return {
            id: vc.id,
            name: vc.nome,
            description: vc.descricao,
            loja_id: vc.loja_id,
            startDate: vc.data_inicial,
            endDate: vc.data_final,
            revenue: {
                total: vcRevenue.total,
                count: vcRevenue.count,
                raw: vcRevenue.total / 100,
                formatted: centsToMoney(vcRevenue.total)
            },
            expenses: {
                total: vcExpenses.total,
                count: vcExpenses.count,
                raw: vcExpenses.total / 100,
                formatted: centsToMoney(vcExpenses.total)
            },
            profit: {
                total: profit,
                raw: profit / 100,
                formatted: centsToMoney(profit)
            },
            profitMargin
        };
    }));
};


/**
 * Prepare chart data for dashboard
 */
const prepareChartData = (monthlyData, expenseCategories, metas, year) => {
    // Revenue vs Expenses chart
    const revenueVsExpensesChart = {
        labels: monthlyData.map(data => data.month),
        datasets: [
            {
                label: 'Receita',
                data: monthlyData.map(data => data.revenue),
                backgroundColor: 'rgba(75, 192, 192, 0.2)',
                borderColor: 'rgba(75, 192, 192, 1)',
                borderWidth: 1
            },
            {
                label: 'Despesas',
                data: monthlyData.map(data => data.expenses),
                backgroundColor: 'rgba(255, 99, 132, 0.2)',
                borderColor: 'rgba(255, 99, 132, 1)',
                borderWidth: 1
            },
            {
                label: 'Lucro',
                data: monthlyData.map(data => data.profit),
                backgroundColor: 'rgba(54, 162, 235, 0.2)',
                borderColor: 'rgba(54, 162, 235, 1)',
                borderWidth: 1
            }
        ]
    };

    // Expense categories chart
    const expenseCategoriesChart = {
        labels: expenseCategories.slice(0, 5).map(category => category.name),
        datasets: [
            {
                data: expenseCategories.slice(0, 5).map(category => category.total),
                backgroundColor: [
                    'rgba(255, 99, 132, 0.6)',
                    'rgba(54, 162, 235, 0.6)',
                    'rgba(255, 206, 86, 0.6)',
                    'rgba(75, 192, 192, 0.6)',
                    'rgba(153, 102, 255, 0.6)'
                ],
                borderWidth: 1
            }
        ]
    };

    // Meta achievement chart
    const metaAchievementChart = {
        labels: metas.slice(0, 5).map(meta => meta.name),
        datasets: [
            {
                label: 'Progresso (%)',
                data: metas.slice(0, 5).map(meta => meta.achievementPercentage || 0),
                backgroundColor: metas.slice(0, 5).map(meta =>
                    meta.isCompleted ? 'rgba(75, 192, 192, 0.6)' : 'rgba(255, 206, 86, 0.6)'
                ),
                borderColor: metas.slice(0, 5).map(meta =>
                    meta.isCompleted ? 'rgba(75, 192, 192, 1)' : 'rgba(255, 206, 86, 1)'
                ),
                borderWidth: 1
            }
        ]
    };

    return {
        revenueVsExpenses: revenueVsExpensesChart,
        expenseCategories: expenseCategoriesChart,
        metaAchievement: metaAchievementChart,
        monthlyData
    };
};

/**
 * Fetch yearly comparison data
 */
const fetchYearlyComparison = async (currentYear, yearCount, loja_id, include_ponto_extra, include_venda_corporativa) => {
    const years = Array.from({ length: yearCount }, (_, i) => currentYear - i);

    // Prepare yearly data
    return Promise.all(
        years.map(async (year) => {
            // Calculate start and end dates for this year
            const startDate = new Date(year, 0, 1);
            const endDate = new Date(year, 11, 31, 23, 59, 59);

            // Build where clause for this year
            const yearWhereClause = buildWhereClause(loja_id, startDate, endDate, include_ponto_extra, include_venda_corporativa);

            // Fetch revenue and expenses for this year
            const [revenue, expenses] = await Promise.all([
                fetchRevenue(yearWhereClause),
                fetchExpenses(yearWhereClause)
            ]);

            // Calculate profit
            const profit = revenue.total - expenses.total;
            const profitMargin = revenue.total > 0 ? (profit / revenue.total) * 100 : 0;

            return {
                year,
                revenue: revenue.total,
                expenses: expenses.total,
                profit,
                profitMargin
            };
        })
    );
};

/**
 * Fetch monthly comparison data
 */
const fetchMonthlyComparison = async (year, loja_id, include_ponto_extra, include_venda_corporativa) => {
    // Get current month
    const currentMonth = new Date().getMonth() + 1;

    // Prepare data for current year and previous year
    const currentYearData = [];
    const previousYearData = [];

    for (let month = 1; month <= currentMonth; month++) {
        // Current year month
        const currentYearStartDate = new Date(year, month - 1, 1);
        const currentYearEndDate = new Date(year, month, 0, 23, 59, 59);

        // Previous year month
        const previousYearStartDate = new Date(year - 1, month - 1, 1);
        const previousYearEndDate = new Date(year - 1, month, 0, 23, 59, 59);

        // Build where clauses
        const currentYearWhereClause = buildWhereClause(loja_id, currentYearStartDate, currentYearEndDate, include_ponto_extra, include_venda_corporativa);
        const previousYearWhereClause = buildWhereClause(loja_id, previousYearStartDate, previousYearEndDate, include_ponto_extra, include_venda_corporativa);

        // Fetch data in parallel
        const [
            currentYearRevenue,
            currentYearExpenses,
            previousYearRevenue,
            previousYearExpenses
        ] = await Promise.all([
            fetchRevenue(currentYearWhereClause),
            fetchExpenses(currentYearWhereClause),
            fetchRevenue(previousYearWhereClause),
            fetchExpenses(previousYearWhereClause)
        ]);

        // Calculate metrics
        const currentYearProfit = currentYearRevenue.total - currentYearExpenses.total;
        const previousYearProfit = previousYearRevenue.total - previousYearExpenses.total;

        // Add to arrays
        currentYearData.push({
            month: new Date(year, month - 1, 1).toLocaleString('pt-BR', { month: 'long' }),
            monthNumber: month,
            revenue: currentYearRevenue.total,
            expenses: currentYearExpenses.total,
            profit: currentYearProfit
        });

        previousYearData.push({
            month: new Date(year - 1, month - 1, 1).toLocaleString('pt-BR', { month: 'long' }),
            monthNumber: month,
            revenue: previousYearRevenue.total,
            expenses: previousYearExpenses.total,
            profit: previousYearProfit
        });
    }

    return {
        currentYear: {
            year,
            data: currentYearData
        },
        previousYear: {
            year: year - 1,
            data: previousYearData
        }
    };
};

/**
 * Fetch top expense categories
 */
const fetchTopExpenseCategories = async (whereClause, limit = 5) => {
    const categories = await fetchExpenseCategories(whereClause);
    return categories.slice(0, limit);
};

/**
 * Fetch top products (most revenue)
 */
const fetchTopProducts = async (loja_id, startDate, endDate, limit = 5) => {
    // This is a placeholder - actual implementation would depend on your data model
    // For now, we'll return mock data
    return [
        { id: 1, name: 'Product A', revenue: 5000, count: 25 },
        { id: 2, name: 'Product B', revenue: 4200, count: 18 },
        { id: 3, name: 'Product C', revenue: 3800, count: 15 },
        { id: 4, name: 'Product D', revenue: 3200, count: 12 },
        { id: 5, name: 'Product E', revenue: 2800, count: 10 }
    ];
};

/**
 * Fetch user performance by store
 */
const fetchUserPerformanceByStore = async (loja_id, startDate, endDate, limit = 5) => {
    // Build query to get users for this store
    const usersQuery = {
        where: {
            ativo: true,
            colaboradores: {
                some: {
                    loja_id
                }
            }
        },
        include: {
            colaboradores: {
                where: {
                    loja_id
                },
                include: {
                    funcao: true
                }
            }
        }
    };

    const users = await prisma.user.findMany(usersQuery);

    // Fetch performance data for each user
    const userPerformance = await Promise.all(
        users.map(async (user) => {
            // Build where clause for this user
            const userWhereClause = {
                usuario_id: user.id,
                loja_id,
                data: {
                    gte: startDate,
                    lte: endDate
                }
            };

            // Fetch revenue and expenses
            const [revenue, expenses] = await Promise.all([
                fetchUserRevenue(userWhereClause),
                fetchUserExpenses(userWhereClause)
            ]);

            // Calculate metrics
            const profit = revenue.total - expenses.total;
            const profitMargin = revenue.total > 0 ? (profit / revenue.total) * 100 : 0;

            return {
                id: user.id,
                name: user.username,
                fullName: user.fullName,
                role: user.colaboradores[0]?.funcao?.nome || 'N/A',
                revenue: revenue.total,
                expenses: expenses.total,
                profit,
                profitMargin
            };
        })
    );

    // Sort by profit (highest first) and limit
    return userPerformance.sort((a, b) => b.profit - a.profit).slice(0, limit);
};

/**
 * Fetch metas by store
 */
const fetchMetasByStore = async (loja_id, startDate, endDate) => {
    // Build meta query
    const metaQuery = {
        where: {
            ativo: true,
            data_inicial: { lte: endDate },
            data_final: { gte: startDate },
            loja_campanha: {
                loja_id
            }
        },
        include: {
            loja_campanha: {
                include: {
                    loja: true,
                    campanha: true
                }
            }
        }
    };

    const metas = await prisma.meta.findMany(metaQuery);

    return metas.map(meta => {
        const achievementPercentage = meta.valor > 0
            ? (meta.valor_realizado / meta.valor) * 100
            : 0;

        const isCompleted = achievementPercentage >= 100;
        const isDesafio = achievementPercentage >= (100 + meta.desafio_percentual);
        const isSuperMeta = achievementPercentage >= (100 + meta.super_meta_percentual);

        return {
            id: meta.id,
            name: meta.nome,
            description: meta.descricao,
            target: meta.valor,
            achieved: meta.valor_realizado,
            achievementPercentage,
            isCompleted,
            isDesafio,
            isSuperMeta,
            desafioPercentual: meta.desafio_percentual,
            superMetaPercentual: meta.super_meta_percentual,
            startDate: meta.data_inicial,
            endDate: meta.data_final,
            loja_id: meta.lojaCampanha?.loja_id,
            store: meta.lojaCampanha?.loja?.nome,
            campanha: meta.lojaCampanha?.campanha?.nome
        };
    });
};

/**
 * Fetch monthly performance by store
 */
const fetchMonthlyPerformanceByStore = async (loja_id, year, monthCount = 6) => {
    const currentMonth = new Date().getMonth() + 1;
    const startMonth = Math.max(1, currentMonth - monthCount + 1);
    const months = Array.from({ length: monthCount }, (_, i) => startMonth + i).filter(m => m <= currentMonth);

    // Prepare monthly data
    return Promise.all(
        months.map(async (month) => {
            // Calculate start and end dates for this month
            const startDate = new Date(year, month - 1, 1);
            const endDate = new Date(year, month, 0, 23, 59, 59);

            // Build where clause for this month
            const monthWhereClause = {
                loja_id,
                data: {
                    gte: startDate,
                    lte: endDate
                }
            };

            // Fetch revenue and expenses for this month
            const [revenue, expenses] = await Promise.all([
                fetchRevenue(monthWhereClause),
                fetchExpenses(monthWhereClause)
            ]);

            // Calculate profit
            const profit = revenue.total - expenses.total;
            const profitMargin = revenue.total > 0 ? (profit / revenue.total) * 100 : 0;

            return {
                month: startDate.toLocaleString('pt-BR', { month: 'long' }),
                monthNumber: month,
                year,
                revenue: revenue.total,
                expenses: expenses.total,
                profit,
                profitMargin
            };
        })
    );
};

/**
 * Fetch user revenue
 */
const fetchUserRevenue = async (whereClause) => {
    const registrosCaixa = await prisma.registro_caixa.findMany({
        where: whereClause,
        include: {
            loja: true,
            categoriaPagamento: true,
            tipoPagamento: true
        }
    });

    const total = registrosCaixa.reduce((sum, registro) => sum + Number(registro.valor), 0);
    const count = registrosCaixa.length;

    return {
        total,
        count,
        registros: registrosCaixa
    };
};

/**
 * Fetch user expenses
 */
const fetchUserExpenses = async (whereClause) => {
    const registrosDespesa = await prisma.registro_despesa.findMany({
        where: whereClause,
        include: {
            loja: true,
            categoriaDespesa: true,
            tipoDespesa: true
        }
    });

    const total = registrosDespesa.reduce((sum, registro) => sum + Number(registro.valor), 0);
    const count = registrosDespesa.length;

    return {
        total,
        count,
        registros: registrosDespesa
    };
};

/**
 * Fetch user meta achievement
 */
const fetchUserMetaAchievement = async (user_id, startDate, endDate) => {
    const metasIndividuais = await prisma.meta_individual.findMany({
        where: {
            colaborador_id: user_id,
            ativo: true,
            data_inicial: { lte: endDate },
            data_final: { gte: startDate }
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
        }
    });

    return metasIndividuais.map(metaIndividual => {
        const achievementPercentage = metaIndividual.valor_meta > 0
            ? (metaIndividual.valor_realizado / Number(metaIndividual.valor_meta)) * 100
            : 0;

        const isCompleted = achievementPercentage >= 100;
        const isDesafio = achievementPercentage >= (100 + metaIndividual.desafio_percentual);
        const isSuperMeta = achievementPercentage >= (100 + metaIndividual.super_meta_percentual);

        return {
            id: metaIndividual.id,
            name: metaIndividual.meta?.nome,
            target: Number(metaIndividual.valor_meta),
            achieved: metaIndividual.valor_realizado,
            achievementPercentage,
            isCompleted,
            isDesafio,
            isSuperMeta,
            desafioPercentual: metaIndividual.desafio_percentual,
            superMetaPercentual: metaIndividual.super_meta_percentual,
            startDate: metaIndividual.data_inicial,
            endDate: metaIndividual.data_final,
            loja_id: metaIndividual.meta?.lojaCampanha?.loja_id,
            store: metaIndividual.meta?.lojaCampanha?.loja?.nome,
            campanha: metaIndividual.meta?.lojaCampanha?.campanha?.nome
        };
    });
};

/**
 * Fetch monthly performance by user
 */
const fetchMonthlyPerformanceByUser = async (user_id, loja_id, year, monthCount = 6) => {
    const currentMonth = new Date().getMonth() + 1;
    const startMonth = Math.max(1, currentMonth - monthCount + 1);
    const months = Array.from({ length: monthCount }, (_, i) => startMonth + i).filter(m => m <= currentMonth);

    // Prepare monthly data
    return Promise.all(
        months.map(async (month) => {
            // Calculate start and end dates for this month
            const startDate = new Date(year, month - 1, 1);
            const endDate = new Date(year, month, 0, 23, 59, 59);

            // Build where clause for this month
            const monthWhereClause = {
                usuario_id: user_id,
                data: {
                    gte: startDate,
                    lte: endDate
                }
            };

            // Add loja filter if specified
            if (loja_id) {
                monthWhereClause.loja_id = loja_id;
            }

            // Fetch revenue and expenses for this month
            const [revenue, expenses] = await Promise.all([
                fetchUserRevenue(monthWhereClause),
                fetchUserExpenses(monthWhereClause)
            ]);

            // Calculate profit
            const profit = revenue.total - expenses.total;
            const profitMargin = revenue.total > 0 ? (profit / revenue.total) * 100 : 0;

            return {
                month: startDate.toLocaleString('pt-BR', { month: 'long' }),
                monthNumber: month,
                year,
                revenue: revenue.total,
                expenses: expenses.total,
                profit,
                profitMargin
            };
        })
    );
};

/**
 * Fetch store breakdown by user
 */
const fetchStoreBreakdownByUser = async (user_id, startDate, endDate) => {
    // Get all stores where user works
    const userStores = await prisma.loja_funcionario.findMany({
        where: {
            user_id
        },
        include: {
            loja: true,
            funcao: true
        }
    });

    // Prepare store breakdown data
    return Promise.all(
        userStores.map(async (userStore) => {
            const loja_id = userStore.loja_id;

            // Build where clause for this store
            const storeWhereClause = {
                usuario_id: user_id,
                loja_id,
                data: {
                    gte: startDate,
                    lte: endDate
                }
            };

            // Fetch revenue and expenses for this store
            const [revenue, expenses] = await Promise.all([
                fetchUserRevenue(storeWhereClause),
                fetchUserExpenses(storeWhereClause)
            ]);

            // Calculate metrics
            const profit = revenue.total - expenses.total;
            const profitMargin = revenue.total > 0 ? (profit / revenue.total) * 100 : 0;

            return {
                id: loja_id,
                name: userStore.loja.nome,
                role: userStore.funcao.nome,
                revenue: revenue.total,
                expenses: expenses.total,
                profit,
                profitMargin
            };
        })
    );
};

/**
 * Fetch user ponto extra performance
 */
const fetchUserPontoExtraPerformance = async (user_id, startDate, endDate) => {
    // Get all pontos extras where user works
    const userPontosExtras = await prisma.ponto_extra_Funcionario.findMany({
        where: {
            user_id
        },
        include: {
            pontoExtra: true,
            funcao: true
        }
    });

    // Prepare ponto extra performance data
    return Promise.all(
        userPontosExtras.map(async (userPontoExtra) => {
            const ponto_extra_id = userPontoExtra.ponto_extra_id;

            // Build where clause for this ponto extra
            const pontoExtraWhereClause = {
                usuario_id: user_id,
                ponto_extra_id,
                data: {
                    gte: startDate,
                    lte: endDate
                }
            };

            // Fetch revenue and expenses for this ponto extra
            const [revenue, expenses] = await Promise.all([
                fetchPontoExtraRevenue(pontoExtraWhereClause),
                fetchPontoExtraExpenses(pontoExtraWhereClause)
            ]);

            // Calculate metrics
            const profit = revenue.total - expenses.total;
            const profitMargin = revenue.total > 0 ? (profit / revenue.total) * 100 : 0;

            return {
                id: ponto_extra_id,
                name: userPontoExtra.pontoExtra.nome,
                role: userPontoExtra.funcao.nome,
                revenue: revenue.total,
                expenses: expenses.total,
                profit,
                profitMargin
            };
        })
    );
};

/**
 * Fetch user venda corporativa performance
 */
const fetchUserVendaCorporativaPerformance = async (user_id, startDate, endDate) => {
    // Get all vendas corporativas where user works
    const userVendasCorporativas = await prisma.venda_corporativa_Funcionario.findMany({
        where: {
            user_id
        },
        include: {
            vendaCorporativa: true,
            funcao: true
        }
    });

    // Prepare venda corporativa performance data
    return Promise.all(
        userVendasCorporativas.map(async (userVendaCorporativa) => {
            const venda_corporativa_id = userVendaCorporativa.venda_corporativa_id;

            // Build where clause for this venda corporativa
            const vendaCorporativaWhereClause = {
                usuario_id: user_id,
                venda_corporativa_id,
                data: {
                    gte: startDate,
                    lte: endDate
                }
            };

            // Fetch revenue and expenses for this venda corporativa
            const [revenue, expenses] = await Promise.all([
                fetchVendaCorporativaRevenue(vendaCorporativaWhereClause),
                fetchVendaCorporativaExpenses(vendaCorporativaWhereClause)
            ]);

            // Calculate metrics
            const profit = revenue.total - expenses.total;
            const profitMargin = revenue.total > 0 ? (profit / revenue.total) * 100 : 0;

            return {
                id: venda_corporativa_id,
                name: userVendaCorporativa.vendaCorporativa.nome,
                role: userVendaCorporativa.funcao.nome,
                revenue: revenue.total,
                expenses: expenses.total,
                profit,
                profitMargin
            };
        })
    );
};

/**
 * Fetch ponto extra revenue
 */
const fetchPontoExtraRevenue = async (whereClause) => {
    const registrosCaixa = await prisma.registro_caixa_PE.findMany({
        where: whereClause,
        include: {
            pontoExtra: true,
            categoriaPagamento: true,
            tipoPagamento: true,
            usuario: true
        }
    });

    const total = registrosCaixa.reduce((sum, registro) => sum + Number(registro.valor), 0);
    const count = registrosCaixa.length;

    return {
        total,
        count,
        registros: registrosCaixa
    };
};

/**
 * Fetch ponto extra expenses
 */
const fetchPontoExtraExpenses = async (whereClause) => {
    const registrosDespesa = await prisma.registro_despesa_PE.findMany({
        where: whereClause,
        include: {
            pontoExtra: true,
            categoriaDespesa: true,
            tipoDespesa: true,
            usuario: true
        }
    });

    const total = registrosDespesa.reduce((sum, registro) => sum + Number(registro.valor), 0);
    const count = registrosDespesa.length;

    return {
        total,
        count,
        registros: registrosDespesa
    };
};

/**
 * Fetch venda corporativa revenue
 */
const fetchVendaCorporativaRevenue = async (whereClause) => {
    const registrosCaixa = await prisma.registro_caixa_VCG.findMany({
        where: whereClause,
        include: {
            vendaCorporativa: true,
            categoriaPagamento: true,
            tipoPagamento: true,
            usuario: true
        }
    });

    const total = registrosCaixa.reduce((sum, registro) => sum + Number(registro.valor), 0);
    const count = registrosCaixa.length;

    return {
        total,
        count,
        registros: registrosCaixa
    };
};

/**
 * Fetch venda corporativa expenses
 */
const fetchVendaCorporativaExpenses = async (whereClause) => {
    const registrosDespesa = await prisma.registro_despesa_VCG.findMany({
        where: whereClause,
        include: {
            vendaCorporativa: true,
            categoriaDespesa: true,
            tipoDespesa: true,
            usuario: true
        }
    });

    const total = registrosDespesa.reduce((sum, registro) => sum + Number(registro.valor), 0);
    const count = registrosDespesa.length;

    return {
        total,
        count,
        registros: registrosDespesa
    };
};

/**
 * Fetch monthly performance by ponto extra
 */
const fetchMonthlyPerformanceByPontoExtra = async (ponto_extra_id, loja_id, year, monthCount = 6) => {
    const currentMonth = new Date().getMonth() + 1;
    const startMonth = Math.max(1, currentMonth - monthCount + 1);
    const months = Array.from({ length: monthCount }, (_, i) => startMonth + i).filter(m => m <= currentMonth);

    // Prepare monthly data
    return Promise.all(
        months.map(async (month) => {
            // Calculate start and end dates for this month
            const startDate = new Date(year, month - 1, 1);
            const endDate = new Date(year, month, 0, 23, 59, 59);

            // Build where clause for this month
            const monthWhereClause = {
                ponto_extra_id,
                data: {
                    gte: startDate,
                    lte: endDate
                }
            };

            // Add loja filter if specified
            if (loja_id) {
                monthWhereClause.loja_id = loja_id;
            }

            // Fetch revenue and expenses for this month
            const [revenue, expenses] = await Promise.all([
                fetchPontoExtraRevenue(monthWhereClause),
                fetchPontoExtraExpenses(monthWhereClause)
            ]);

            // Calculate profit
            const profit = revenue.total - expenses.total;
            const profitMargin = revenue.total > 0 ? (profit / revenue.total) * 100 : 0;

            return {
                month: startDate.toLocaleString('pt-BR', { month: 'long' }),
                monthNumber: month,
                year,
                revenue: revenue.total,
                expenses: expenses.total,
                profit,
                profitMargin
            };
        })
    );
};

/**
 * Fetch store breakdown by ponto extra
 */
const fetchStoreBreakdownByPontoExtra = async (ponto_extra_id, startDate, endDate) => {
    // Get all stores associated with this ponto extra
    const pontoExtra = await prisma.ponto_extra.findUnique({
        where: {
            id: ponto_extra_id
        },
        include: {
            lojas: true
        }
    });

    if (!pontoExtra) {
        return [];
    }

    // Prepare store breakdown data
    return Promise.all(
        pontoExtra.lojas.map(async (loja) => {
            const loja_id = loja.id;

            // Build where clause for this store
            const storeWhereClause = {
                ponto_extra_id,
                loja_id,
                data: {
                    gte: startDate,
                    lte: endDate
                }
            };

            // Fetch revenue and expenses for this store
            const [revenue, expenses] = await Promise.all([
                fetchPontoExtraRevenue(storeWhereClause),
                fetchPontoExtraExpenses(storeWhereClause)
            ]);

            // Calculate metrics
            const profit = revenue.total - expenses.total;
            const profitMargin = revenue.total > 0 ? (profit / revenue.total) * 100 : 0;

            return {
                id: loja_id,
                name: loja.nome,
                revenue: revenue.total,
                expenses: expenses.total,
                profit,
                profitMargin
            };
        })
    );
};

/**
 * Fetch user performance by ponto extra
 */
const fetchUserPerformanceByPontoExtra = async (ponto_extra_id, loja_id, startDate, endDate, limit = 5) => {
    // Build query to get users for this ponto extra
    const usersQuery = {
        where: {
            ativo: true,
            pontosExtrasColaboradores: {
                some: {
                    ponto_extra_id
                }
            }
        },
        include: {
            pontosExtrasColaboradores: {
                where: {
                    ponto_extra_id
                },
                include: {
                    funcao: true
                }
            }
        }
    };

    const users = await prisma.user.findMany(usersQuery);

    // Fetch performance data for each user
    const userPerformance = await Promise.all(
        users.map(async (user) => {
            // Build where clause for this user
            const userWhereClause = {
                usuario_id: user.id,
                ponto_extra_id,
                data: {
                    gte: startDate,
                    lte: endDate
                }
            };

            // Add loja filter if specified
            if (loja_id) {
                userWhereClause.loja_id = loja_id;
            }

            // Fetch revenue and expenses
            const [revenue, expenses] = await Promise.all([
                fetchPontoExtraRevenue(userWhereClause),
                fetchPontoExtraExpenses(userWhereClause)
            ]);

            // Calculate metrics
            const profit = revenue.total - expenses.total;
            const profitMargin = revenue.total > 0 ? (profit / revenue.total) * 100 : 0;

            return {
                id: user.id,
                name: user.username,
                fullName: user.fullName,
                role: user.pontosExtrasColaboradores[0]?.funcao?.nome || 'N/A',
                revenue: revenue.total,
                expenses: expenses.total,
                profit,
                profitMargin
            };
        })
    );

    // Sort by profit (highest first) and limit
    return userPerformance.sort((a, b) => b.profit - a.profit).slice(0, limit);
};

/**
 * Fetch monthly performance by venda corporativa
 */
const fetchMonthlyPerformanceByVendaCorporativa = async (venda_corporativa_id, loja_id, year, monthCount = 6) => {
    const currentMonth = new Date().getMonth() + 1;
    const startMonth = Math.max(1, currentMonth - monthCount + 1);
    const months = Array.from({ length: monthCount }, (_, i) => startMonth + i).filter(m => m <= currentMonth);

    // Prepare monthly data
    return Promise.all(
        months.map(async (month) => {
            // Calculate start and end dates for this month
            const startDate = new Date(year, month - 1, 1);
            const endDate = new Date(year, month, 0, 23, 59, 59);

            // Build where clause for this month
            const monthWhereClause = {
                venda_corporativa_id,
                data: {
                    gte: startDate,
                    lte: endDate
                }
            };

            // Add loja filter if specified
            if (loja_id) {
                monthWhereClause.loja_id = loja_id;
            }

            // Fetch revenue and expenses for this month
            const [revenue, expenses] = await Promise.all([
                fetchVendaCorporativaRevenue(monthWhereClause),
                fetchVendaCorporativaExpenses(monthWhereClause)
            ]);

            // Calculate profit
            const profit = revenue.total - expenses.total;
            const profitMargin = revenue.total > 0 ? (profit / revenue.total) * 100 : 0;

            return {
                month: startDate.toLocaleString('pt-BR', { month: 'long' }),
                monthNumber: month,
                year,
                revenue: revenue.total,
                expenses: expenses.total,
                profit,
                profitMargin
            };
        })
    );
};

/**
 * Fetch store breakdown by venda corporativa
 */
const fetchStoreBreakdownByVendaCorporativa = async (venda_corporativa_id, startDate, endDate) => {
    // Get all stores associated with this venda corporativa
    const vendaCorporativa = await prisma.venda_corporativa.findUnique({
        where: {
            id: venda_corporativa_id
        },
        include: {
            lojas: true
        }
    });

    if (!vendaCorporativa) {
        return [];
    }

    // Prepare store breakdown data
    return Promise.all(
        vendaCorporativa.lojas.map(async (loja) => {
            const loja_id = loja.id;

            // Build where clause for this store
            const storeWhereClause = {
                venda_corporativa_id,
                loja_id,
                data: {
                    gte: startDate,
                    lte: endDate
                }
            };

            // Fetch revenue and expenses for this store
            const [revenue, expenses] = await Promise.all([
                fetchVendaCorporativaRevenue(storeWhereClause),
                fetchVendaCorporativaExpenses(storeWhereClause)
            ]);

            // Calculate metrics
            const profit = revenue.total - expenses.total;
            const profitMargin = revenue.total > 0 ? (profit / revenue.total) * 100 : 0;

            return {
                id: loja_id,
                name: loja.nome,
                revenue: revenue.total,
                expenses: expenses.total,
                profit,
                profitMargin
            };
        })
    );
};

/**
 * Fetch user performance by venda corporativa
 */
const fetchUserPerformanceByVendaCorporativa = async (venda_corporativa_id, loja_id, startDate, endDate, limit = 5) => {
    // Build query to get users for this venda corporativa
    const usersQuery = {
        where: {
            ativo: true,
            vendasCorporativasColaboradores: {
                some: {
                    venda_corporativa_id
                }
            }
        },
        include: {
            vendasCorporativasColaboradores: {
                where: {
                    venda_corporativa_id
                },
                include: {
                    funcao: true
                }
            }
        }
    };

    const users = await prisma.user.findMany(usersQuery);

    // Fetch performance data for each user
    const userPerformance = await Promise.all(
        users.map(async (user) => {
            // Build where clause for this user
            const userWhereClause = {
                usuario_id: user.id,
                venda_corporativa_id,
                data: {
                    gte: startDate,
                    lte: endDate
                }
            };

            // Add loja filter if specified
            if (loja_id) {
                userWhereClause.loja_id = loja_id;
            }

            // Fetch revenue and expenses
            const [revenue, expenses] = await Promise.all([
                fetchVendaCorporativaRevenue(userWhereClause),
                fetchVendaCorporativaExpenses(userWhereClause)
            ]);

            // Calculate metrics
            const profit = revenue.total - expenses.total;
            const profitMargin = revenue.total > 0 ? (profit / revenue.total) * 100 : 0;

            return {
                id: user.id,
                name: user.username,
                fullName: user.fullName,
                role: user.vendasCorporativasColaboradores[0]?.funcao?.nome || 'N/A',
                revenue: revenue.total,
                expenses: expenses.total,
                profit,
                profitMargin
            };
        })
    );

    // Sort by profit (highest first) and limit
    return userPerformance.sort((a, b) => b.profit - a.profit).slice(0, limit);
};

/**
 * Calculate date range based on parameters
 */
const calculateDateRange = (time_range, comparison_type, year, month, start_date, end_date) => {
    let startDate, endDate, comparisonStartDate, comparisonEndDate;

    // Calculate primary date range
    if (start_date && end_date) {
        // Use custom date range if provided
        startDate = new Date(`${start_date}T00:00:00-03:00`);
        endDate = new Date(`${end_date}T23:59:59-03:00`);
    } else {
        // Calculate based on time_range
        const now = new Date();

        switch (time_range) {
            case 'today':
                startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
                break;
            case 'yesterday':
                startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
                endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59);
                break;
            case 'week':
                const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday, etc.
                startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek);
                endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (6 - dayOfWeek), 23, 59, 59);
                break;
            case 'month':
                startDate = new Date(year, month - 1, 1);
                endDate = new Date(year, month, 0, 23, 59, 59);
                break;
            case 'quarter':
                const quarterStartMonth = Math.floor((month - 1) / 3) * 3;
                startDate = new Date(year, quarterStartMonth, 1);
                endDate = new Date(year, quarterStartMonth + 3, 0, 23, 59, 59);
                break;
            case 'year':
                startDate = new Date(year, 0, 1);
                endDate = new Date(year, 11, 31, 23, 59, 59);
                break;
            default:
                startDate = new Date(year, month - 1, 1);
                endDate = new Date(year, month, 0, 23, 59, 59);
        }
    }

    // Calculate comparison date range
    switch (comparison_type) {
        case 'previous_period':
            // Calculate based on the primary date range
            const daysDiff = Math.floor((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
            comparisonEndDate = new Date(startDate);
            comparisonEndDate.setDate(comparisonEndDate.getDate() - 1);
            comparisonStartDate = new Date(comparisonEndDate);
            comparisonStartDate.setDate(comparisonStartDate.getDate() - daysDiff + 1);
            break;
        case 'year':
            // Same period last year
            comparisonStartDate = new Date(startDate);
            comparisonStartDate.setFullYear(comparisonStartDate.getFullYear() - 1);
            comparisonEndDate = new Date(endDate);
            comparisonEndDate.setFullYear(comparisonEndDate.getFullYear() - 1);
            break;
        case 'custom':
            // Custom comparison would be handled by providing specific dates
            comparisonStartDate = startDate;
            comparisonEndDate = endDate;
            break;
        default:
            // Default to previous period
            const defaultDaysDiff = Math.floor((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
            comparisonEndDate = new Date(startDate);
            comparisonEndDate.setDate(comparisonEndDate.getDate() - 1);
            comparisonStartDate = new Date(comparisonEndDate);
            comparisonStartDate.setDate(comparisonStartDate.getDate() - defaultDaysDiff + 1);
    }

    return {
        startDate,
        endDate,
        comparisonStartDate,
        comparisonEndDate
    };
};

/**
 * Fetch metas with achievement data
 */
const fetchMetasWithAchievement = async (loja_id, startDate, endDate) => {
    // Build meta query
    const metaQuery = {
        where: {
            ativo: true,
            data_inicial: { lte: endDate },
            data_final: { gte: startDate }
        },
        include: {
            loja_campanha: {
                include: {
                    loja: true,
                    campanha: true
                }
            }
        }
    };

    // Add loja filter if specified
    if (loja_id) {
        metaQuery.where.lojaCampanha = {
            loja_id
        };
    }

    const metas = await prisma.meta.findMany(metaQuery);

    return metas.map(meta => {
        const achievementPercentage = meta.valor > 0
            ? (meta.valor_realizado / meta.valor) * 100
            : 0;

        const isCompleted = achievementPercentage >= 100;
        const isDesafio = achievementPercentage >= (100 + meta.desafio_percentual);
        const isSuperMeta = achievementPercentage >= (100 + meta.super_meta_percentual);

        return {
            id: meta.id,
            name: meta.nome,
            description: meta.descricao,
            target: meta.valor,
            achieved: meta.valor_realizado,
            achievementPercentage,
            isCompleted,
            isDesafio,
            isSuperMeta,
            desafioPercentual: meta.desafio_percentual,
            superMetaPercentual: meta.super_meta_percentual,
            startDate: meta.data_inicial,
            endDate: meta.data_final,
            loja_id: meta.lojaCampanha?.loja_id,
            store: meta.lojaCampanha?.loja?.nome,
            campanha: meta.lojaCampanha?.campanha?.nome
        };
    });
};

/**
 * Fetch individual metas with achievement data
 */
const fetchIndividualMetasWithAchievement = async (loja_id, startDate, endDate) => {
    // Build meta individual query
    const metaIndividualQuery = {
        where: {
            ativo: true,
            data_inicial: { lte: endDate },
            data_final: { gte: startDate }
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
            },
            colaborador: true
        }
    };

    // Add loja filter if specified
    if (loja_id) {
        metaIndividualQuery.where.meta = {
            loja_campanha: {
                loja_id
            }
        };
    }

    const metasIndividuais = await prisma.meta_individual.findMany(metaIndividualQuery);

    return metasIndividuais.map(metaIndividual => {
        const achievementPercentage = metaIndividual.valor_meta > 0
            ? (metaIndividual.valor_realizado / Number(metaIndividual.valor_meta)) * 100
            : 0;

        const isCompleted = achievementPercentage >= 100;
        const isDesafio = achievementPercentage >= (100 + metaIndividual.desafio_percentual);
        const isSuperMeta = achievementPercentage >= (100 + metaIndividual.super_meta_percentual);

        return {
            id: metaIndividual.id,
            name: metaIndividual.meta?.nome,
            colaborador: {
                id: metaIndividual.colaborador?.id,
                name: metaIndividual.colaborador?.username,
                fullName: metaIndividual.colaborador?.fullName
            },
            target: Number(metaIndividual.valor_meta),
            achieved: metaIndividual.valor_realizado,
            achievementPercentage,
            isCompleted,
            isDesafio,
            isSuperMeta,
            desafioPercentual: metaIndividual.desafio_percentual,
            superMetaPercentual: metaIndividual.super_meta_percentual,
            startDate: metaIndividual.data_inicial,
            endDate: metaIndividual.data_final,
            loja_id: metaIndividual.meta?.lojaCampanha?.loja_id,
            store: metaIndividual.meta?.lojaCampanha?.loja?.nome,
            campanha: metaIndividual.meta?.lojaCampanha?.campanha?.nome
        };
    });
};

/**
 * Fetch revenue by category
 */
const fetchRevenueByCategory = async (whereClause) => {
    const registrosCaixa = await prisma.registro_caixa.findMany({
        where: whereClause,
        include: {
            categoriaPagamento: true
        }
    });

    // Group by category
    const categoriesMap = registrosCaixa.reduce((acc, registro) => {
        const categoryId = registro.categoria_pagamento_id;
        const categoryName = registro.categoriaPagamento?.nome || 'Sem categoria';

        if (!acc[categoryId]) {
            acc[categoryId] = {
                id: categoryId,
                name: categoryName,
                total: 0,
                count: 0
            };
        }

        acc[categoryId].total += Number(registro.valor);
        acc[categoryId].count++;

        return acc;
    }, {});

    // Convert to array and sort by total (highest first)
    return Object.values(categoriesMap).sort((a, b) => b.total - a.total);
};

/**
 * Fetch revenue by store
 */
const fetchRevenueByStore = async (whereClause) => {
    const registrosCaixa = await prisma.registro_caixa.findMany({
        where: whereClause,
        include: {
            loja: true
        }
    });

    // Group by store
    const storesMap = registrosCaixa.reduce((acc, registro) => {
        const storeId = registro.loja_id;
        const storeName = registro.loja?.nome || 'Loja não especificada';

        if (!acc[storeId]) {
            acc[storeId] = {
                id: storeId,
                name: storeName,
                total: 0,
                count: 0
            };
        }

        acc[storeId].total += Number(registro.valor);
        acc[storeId].count++;

        return acc;
    }, {});

    // Convert to array and sort by total (highest first)
    return Object.values(storesMap).sort((a, b) => b.total - a.total);
};

/**
 * Fetch revenue by month
 */
const fetchRevenueByMonth = async (year, loja_id, include_ponto_extra, include_venda_corporativa) => {
    const months = Array.from({ length: 12 }, (_, i) => i + 1);

    // Prepare monthly data
    return Promise.all(
        months.map(async (month) => {
            // Calculate start and end dates for this month
            const startDate = new Date(year, month - 1, 1);
            const endDate = new Date(year, month, 0, 23, 59, 59);

            // Build where clause for this month
            const monthWhereClause = buildWhereClause(loja_id, startDate, endDate, include_ponto_extra, include_venda_corporativa);

            // Fetch revenue for this month
            const revenue = await fetchRevenue(monthWhereClause);

            return {
                month: startDate.toLocaleString('pt-BR', { month: 'long' }),
                monthNumber: month,
                year,
                total: revenue.total,
                count: revenue.count
            };
        })
    );
};

/**
 * Fetch top revenues
 */
const fetchTopRevenues = async (whereClause, limit = 10) => {
    const registrosCaixa = await prisma.registro_caixa.findMany({
        where: whereClause,
        include: {
            loja: true,
            categoriaPagamento: true,
            tipoPagamento: true,
            usuario: true
        },
        orderBy: {
            valor: 'desc'
        },
        take: limit
    });

    return registrosCaixa.map(registro => ({
        id: registro.id,
        description: registro.descricao,
        value: Number(registro.valor),
        date: registro.data,
        store: registro.loja?.nome,
        category: registro.categoriaPagamento?.nome,
        paymentType: registro.tipoPagamento?.nome,
        user: registro.usuario?.username
    }));
};

/**
 * Fetch expenses by category
 */
const fetchExpensesByCategory = async (whereClause) => {
    const registrosDespesa = await prisma.registro_despesa.findMany({
        where: whereClause,
        include: {
            categoriaDespesa: true
        }
    });

    // Group by category
    const categoriesMap = registrosDespesa.reduce((acc, registro) => {
        const categoryId = registro.categoria_despesa_id;
        const categoryName = registro.categoriaDespesa?.nome || 'Sem categoria';

        if (!acc[categoryId]) {
            acc[categoryId] = {
                id: categoryId,
                name: categoryName,
                total: 0,
                count: 0
            };
        }

        acc[categoryId].total += Number(registro.valor);
        acc[categoryId].count++;

        return acc;
    }, {});

    // Convert to array and sort by total (highest first)
    return Object.values(categoriesMap).sort((a, b) => b.total - a.total);
};

/**
 * Fetch expenses by store
 */
const fetchExpensesByStore = async (whereClause) => {
    const registrosDespesa = await prisma.registro_despesa.findMany({
        where: whereClause,
        include: {
            loja: true
        }
    });

    // Group by store
    const storesMap = registrosDespesa.reduce((acc, registro) => {
        const storeId = registro.loja_id;
        const storeName = registro.loja?.nome || 'Loja não especificada';

        if (!acc[storeId]) {
            acc[storeId] = {
                id: storeId,
                name: storeName,
                total: 0,
                count: 0
            };
        }

        acc[storeId].total += Number(registro.valor);
        acc[storeId].count++;

        return acc;
    }, {});

    // Convert to array and sort by total (highest first)
    return Object.values(storesMap).sort((a, b) => b.total - a.total);
};

/**
 * Fetch expenses by month
 */
const fetchExpensesByMonth = async (year, loja_id, include_ponto_extra, include_venda_corporativa) => {
    const months = Array.from({ length: 12 }, (_, i) => i + 1);

    // Prepare monthly data
    return Promise.all(
        months.map(async (month) => {
            // Calculate start and end dates for this month
            const startDate = new Date(year, month - 1, 1);
            const endDate = new Date(year, month, 0, 23, 59, 59);

            // Build where clause for this month
            const monthWhereClause = buildWhereClause(loja_id, startDate, endDate, include_ponto_extra, include_venda_corporativa);

            // Fetch expenses for this month
            const expenses = await fetchExpenses(monthWhereClause);

            return {
                month: startDate.toLocaleString('pt-BR', { month: 'long' }),
                monthNumber: month,
                year,
                total: expenses.total,
                count: expenses.count
            };
        })
    );
};

/**
 * Fetch top expenses
 */
const fetchTopExpenses = async (whereClause, limit = 10) => {
    const registrosDespesa = await prisma.registro_despesa.findMany({
        where: whereClause,
        include: {
            loja: true,
            categoriaDespesa: true,
            tipoDespesa: true,
            usuario: true
        },
        orderBy: {
            valor: 'desc'
        },
        take: limit
    });

    return registrosDespesa.map(registro => ({
        id: registro.id,
        description: registro.descricao,
        value: Number(registro.valor),
        date: registro.data,
        store: registro.loja?.nome,
        category: registro.categoriaDespesa?.nome,
        expenseType: registro.tipoDespesa?.nome,
        user: registro.usuario?.username
    }));
};

// Modify the formatMonetaryValues function to preserve numeric values for charts
const formatMonetaryValues = (data, preserveForCharts = false) => {
    if (!data) return data;

    // Format simple numeric values
    if (typeof data === 'number') {
        return preserveForCharts ? data : centsToMoneyBRL(data);
    }

    // Format arrays
    if (Array.isArray(data)) {
        return data.map(item => formatMonetaryValues(item, preserveForCharts));
    }

    // Format objects
    if (typeof data === 'object' && data !== null) {
        const formattedData = { ...data };

        for (const key in formattedData) {
            // For chart data, preserve numeric values
            if (key === 'charts' || key === 'chartData') {
                formattedData[key] = formatMonetaryValues(formattedData[key], true);
            }
            // Format monetary fields for display
            else if (['valor', 'total', 'revenue', 'expenses', 'profit', 'target', 'achieved'].includes(key) &&
                typeof formattedData[key] === 'number') {
                // For monetary values, provide both formatted and raw values
                if (preserveForCharts) {
                    // Keep numeric value for charts
                    formattedData[key] = formattedData[key];
                } else {
                    // For display values, create an object with both formatted and raw values
                    formattedData[key] = {
                        formatted: centsToMoneyBRL(formattedData[key]),
                        raw: formattedData[key]
                    };
                }
            }
            // Recursively format nested objects and arrays
            else if (typeof formattedData[key] === 'object' && formattedData[key] !== null) {
                formattedData[key] = formatMonetaryValues(formattedData[key],
                    preserveForCharts || ['datasets', 'data'].includes(key));
            }
        }

        return formattedData;
    }

    return data;
};
