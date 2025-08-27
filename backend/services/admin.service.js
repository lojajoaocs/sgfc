import { centsToMoneyBRL } from "./moneyToCents.service.js";

/**
 * Build where clause for queries based on filters
 */
export const buildWhereClause = (loja_id, startDate, endDate, include_ponto_extra, include_venda_corporativa, entityType = null) => {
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

    return whereClause;
};

/**
 * Calculate trend percentage between current and previous values
 */
export const calculateTrend = (current, previous) => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
};

/**
 * Calculate date range based on parameters
 */
export const calculateDateRange = (time_range, comparison_type, year, month, start_date, end_date) => {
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
 * Format relative time for display
 */
export const formatRelativeTime = (date) => {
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
 * Prepare chart data for dashboard
 */
export const prepareChartData = (monthlyData, expenseCategories, metas, year, lojas = []) => {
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

    // Meta achievement chart - 1 bar per store showing percentage up to 170%
    // Create array with all lojas, adding meta data where exists
    const lojasWithMetas = lojas.map(loja => {
        const metaForLoja = metas.find(meta => meta.store === loja.nome);
        if (metaForLoja) {
            return {
                ...metaForLoja,
                loja: loja.nome
            };
        } else {
            return {
                id: `no-meta-${loja.id}`,
                name: `${loja.nome} - Sem meta`,
                store: loja.nome,
                loja: loja.nome,
                target: 0,
                achieved: 0,
                achievementPercentage: 0,
                hasMeta: false
            };
        }
    });

    const metaAchievementChart = {
        labels: lojasWithMetas.map(item => item.loja),
        datasets: [
            {
                label: 'Progresso das Metas (%)',
                data: lojasWithMetas.map(item => {
                    if (!item.hasMeta && item.hasMeta !== undefined) {
                        return 0; // No meta
                    }
                    const percentage = item.target > 0 ? (item.achieved / item.target) * 100 : 0;
                    return Math.min(170, percentage); // Cap at 170% (Desafio level)
                }),
                backgroundColor: lojasWithMetas.map(item => {
                    if (!item.hasMeta && item.hasMeta !== undefined) {
                        return 'rgba(201, 203, 207, 0.3)'; // No meta - Light Gray
                    }
                    const percentage = item.target > 0 ? (item.achieved / item.target) * 100 : 0;
                    if (percentage >= 169) return 'rgba(255, 99, 132, 0.6)'; // Desafio - Red
                    if (percentage >= 130) return 'rgba(255, 205, 86, 0.6)'; // Super Meta - Yellow  
                    if (percentage >= 100) return 'rgba(75, 192, 192, 0.6)'; // Meta - Green
                    if (percentage >= 80) return 'rgba(54, 162, 235, 0.6)';  // Próxima - Blue
                    return 'rgba(201, 203, 207, 0.6)'; // Em Progresso - Gray
                }),
                borderColor: lojasWithMetas.map(item => {
                    if (!item.hasMeta && item.hasMeta !== undefined) {
                        return 'rgba(201, 203, 207, 0.8)'; // No meta - Gray border
                    }
                    const percentage = item.target > 0 ? (item.achieved / item.target) * 100 : 0;
                    if (percentage >= 169) return 'rgba(255, 99, 132, 1)';
                    if (percentage >= 130) return 'rgba(255, 205, 86, 1)';
                    if (percentage >= 100) return 'rgba(75, 192, 192, 1)';
                    if (percentage >= 80) return 'rgba(54, 162, 235, 1)';
                    return 'rgba(201, 203, 207, 1)';
                }),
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

export const formatMonetaryValues = (data) => {
    if (!data) return data;

    // Format simple numeric values
    if (typeof data === 'number') {
        return centsToMoneyBRL(data);
    }

    // Format arrays
    if (Array.isArray(data)) {
        return data.map(item => formatMonetaryValues(item));
    }

    // Format objects
    if (typeof data === 'object' && data !== null) {
        const formattedData = { ...data };

        for (const key in formattedData) {
            // Format monetary fields
            if (['valor', 'total', 'revenue', 'expenses', 'profit', 'target', 'achieved'].includes(key) &&
                typeof formattedData[key] === 'number') {
                // Continuing from where we left off in formatMonetaryValues function
                formattedData[key] = centsToMoneyBRL(formattedData[key]);
            }
            // Recursively format nested objects and arrays
            else if (typeof formattedData[key] === 'object' && formattedData[key] !== null) {
                formattedData[key] = formatMonetaryValues(formattedData[key]);
            }
        }

        return formattedData;
    }

    return data;
};

export const getMetaAnalysisData = (metas) => {
    // Ensure metas is an array
    if (!Array.isArray(metas)) {
        return {
            totalMetas: 0,
            completedMetas: 0,
            completionRate: 0,
            totalTarget: 0,
            totalAchieved: 0,
            achievementRate: 0,
            metasByStore: [],
            metasByType: []
        };
    }

    // Calculate summary metrics
    const totalMetas = metas.length;
    const completedMetas = metas.filter(meta => meta && meta.isCompleted).length;
    const completionRate = totalMetas > 0 ? (completedMetas / totalMetas) * 100 : 0;

    const totalTarget = metas.reduce((sum, meta) => sum + (meta && meta.target ? meta.target : 0), 0);
    const totalAchieved = metas.reduce((sum, meta) => sum + (meta && meta.achieved ? meta.achieved : 0), 0);
    const achievementRate = totalTarget > 0 ? (totalAchieved / totalTarget) * 100 : 0;

    // Group metas by store - with additional checks
    const metasByStore = metas.reduce((acc, meta) => {
        // Skip if meta or meta.store is undefined/null
        if (!meta || !meta.store) return acc;

        // Use a default ID if store.id is missing
        const storeId = meta.store.id || meta.store.loja_id || 'unknown';
        const storeName = meta.store.nome || meta.store.name || 'Unknown Store';

        if (!acc[storeId]) {
            acc[storeId] = {
                id: storeId,
                name: storeName,
                totalMetas: 0,
                completedMetas: 0,
                completionRate: 0,
                totalTarget: 0,
                totalAchieved: 0,
                achievementRate: 0
            };
        }

        acc[storeId].totalMetas += 1;
        acc[storeId].completedMetas += meta.isCompleted ? 1 : 0;
        acc[storeId].totalTarget += meta.target || 0;
        acc[storeId].totalAchieved += meta.achieved || 0;

        // Calculate rates
        acc[storeId].completionRate = (acc[storeId].completedMetas / acc[storeId].totalMetas) * 100;
        acc[storeId].achievementRate = acc[storeId].totalTarget > 0
            ? (acc[storeId].totalAchieved / acc[storeId].totalTarget) * 100
            : 0;

        return acc;
    }, {});

    // Convert metasByStore from object to array
    const metasByStoreArray = Object.values(metasByStore);

    // Group metas by type (if type information is available)
    const metasByType = metas.reduce((acc, meta) => {
        if (!meta) return acc;

        const type = meta.type || 'General';

        if (!acc[type]) {
            acc[type] = {
                type,
                totalMetas: 0,
                completedMetas: 0,
                completionRate: 0,
                totalTarget: 0,
                totalAchieved: 0,
                achievementRate: 0
            };
        }

        acc[type].totalMetas += 1;
        acc[type].completedMetas += meta.isCompleted ? 1 : 0;
        acc[type].totalTarget += meta.target || 0;
        acc[type].totalAchieved += meta.achieved || 0;

        // Calculate rates
        acc[type].completionRate = (acc[type].completedMetas / acc[type].totalMetas) * 100;
        acc[type].achievementRate = acc[type].totalTarget > 0
            ? (acc[type].totalAchieved / acc[type].totalTarget) * 100
            : 0;

        return acc;
    }, {});

    // Convert metasByType from object to array
    const metasByTypeArray = Object.values(metasByType);

    return {
        totalMetas,
        completedMetas,
        completionRate,
        totalTarget,
        totalAchieved,
        achievementRate,
        metasByStore: metasByStoreArray,
        metasByType: metasByTypeArray
    };
};

