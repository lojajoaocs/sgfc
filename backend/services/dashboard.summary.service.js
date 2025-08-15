import prisma from '../db/db.js';
import { centsToMoneyBRL } from './moneytocents.service.js';

/**
 * Dashboard Summary Service
 * Handles financial summaries and totals
 */
export class DashboardSummaryService {
    
    /**
     * Get financial totals for a date range
     */
    static async getFinancialTotals(startDate, endDate, lojaId = null) {
        console.log('Getting financial totals for period:', { startDate, endDate, lojaId });
        
        const caixaWhere = {
            data: { gte: startDate, lte: endDate }
        };
        
        const despesaWhere = {
            data: { gte: startDate, lte: endDate }
        };

        // Add loja filter if specified
        if (lojaId) {
            caixaWhere.loja_id = lojaId;
            despesaWhere.lojaId = lojaId;
        }

        console.log('Query filters:', { caixaWhere, despesaWhere });

        // Execute queries in parallel
        const [caixaData, despesaData] = await Promise.all([
            prisma.registro_Caixa.aggregate({
                where: caixaWhere,
                _sum: { valor: true },
                _count: true
            }),
            prisma.registro_Despesa.aggregate({
                where: despesaWhere,
                _sum: { valor: true },
                _count: true
            })
        ]);

        const revenue = Number(caixaData._sum.valor || 0);
        const expenses = Number(despesaData._sum.valor || 0);
        const profit = revenue - expenses;

        console.log('Financial totals calculated:', {
            revenue,
            expenses,
            profit,
            revenueInReais: revenue / 100,
            expensesInReais: expenses / 100,
            profitInReais: profit / 100
        });

        return {
            revenue: {
                total: revenue,
                formatted: centsToMoneyBRL(revenue),
                raw: revenue / 100,
                count: caixaData._count || 0
            },
            expenses: {
                total: expenses,
                formatted: centsToMoneyBRL(expenses),
                raw: expenses / 100,
                count: despesaData._count || 0
            },
            profit: {
                total: profit,
                formatted: centsToMoneyBRL(profit),
                raw: profit / 100
            }
        };
    }

    /**
     * Get monthly financial data for charts
     */
    static async getMonthlyFinancialData(year, lojaId = null) {
        const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
        const monthlyData = [];

        for (let month = 0; month < 12; month++) {
            const startDate = new Date(year, month, 1);
            const endDate = new Date(year, month + 1, 0, 23, 59, 59);

            try {
                const totals = await this.getFinancialTotals(startDate, endDate, lojaId);
                monthlyData.push({
                    month: months[month],
                    monthNumber: month + 1,
                    year,
                    revenue: totals.revenue.raw,
                    expenses: totals.expenses.raw,
                    profit: totals.profit.raw
                });
            } catch (error) {
                console.error(`Error fetching data for month ${month + 1}:`, error);
                monthlyData.push({
                    month: months[month],
                    monthNumber: month + 1,
                    year,
                    revenue: 0,
                    expenses: 0,
                    profit: 0
                });
            }
        }

        return monthlyData;
    }

    /**
     * Get current period summary
     */
    static async getCurrentPeriodSummary() {
        const currentYear = new Date().getFullYear();
        const currentMonth = new Date().getMonth() + 1;
        const startOfMonth = new Date(currentYear, currentMonth - 1, 1);
        const endOfMonth = new Date(currentYear, currentMonth, 0, 23, 59, 59);

        const [financialTotals, storeCount, userCount, metaCount] = await Promise.all([
            this.getFinancialTotals(startOfMonth, endOfMonth),
            prisma.loja.count({ where: { ativo: true } }),
            prisma.user.count(),
            prisma.meta.count({ where: { ativo: true } })
        ]);

        return {
            ...financialTotals,
            storeCount,
            userCount,
            metaCount,
            period: {
                year: currentYear,
                month: currentMonth,
                startDate: startOfMonth,
                endDate: endOfMonth
            }
        };
    }
}
