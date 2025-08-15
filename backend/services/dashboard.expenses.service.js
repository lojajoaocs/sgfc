import prisma from '../db/db.js';
import { centsToMoneyBRL } from './moneytocents.service.js';

/**
 * Dashboard Expenses Service
 * Handles expense analysis and categorization
 */
export class DashboardExpensesService {
    
    /**
     * Get expenses grouped by tipo_despesa for charts
     */
    static async getExpensesByCategory(startDate, endDate, lojaId = null) {
        console.log('Getting expenses by category for period:', { startDate, endDate, lojaId });
        
        // First check total expenses in database
        const totalExpenses = await prisma.registro_Despesa.count();
        console.log('Total expenses in database:', totalExpenses);
        
        // Use broader date range if no data in current period
        let whereClause = {
            data: { gte: startDate, lte: endDate }
        };

        if (lojaId) {
            whereClause.lojaId = lojaId;
        }

        try {
            // Group expenses by tipo_despesa
            let expensesByTipo = await prisma.registro_Despesa.groupBy({
                by: ['tipo_despesa_id'],
                where: whereClause,
                _sum: { valor: true },
                _count: true
            });

            console.log('Expenses by tipo (filtered):', expensesByTipo);

            // Don't remove date filters - respect the filter selection
            // If no data found, return empty result instead of ignoring filters

            if (!expensesByTipo || expensesByTipo.length === 0) {
                return {
                    categories: [],
                    chartData: {
                        labels: ['Nenhuma despesa encontrada'],
                        datasets: [{
                            label: 'Despesas por Tipo',
                            data: [0],
                            backgroundColor: ['rgba(200, 200, 200, 0.5)']
                        }]
                    }
                };
            }

            // Get tipo_despesa names
            const tipoIds = expensesByTipo
                .map(item => item.tipo_despesa_id)
                .filter(id => id);

            if (tipoIds.length === 0) {
                const totalAmount = expensesByTipo.reduce((sum, item) => sum + (item._sum.valor || 0), 0);
                return {
                    categories: [{
                        id: 'sem-categoria',
                        name: 'Sem categoria definida',
                        total: totalAmount,
                        formatted: centsToMoneyBRL(totalAmount),
                        raw: totalAmount / 100,
                        count: expensesByTipo.reduce((sum, item) => sum + (item._count || 0), 0)
                    }],
                    chartData: {
                        labels: ['Sem categoria definida'],
                        datasets: [{
                            label: 'Despesas por Tipo',
                            data: [totalAmount / 100],
                            backgroundColor: ['rgba(255, 99, 132, 0.5)']
                        }]
                    }
                };
            }

            const tiposDespesa = await prisma.tipo_Despesa.findMany({
                where: { id: { in: tipoIds } },
                select: { id: true, nome: true }
            });

            const tipoMap = new Map(tiposDespesa.map(tipo => [tipo.id, tipo.nome]));

            // Format categories data
            const categories = expensesByTipo.map(item => {
                const total = item._sum.valor || 0;
                return {
                    id: item.tipo_despesa_id,
                    name: tipoMap.get(item.tipo_despesa_id) || 'Sem Categoria',
                    total,
                    formatted: centsToMoneyBRL(total),
                    raw: total / 100,
                    count: item._count || 0
                };
            }).sort((a, b) => b.total - a.total);

            // Format chart data
            const backgroundColor = [
                'rgba(255, 99, 132, 0.5)',
                'rgba(54, 162, 235, 0.5)',
                'rgba(255, 206, 86, 0.5)',
                'rgba(75, 192, 192, 0.5)',
                'rgba(153, 102, 255, 0.5)',
                'rgba(255, 159, 64, 0.5)',
                'rgba(199, 199, 199, 0.5)',
                'rgba(83, 102, 255, 0.5)'
            ];

            const chartData = {
                labels: categories.map(cat => cat.name),
                datasets: [{
                    label: 'Despesas por Tipo',
                    data: categories.map(cat => cat.raw),
                    backgroundColor: backgroundColor.slice(0, categories.length),
                    borderColor: backgroundColor.slice(0, categories.length).map(color => color.replace('0.5', '1')),
                    borderWidth: 1
                }]
            };

            return { categories, chartData };
        } catch (error) {
            console.error('Error in getExpensesByCategory:', error);
            return {
                categories: [],
                chartData: {
                    labels: ['Erro ao carregar'],
                    datasets: [{
                        label: 'Despesas por Tipo',
                        data: [0],
                        backgroundColor: ['rgba(255, 0, 0, 0.5)']
                    }]
                }
            };
        }
    }

    /**
     * Get top expenses for a period
     */
    static async getTopExpenses(startDate, endDate, lojaId = null, limit = 10) {
        const whereClause = {
            data: { gte: startDate, lte: endDate }
        };

        if (lojaId) {
            whereClause.lojaId = lojaId;
        }

        const expenses = await prisma.registro_Despesa.findMany({
            where: whereClause,
            include: {
                loja: true,
                usuario: true,
                tipoDespesa: true
            },
            orderBy: { valor: 'desc' },
            take: limit
        });

        return expenses.map(expense => ({
            id: expense.id,
            description: expense.descricao || 'Sem descrição',
            value: {
                total: Number(expense.valor),
                formatted: centsToMoneyBRL(Number(expense.valor)),
                raw: Number(expense.valor) / 100
            },
            date: expense.data,
            store: expense.loja?.nome || 'N/A',
            user: expense.usuario?.username || 'Sistema',
            type: expense.tipoDespesa?.nome || 'Sem tipo'
        }));
    }

    /**
     * Get expense trends comparison
     */
    static async getExpenseTrends(startDate, endDate, comparisonStartDate, comparisonEndDate, lojaId = null) {
        const whereClause = {
            data: { gte: startDate, lte: endDate }
        };

        const comparisonWhereClause = {
            data: { gte: comparisonStartDate, lte: comparisonEndDate }
        };

        if (lojaId) {
            whereClause.lojaId = lojaId;
            comparisonWhereClause.lojaId = lojaId;
        }

        const [currentExpenses, comparisonExpenses] = await Promise.all([
            prisma.registro_Despesa.aggregate({
                where: whereClause,
                _sum: { valor: true }
            }),
            prisma.registro_Despesa.aggregate({
                where: comparisonWhereClause,
                _sum: { valor: true }
            })
        ]);

        const current = Number(currentExpenses._sum.valor || 0);
        const comparison = Number(comparisonExpenses._sum.valor || 0);
        const trend = comparison > 0 ? ((current - comparison) / comparison) * 100 : 0;

        return {
            current: {
                total: current,
                formatted: centsToMoneyBRL(current),
                raw: current / 100
            },
            comparison: {
                total: comparison,
                formatted: centsToMoneyBRL(comparison),
                raw: comparison / 100
            },
            trend: Math.round(trend * 100) / 100,
            isIncreasing: trend > 0
        };
    }
}
