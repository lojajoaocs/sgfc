import prisma from "../db/db.js";

// Helper function to format date ranges
const getDateRange = (startDate, endDate) => {
    const start = startDate ? new Date(startDate) : new Date();
    const end = endDate ? new Date(endDate) : new Date();

    // Ensure start date is at the beginning of the day
    start.setHours(0, 0, 0, 0);

    // Ensure end date is at the end of the day
    end.setHours(23, 59, 59, 999);

    return { start, end };
};

// Get store performance summary
export const getStorePerformance = async (req, res) => {
    try {
        const { id, startDate, endDate, compareWithPrevious, dateRange } = req.body;

        // Validate store ID
        const store = await prisma.loja.findUnique({
            where: { id }
        });

        if (!store) {
            return res.status(404).json({ error: 'Loja não encontrada' });
        }

        // Get date range
        const { start, end } = getDateRange(startDate, endDate);

        // Calculate previous period for comparison if requested
        let prevStart, prevEnd;
        if (compareWithPrevious) {
            const periodLength = end.getTime() - start.getTime();
            prevEnd = new Date(start);
            prevStart = new Date(start.getTime() - periodLength);
        }

        // Get caixa records for the store in the date range
        const caixaRecords = await prisma.registro_caixa.findMany({
            where: {
                loja_id: id,
                data: {
                    gte: start,
                    lte: end
                }
            },
            include: {
                categoriaPagamento: true
            }
        });

        // Get despesa records for the store in the date range
        const despesaRecords = await prisma.registro_despesa.findMany({
            where: {
                loja_id: id,
                data: {
                    gte: start,
                    lte: end
                }
            },
            include: {
                tipoDespesa: {
                    include: {
                        categoriaDespesa: true
                    }
                }
            }
        });

        // Calculate revenue, expenses, and profit
        const revenue = caixaRecords.reduce((sum, record) => sum + Number(record.valor), 0);
        const expenses = despesaRecords.reduce((sum, record) => sum + Number(record.valor), 0);
        const netProfit = revenue - expenses;
        const transactions = caixaRecords.length;
        const averageTicket = transactions > 0 ? revenue / transactions : 0;

        // Calculate previous period metrics if requested
        let revenueTrend = 0;
        let expenseTrend = 0;
        let profitTrend = 0;
        let ticketTrend = 0;

        if (compareWithPrevious) {
            // Get previous period caixa records
            const prevCaixaRecords = await prisma.registro_caixa.findMany({
                where: {
                    loja_id: id,
                    data: {
                        gte: prevStart,
                        lte: prevEnd
                    }
                }
            });

            // Get previous period despesa records
            const prevDespesaRecords = await prisma.registro_despesa.findMany({
                where: {
                    loja_id: id,
                    data: {
                        gte: prevStart,
                        lte: prevEnd
                    }
                }
            });

            // Calculate previous period metrics
            const prevRevenue = prevCaixaRecords.reduce((sum, record) => sum + Number(record.valor), 0);
            const prevExpenses = prevDespesaRecords.reduce((sum, record) => sum + Number(record.valor), 0);
            const prevNetProfit = prevRevenue - prevExpenses;
            const prevTransactions = prevCaixaRecords.length;
            const prevAverageTicket = prevTransactions > 0 ? prevRevenue / prevTransactions : 0;

            // Calculate trends (percentage change)
            revenueTrend = prevRevenue > 0 ? ((revenue - prevRevenue) / prevRevenue) * 100 : 0;
            expenseTrend = prevExpenses > 0 ? ((expenses - prevExpenses) / prevExpenses) * 100 : 0;
            profitTrend = prevNetProfit > 0 ? ((netProfit - prevNetProfit) / prevNetProfit) * 100 : 0;
            ticketTrend = prevAverageTicket > 0 ? ((averageTicket - prevAverageTicket) / prevAverageTicket) * 100 : 0;
        }

        // Group data by month for chart
        const monthlyData = [];
        const months = {};

        // Process caixa records by month
        caixaRecords.forEach(record => {
            const date = new Date(record.data);
            const monthKey = `${date.getFullYear()}-${date.getMonth() + 1}`;
            const monthName = date.toLocaleString('pt-BR', { month: 'short', year: 'numeric' });

            if (!months[monthKey]) {
                months[monthKey] = {
                    month: monthName,
                    revenue: 0,
                    expenses: 0,
                    profit: 0,
                    transactions: 0
                };
            }

            months[monthKey].revenue += Number(record.valor);
            months[monthKey].transactions += 1;
        });

        // Process despesa records by month
        despesaRecords.forEach(record => {
            const date = new Date(record.data);
            const monthKey = `${date.getFullYear()}-${date.getMonth() + 1}`;
            const monthName = date.toLocaleString('pt-BR', { month: 'short', year: 'numeric' });

            if (!months[monthKey]) {
                months[monthKey] = {
                    month: monthName,
                    revenue: 0,
                    expenses: 0,
                    profit: 0,
                    transactions: 0
                };
            }

            months[monthKey].expenses += Number(record.valor);
        });

        // Calculate profit for each month and add to monthlyData array
        Object.values(months).forEach(month => {
            month.profit = month.revenue - month.expenses;
            monthlyData.push(month);
        });

        // Sort monthly data by date
        monthlyData.sort((a, b) => {
            const aDate = new Date(a.month);
            const bDate = new Date(b.month);
            return aDate - bDate;
        });

        // Return the performance data
        return res.status(200).json({
            summary: {
                revenue,
                expenses,
                netProfit,
                transactions,
                averageTicket,
                revenueTrend: Math.round(revenueTrend * 10) / 10, // Round to 1 decimal place
                expenseTrend: Math.round(expenseTrend * 10) / 10,
                profitTrend: Math.round(profitTrend * 10) / 10,
                ticketTrend: Math.round(ticketTrend * 10) / 10
            },
            monthlyData,
            store
        });

    } catch (error) {
        console.error('Error getting store performance:', error);
        return res.status(500).json({ error: 'Erro ao obter desempenho da loja' });
    }
};

