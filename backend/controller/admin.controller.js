import prisma from '../db/db.js';
import { DashboardSummaryService } from '../services/dashboard.summary.service.js';
import { DashboardStoresService } from '../services/dashboard.stores.service.js';
import { DashboardExpensesService } from '../services/dashboard.expenses.service.js';
import { DashboardMetasService } from '../services/dashboard.metas.service.js';
import { DashboardActivityService } from '../services/dashboard.activity.service.js';
import { getExtraPointsPerformance, getExtraPointDetails } from '../services/dashboard.extrapoints.service.js';
import { getCorporateSalesPerformance, getCorporateSaleDetails } from '../services/dashboard.corporatesales.service.js';

/**
 * MODULAR Admin Controller
 * Clean, organized, and maintainable
 */

/**
 * Get comprehensive dashboard data - MODULAR VERSION
 */
export const getComprehensiveDashboardAdmin = async (req, res, next) => {
    try {
        // Get filters from request body
        const {
            time_range = 'month',
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            loja_id = null,
            start_date = null,
            end_date = null
        } = req.body;

        console.log('Dashboard filters received:', { time_range, year, month, loja_id, start_date, end_date });

        // Calculate date range based on filters
        let startDate, endDate;

        if (start_date && end_date) {
            // Custom date range
            startDate = new Date(start_date);
            endDate = new Date(end_date);
        } else if (time_range === 'year') {
            // Full year
            startDate = new Date(year, 0, 1);
            endDate = new Date(year, 11, 31, 23, 59, 59);
        } else if (time_range === 'month') {
            // Specific month
            startDate = new Date(year, month - 1, 1);
            endDate = new Date(year, month, 0, 23, 59, 59);
        } else {
            // Default to current month
            startDate = new Date(year, month - 1, 1);
            endDate = new Date(year, month, 0, 23, 59, 59);
        }

        console.log('Calculated date range:', { 
            startDate, 
            endDate, 
            time_range,
            forMetas: `${time_range} filter - Year: ${year}, Month: ${month}`
        });

        // Check if we have data for this period
        const [periodDataCheck] = await Promise.all([
            Promise.all([
                prisma.registro_caixa.count({
                    where: {
                        ...(loja_id ? { loja_id } : {}),
                        data: { gte: startDate, lte: endDate }
                    }
                }),
                prisma.registro_despesa.count({
                    where: {
                        ...(loja_id ? { lojaId: loja_id } : {}),
                        data: { gte: startDate, lte: endDate }
                    }
                })
            ])
        ]);

        const [periodCaixas, periodDespesas] = periodDataCheck;
        
        console.log('Period data check:', {
            periodCaixas,
            periodDespesas,
            period: `${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`
        });

        // Use modular services with filter-based date range
        const [
            currentPeriodSummary,
            monthlyData,
            storePerformance,
            expenseAnalysis,
            metaAnalysis,
            recentActivities
        ] = await Promise.all([
            // Use filtered dates and loja_id where applicable
            DashboardSummaryService.getFinancialTotals(startDate, endDate, loja_id),
            DashboardSummaryService.getMonthlyFinancialData(year, loja_id),
            DashboardStoresService.getStorePerformance(startDate, endDate, 10),
            DashboardExpensesService.getExpensesByCategory(startDate, endDate, loja_id),
            DashboardMetasService.getMetaAchievement(startDate, endDate, loja_id),
            DashboardActivityService.getRecentActivities(15, loja_id)
        ]);

        console.log('All services completed. Results summary:', {
            hasCurrentPeriodSummary: !!currentPeriodSummary,
            storePerformanceCount: storePerformance?.length || 0,
            metaAnalysisCount: metaAnalysis?.metas?.length || 0,
            expenseCategoriesCount: expenseAnalysis?.categories?.length || 0,
            recentActivitiesCount: recentActivities?.length || 0
        });

        console.log('Services results:', {
            summary: currentPeriodSummary,
            storeCount: storePerformance.length,
            metaCount: metaAnalysis.metas.length,
            activityCount: recentActivities.length,
            expenseCategoriesCount: expenseAnalysis.categories.length,
            hasChartData: {
                revenueVsExpenses: !!monthlyData && monthlyData.length > 0,
                expenseCategories: !!expenseAnalysis.chartData,
                metaAchievement: !!metaAnalysis.chartData
            }
        });

        // Prepare chart data
        const charts = {
            revenueVsExpenses: {
                labels: monthlyData.map(m => m.month),
                datasets: [{
                    label: 'Receita',
                    data: monthlyData.map(m => m.revenue),
                    backgroundColor: 'rgba(53, 162, 235, 0.5)',
                    borderColor: 'rgb(53, 162, 235)',
                    borderWidth: 1
                }, {
                    label: 'Despesas',
                    data: monthlyData.map(m => m.expenses),
                    backgroundColor: 'rgba(255, 99, 132, 0.5)',
                    borderColor: 'rgb(255, 99, 132)',
                    borderWidth: 1
                }]
            },
            expenseCategories: expenseAnalysis?.chartData || { labels: [], datasets: [] },
            metaAchievement: metaAnalysis?.chartData || { labels: [], datasets: [] }
        };

        // Get additional counts for summary
        const [storeCount, userCount] = await Promise.all([
            prisma.loja.count({ where: { ativo: true } }),
            prisma.user.count()
        ]);

        // Prepare comprehensive response
        const response = {
            summary: {
                revenueRaw: currentPeriodSummary.revenue.raw,
                expensesRaw: currentPeriodSummary.expenses.raw,
                profitRaw: currentPeriodSummary.profit.raw,
                revenueCount: currentPeriodSummary.revenue.count,
                expensesCount: currentPeriodSummary.expenses.count,
                storeCount: storeCount,
                userCount: userCount,
                metaCount: metaAnalysis?.summary?.total || metaAnalysis?.totalMetas || 0,
                completedMetaCount: metaAnalysis?.summary?.completed || metaAnalysis?.completedMetas || 0,
                revenueTrend: 0,
                expensesTrend: 0,
                profitTrend: 0
            },
            stores: storePerformance,
            metas: metaAnalysis?.metas || [],
            recentActivity: recentActivities,
            charts,
            monthlyData,
            expenseCategories: expenseAnalysis?.categories || [],
            timestamp: new Date().toISOString(),
            period: currentPeriodSummary.period
        };

        console.log('Final response summary:', {
            summaryKeys: Object.keys(response.summary),
            storeCount: response.stores.length,
            metaCount: response.metas.length,
            activityCount: response.recentActivity.length,
            hasCharts: !!response.charts
        });

        return res.status(200).json(response);
    } catch (error) {
        console.error('Error in getComprehensiveDashboardAdmin:', error);
        return res.status(500).json({
            error: 'Internal server error',
            message: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
};

/**
 * Get dashboard summary - MODULAR VERSION
 */
export const getDashboardSummaryAdmin = async (req, res, next) => {
    try {
        const {
            time_range = 'month',
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            loja_id = null
        } = req.body;

        // Calculate dates based on time_range
        let startDate, endDate;
        
        if (time_range === 'month') {
            startDate = new Date(year, month - 1, 1);
            endDate = new Date(year, month, 0, 23, 59, 59);
        } else if (time_range === 'year') {
            startDate = new Date(year, 0, 1);
            endDate = new Date(year, 11, 31, 23, 59, 59);
        } else {
            // Default to current month
            startDate = new Date(year, month - 1, 1);
            endDate = new Date(year, month, 0, 23, 59, 59);
        }

        // Use services to get data
        const [
            financialTotals,
            monthlyData,
            expenseAnalysis
        ] = await Promise.all([
            DashboardSummaryService.getFinancialTotals(startDate, endDate, loja_id),
            DashboardSummaryService.getMonthlyFinancialData(year, loja_id),
            DashboardExpensesService.getExpensesByCategory(startDate, endDate, loja_id)
        ]);

        const response = {
            summary: {
                revenueRaw: financialTotals.revenue.raw,
                expensesRaw: financialTotals.expenses.raw,
                profitRaw: financialTotals.profit.raw,
                revenueCount: financialTotals.revenue.count,
                expensesCount: financialTotals.expenses.count
            },
            monthlyData,
            expensesByCategory: expenseAnalysis.categories,
            charts: {
                expenseCategories: expenseAnalysis.chartData
            }
        };

        return res.status(200).json(response);
    } catch (error) {
        console.error('Error in getDashboardSummaryAdmin:', error);
        return res.status(500).json({
            error: 'Internal server error',
            message: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
};

/**
 * Get meta achievement data - MODULAR VERSION
 */
export const getMetaAchievementAdmin = async (req, res, next) => {
    try {
        const {
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            loja_id = null
        } = req.body;

        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0, 23, 59, 59);

        const metaAnalysis = await DashboardMetasService.getMetaAchievement(
            startDate, 
            endDate, 
            loja_id
        );

        return res.status(200).json(metaAnalysis);
    } catch (error) {
        console.error('Error in getMetaAchievementAdmin:', error);
        return res.status(500).json({
            error: 'Internal server error',
            message: error.message
        });
    }
};

/**
 * Get detailed store performance - MODULAR VERSION
 */
export const getDetailedStorePerformanceAdmin = async (req, res, next) => {
    try {
        const {
            loja_id,
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            time_range = 'month'
        } = req.body;

        console.log('getDetailedStorePerformanceAdmin called with:', { loja_id, year, month, time_range });

        if (!loja_id) {
            return res.status(400).json({ error: "Store ID is required" });
        }

        let startDate, endDate;
        
        if (time_range === 'year') {
            startDate = new Date(year, 0, 1);
            endDate = new Date(year, 11, 31, 23, 59, 59);
        } else {
            startDate = new Date(year, month - 1, 1);
            endDate = new Date(year, month, 0, 23, 59, 59);
        }

        console.log('Calculated dates for detailed store:', { startDate, endDate });

        const storeDetails = await DashboardStoresService.getDetailedStorePerformance(
            loja_id,
            startDate,
            endDate
        );

        console.log('Store details result:', storeDetails);

        return res.status(200).json(storeDetails);
    } catch (error) {
        console.error('Error in getDetailedStorePerformanceAdmin:', error);
        return res.status(500).json({
            error: 'Internal server error',
            message: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
};

/**
 * Get expense analysis - MODULAR VERSION
 */
export const getExpenseAnalysisAdmin = async (req, res, next) => {
    try {
        const {
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            loja_id = null
        } = req.body;

        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0, 23, 59, 59);

        const expenseAnalysis = await DashboardExpensesService.getExpensesByCategory(
            startDate, 
            endDate, 
            loja_id
        );

        return res.status(200).json(expenseAnalysis);
    } catch (error) {
        console.error('Error in getExpenseAnalysisAdmin:', error);
        return res.status(500).json({
            error: 'Internal server error',
            message: error.message
        });
    }
};

/**
 * Placeholder endpoints for compatibility
 */
export const getRevenueAnalysisAdmin = async (req, res, next) => {
    try {
        return res.status(200).json({ message: 'Revenue analysis endpoint - to be implemented' });
    } catch (error) {
        return res.status(500).json({ error: 'Internal server error', message: error.message });
    }
};

export const getPontoExtraPerformanceAdmin = async (req, res, next) => {
    try {
        // Get filters from request body
        const filters = req.body || {};
        
        console.log('Getting extra points performance with filters:', filters);

        const result = await getExtraPointsPerformance(filters);

        if (!result.success) {
            return res.status(400).json({
                error: result.error,
                details: result.details
            });
        }

        return res.status(200).json({
            success: true,
            data: result.data,
            message: `${result.data.length} lojas com pontos extras processadas`
        });
    } catch (error) {
        console.error('Error in getPontoExtraPerformanceAdmin:', error);
        return res.status(500).json({ 
            error: 'Internal server error', 
            message: error.message 
        });
    }
};

export const getExtraPointDetailsAdmin = async (req, res, next) => {
    try {
        const { extraPointId } = req.params;
        const filters = req.body || {};
        
        console.log('Getting extra point details for:', extraPointId, 'with filters:', filters);

        if (!extraPointId) {
            return res.status(400).json({
                error: 'ID do ponto extra é obrigatório'
            });
        }

        const result = await getExtraPointDetails(extraPointId, filters);

        if (!result.success) {
            return res.status(400).json({
                error: result.error,
                details: result.details
            });
        }

        return res.status(200).json({
            success: true,
            data: result.data
        });
    } catch (error) {
        console.error('Error in getExtraPointDetailsAdmin:', error);
        return res.status(500).json({ 
            error: 'Internal server error', 
            message: error.message 
        });
    }
};

export const getVendaCorporativaPerformanceAdmin = async (req, res, next) => {
    try {
        // Get filters from request body
        const filters = req.body || {};
        
        console.log('Getting corporate sales performance with filters:', filters);

        const result = await getCorporateSalesPerformance(filters);

        if (!result.success) {
            return res.status(400).json({
                error: result.error,
                details: result.details
            });
        }

        return res.status(200).json({
            success: true,
            data: result.data,
            message: `${result.data.length} lojas com vendas corporativas processadas`
        });
    } catch (error) {
        console.error('Error in getVendaCorporativaPerformanceAdmin:', error);
        return res.status(500).json({ 
            error: 'Internal server error', 
            message: error.message 
        });
    }
};

export const getCorporateSaleDetailsAdmin = async (req, res, next) => {
    try {
        const { corporateSaleId } = req.params;
        const filters = req.body || {};
        
        console.log('Getting corporate sale details for:', corporateSaleId, 'with filters:', filters);

        if (!corporateSaleId) {
            return res.status(400).json({
                error: 'ID da venda corporativa é obrigatório'
            });
        }

        const result = await getCorporateSaleDetails(corporateSaleId, filters);

        if (!result.success) {
            return res.status(400).json({
                error: result.error,
                details: result.details
            });
        }

        return res.status(200).json({
            success: true,
            data: result.data
        });
    } catch (error) {
        console.error('Error in getCorporateSaleDetailsAdmin:', error);
        return res.status(500).json({ 
            error: 'Internal server error', 
            message: error.message 
        });
    }
};

export default {
    getComprehensiveDashboardAdmin,
    getDashboardSummaryAdmin,
    getMetaAchievementAdmin,
    getDetailedStorePerformanceAdmin,
    getExpenseAnalysisAdmin,
    getRevenueAnalysisAdmin,
    getPontoExtraPerformanceAdmin,
    getExtraPointDetailsAdmin,
    getVendaCorporativaPerformanceAdmin,
    getCorporateSaleDetailsAdmin
};