// Get store employees performance
export const getStoreEmployees = async (req, res) => {
    try {
        const { id, startDate, endDate } = req.body;

        // Validate store ID
        const store = await prisma.loja.findUnique({
            where: { id }
        });

        if (!store) {
            return res.status(404).json({ error: 'Loja não encontrada' });
        }

        // Get date range
        const { start, end } = getDateRange(startDate, endDate);

        // Get all employees for the store
        const lojaFuncionarios = await prisma.loja_funcionario.findMany({
            where: {
                loja_id: id
            },
            include: {
                user: true,
                funcao: true
            }
        });

        // Get caixa records for the store in the date range
        const caixaRecords = await prisma.registro_caixa.findMany({
            where: {
                loja_id: id,
                data: {
                    gte: start,
                    lte: end
                }
            },
            include: {
                usuario: true
            }
        });

        // Calculate total revenue for the store
        const totalRevenue = caixaRecords.reduce((sum, record) => sum + Number(record.valor), 0);

        // Group caixa records by employee
        const employeePerformance = {};

        caixaRecords.forEach(record => {
            const userId = record.usuario_id;

            if (!employeePerformance[userId]) {
                employeePerformance[userId] = {
                    id: userId,
                    name: record.usuario?.username || 'Desconhecido',
                    revenue: 0,
                    transactions: 0
                };
            }

            employeePerformance[userId].revenue += Number(record.valor);
            employeePerformance[userId].transactions += 1;
        });

        // Convert to array and sort by revenue
        const topEmployees = Object.values(employeePerformance)
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 10); // Get top 10 employees

        return res.status(200).json(topEmployees);

    } catch (error) {
        console.error('Error getting store employees:', error);
        return res.status(500).json({ error: 'Erro ao obter dados dos funcionários da loja' });
    }
};

// Get store payment methods
export const getStorePaymentMethods = async (req, res) => {
    try {
        const { id, startDate, endDate } = req.body;

        // Validate store ID
        const store = await prisma.loja.findUnique({
            where: { id }
        });

        if (!store) {
            return res.status(404).json({ error: 'Loja não encontrada' });
        }

        // Get date range
        const { start, end } = getDateRange(startDate, endDate);

        // Get caixa records for the store in the date range
        const caixaRecords = await prisma.registro_caixa.findMany({
            where: {
                loja_id: id,
                data: {
                    gte: start,
                    lte: end
                }
            },
            include: {
                tipoPagamento: true
            }
        });

        // Calculate total revenue
        const totalRevenue = caixaRecords.reduce((sum, record) => sum + Number(record.valor), 0);

        // Group by payment method
        const paymentMethodsMap = {};

        caixaRecords.forEach(record => {
            const methodId = record.tipo_pagamento_id;
            const methodName = record.tipoPagamento?.nome || 'Desconhecido';

            if (!paymentMethodsMap[methodId]) {
                paymentMethodsMap[methodId] = {
                    id: methodId,
                    method: methodName,
                    amount: 0,
                    count: 0
                };
            }

            paymentMethodsMap[methodId].amount += Number(record.valor);
            paymentMethodsMap[methodId].count += 1;
        });

        // Convert to array and calculate percentages
        const paymentMethods = Object.values(paymentMethodsMap).map(method => ({
            ...method,
            percentage: totalRevenue > 0 ? Math.round((method.amount / totalRevenue) * 1000) / 10 : 0
        }));

        // Sort by amount
        paymentMethods.sort((a, b) => b.amount - a.amount);

        return res.status(200).json(paymentMethods);

    } catch (error) {
        console.error('Error getting store payment methods:', error);
        return res.status(500).json({ error: 'Erro ao obter dados dos métodos de pagamento da loja' });
    }
};
