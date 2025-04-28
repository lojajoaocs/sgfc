import prisma from "../db/db.js";
// Helper function to calculate percent change
const calculatePercentChange = (current, previous) => {
    if (!previous) return 0;
    return ((current - previous) / Math.abs(previous)) * 100;
};

// Get dashboard summary data
export const getDashboardSummaryAdmin = async (req, res, next) => {
    try {
        const {
            time_range = 'month',
            comparison_type = 'year',
            loja_id,
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            start_date,
            end_date,
            include_ponto_extra = true,
            include_venda_corporativa = true
        } = req.body;

        // Build date filters
        const dateFilter = {};
        const comparisonDateFilter = {};

        if (time_range === 'custom' && start_date && end_date) {
            // Custom date range
            dateFilter.gte = new Date(`${start_date}T00:00:00-03:00`);
            dateFilter.lte = new Date(`${end_date}T23:59:59-03:00`);

            // Calculate comparison period based on comparison_type
            if (comparison_type === 'previous') {
                const duration = new Date(end_date) - new Date(start_date);
                const comparisonEndDate = new Date(start_date);
                comparisonEndDate.setDate(comparisonEndDate.getDate() - 1);
                const comparisonStartDate = new Date(comparisonEndDate);
                comparisonStartDate.setTime(comparisonStartDate.getTime() - duration);

                comparisonDateFilter.gte = comparisonStartDate;
                comparisonDateFilter.lte = comparisonEndDate;
            } else if (comparison_type === 'year') {
                comparisonDateFilter.gte = new Date(dateFilter.gte);
                comparisonDateFilter.lte = new Date(dateFilter.lte);
                comparisonDateFilter.gte.setFullYear(comparisonDateFilter.gte.getFullYear() - 1);
                comparisonDateFilter.lte.setFullYear(comparisonDateFilter.lte.getFullYear() - 1);
            }
        } else if (time_range === 'month') {
            // Monthly data
            const startDate = new Date(year, month - 1, 1);
            const endDate = new Date(year, month, 0);
            dateFilter.gte = startDate;
            dateFilter.lte = endDate;

            if (comparison_type === 'previous') {
                const prevMonth = month === 1 ? 12 : month - 1;
                const prevYear = month === 1 ? year - 1 : year;
                const prevStartDate = new Date(prevYear, prevMonth - 1, 1);
                const prevEndDate = new Date(prevYear, prevMonth, 0);
                comparisonDateFilter.gte = prevStartDate;
                comparisonDateFilter.lte = prevEndDate;
            } else if (comparison_type === 'year') {
                comparisonDateFilter.gte = new Date(year - 1, month - 1, 1);
                comparisonDateFilter.lte = new Date(year - 1, month, 0);
            }
        } else if (time_range === 'year') {
            // Yearly data
            dateFilter.gte = new Date(year, 0, 1);
            dateFilter.lte = new Date(year, 11, 31);

            if (comparison_type === 'previous') {
                comparisonDateFilter.gte = new Date(year - 1, 0, 1);
                comparisonDateFilter.lte = new Date(year - 1, 11, 31);
            } else if (comparison_type === 'year') {
                comparisonDateFilter.gte = new Date(year - 2, 0, 1);
                comparisonDateFilter.lte = new Date(year - 2, 11, 31);
            }
        }

        // Build store filter
        const storeFilter = loja_id ? { loja_id } : {};

        // Query for current period revenue
        const revenueQuery = {
            where: {
                data: dateFilter,
                ...storeFilter,
                sistema: false // Only user-entered data
            },
            _sum: {
                valor: true
            },
            _count: {
                id: true
            }
        };

        // Query for current period expenses
        const expensesQuery = {
            where: {
                data: dateFilter,
                ...(loja_id ? { lojaId: loja_id } : {}),
            },
            _sum: {
                valor: true
            }
        };

        // Query for comparison period revenue
        const comparisonRevenueQuery = {
            where: {
                data: comparisonDateFilter,
                ...storeFilter,
                sistema: false
            },
            _sum: {
                valor: true
            },
            _count: {
                id: true
            }
        };

        // Query for comparison period expenses
        const comparisonExpensesQuery = {
            where: {
                data: comparisonDateFilter,
                ...(loja_id ? { lojaId: loja_id } : {}),
            },
            _sum: {
                valor: true
            }
        };

        // Execute queries
        const [
            revenueData,
            expensesData,
            comparisonRevenueData,
            comparisonExpensesData
        ] = await Promise.all([
            prisma.registro_Caixa.aggregate(revenueQuery),
            prisma.registro_Despesa.aggregate(expensesQuery),
            prisma.registro_Caixa.aggregate(comparisonRevenueQuery),
            prisma.registro_Despesa.aggregate(comparisonExpensesQuery)
        ]);

        // Calculate summary metrics
        const totalRevenue = revenueData._sum.valor || 0;
        const totalExpenses = expensesData._sum.valor || 0;
        const netProfit = totalRevenue - totalExpenses;
        const totalTransactions = revenueData._count.id || 0;
        const averageTicket = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

        // Calculate comparison metrics
        const comparisonTotalRevenue = comparisonRevenueData._sum.valor || 0;
        const comparisonTotalExpenses = comparisonExpensesData._sum.valor || 0;
        const comparisonNetProfit = comparisonTotalRevenue - comparisonTotalExpenses;
        const comparisonTotalTransactions = comparisonRevenueData._count.id || 0;
        const comparisonAverageTicket = comparisonTotalTransactions > 0 ? comparisonTotalRevenue / comparisonTotalTransactions : 0;

        // Calculate revenue by store
        const revenueByStore = await prisma.registro_Caixa.groupBy({
            by: ['loja_id'],
            where: {
                data: dateFilter,
                sistema: false
            },
            _sum: {
                valor: true
            },
            _count: {
                id: true
            }
        });

        // Get store details and join with revenue data
        const stores = await prisma.loja.findMany({
            select: {
                id: true,
                nome: true,
                codigo: true
            }
        });

        // Get expenses by store
        const expensesByStore = await prisma.registro_Despesa.groupBy({
            by: ['lojaId'],
            where: {
                data: dateFilter,
            },
            _sum: {
                valor: true
            }
        });

        // Combine revenue and expense data by store
        const storePerformance = stores.map(store => {
            const storeRevenue = revenueByStore.find(r => r.loja_id === store.id);
            const storeExpenses = expensesByStore.find(e => e.lojaId === store.id);

            const revenue = storeRevenue?._sum.valor || 0;
            const expenses = storeExpenses?._sum.valor || 0;
            const netProfit = revenue - expenses;
            const transactions = storeRevenue?._count.id || 0;
            const averageTicket = transactions > 0 ? revenue / transactions : 0;

            return {
                store_id: store.id,
                store_name: store.nome,
                store_code: store.codigo,
                revenue,
                expenses,
                net_profit: netProfit,
                transactions,
                average_ticket: averageTicket,
                profit_margin: revenue > 0 ? (netProfit / revenue) * 100 : 0
            };
        });

        // Sort stores by net profit for top/worst performers
        const sortedStores = [...storePerformance].sort((a, b) => b.net_profit - a.net_profit);
        const topStores = sortedStores.slice(0, 5);
        const worstStores = [...sortedStores].sort((a, b) => a.net_profit - b.net_profit).slice(0, 5);

        // Get expenses by category
        const expensesByCategory = await prisma.registro_Despesa.groupBy({
            by: ['categoria_despesa_id'],
            where: {
                data: dateFilter,
                ...(loja_id ? { lojaId: loja_id } : {}),
            },
            _sum: {
                valor: true
            }
        });

        // Get category details
        const categories = await prisma.categoria_Despesa.findMany({
            select: {
                id: true,
                nome: true
            }
        });

        // Combine category data
        const expenseCategories = expensesByCategory.map(expense => {
            const category = categories.find(c => c.id === expense.categoria_despesa_id);
            return {
                category_id: expense.categoria_despesa_id,
                category_name: category?.nome || 'Sem categoria',
                amount: expense._sum.valor || 0
            };
        }).sort((a, b) => b.amount - a.amount);

        // Get monthly data for the selected year
        const monthlyData = [];
        for (let m = 1; m <= 12; m++) {
            const startDate = new Date(year, m - 1, 1);
            const endDate = new Date(year, m, 0);

            const [monthRevenue, monthExpenses, prevYearRevenue, prevYearExpenses] = await Promise.all([
                prisma.registro_Caixa.aggregate({
                    where: {
                        data: {
                            gte: startDate,
                            lte: endDate
                        },
                        ...storeFilter,
                        sistema: false
                    },
                    _sum: {
                        valor: true
                    }
                }),
                prisma.registro_Despesa.aggregate({
                    where: {
                        data: {
                            gte: startDate,
                            lte: endDate
                        },
                        ...(storeFilter.loja_id ? { lojaId: storeFilter.loja_id } : {}),
                    },
                    _sum: {
                        valor: true
                    }
                }),
                prisma.registro_Caixa.aggregate({
                    where: {
                        data: {
                            gte: new Date(year - 1, m - 1, 1),
                            lte: new Date(year - 1, m, 0)
                        },
                        ...storeFilter,
                        sistema: false
                    },
                    _sum: {
                        valor: true
                    }
                }),
                prisma.registro_Despesa.aggregate({
                    where: {
                        data: {
                            gte: new Date(year - 1, m - 1, 1),
                            lte: new Date(year - 1, m, 0)
                        },
                        ...(loja_id ? { lojaId: loja_id } : {}),
                    },
                    _sum: {
                        valor: true
                    }
                })
            ]);

            monthlyData.push({
                month: m,
                revenue: monthRevenue._sum.valor || 0,
                expenses: monthExpenses._sum.valor || 0,
                net_profit: (monthRevenue._sum.valor || 0) - (monthExpenses._sum.valor || 0),
                previous_year_revenue: prevYearRevenue._sum.valor || 0,
                previous_year_expenses: prevYearExpenses._sum.valor || 0,
                previous_year_net_profit: (prevYearRevenue._sum.valor || 0) - (prevYearExpenses._sum.valor || 0)
            });
        }

        // Get yearly comparison data (last 3 years)
        const yearlyComparison = [];
        for (let y = year - 2; y <= year; y++) {
            const [yearRevenue, yearExpenses] = await Promise.all([
                prisma.registro_Caixa.aggregate({
                    where: {
                        data: {
                            gte: new Date(y, 0, 1),
                            lte: new Date(y, 11, 31)
                        },
                        ...storeFilter,
                        sistema: false
                    },
                    _sum: {
                        valor: true
                    }
                }),
                prisma.registro_Despesa.aggregate({
                    where: {
                        data: {
                            gte: new Date(y, 0, 1),
                            lte: new Date(y, 11, 31)
                        },
                        ...(loja_id ? { lojaId: loja_id } : {}),
                    },
                    _sum: {
                        valor: true
                    }
                })
            ]);

            yearlyComparison.push({
                year: y,
                revenue: yearRevenue._sum.valor || 0,
                expenses: yearExpenses._sum.valor || 0,
                net_profit: (yearRevenue._sum.valor || 0) - (yearExpenses._sum.valor || 0)
            });
        }

        // Get daily data for trend analysis
        const dailyData = [];

        // Determine the start and end dates for daily data
        let dailyStartDate, dailyEndDate;

        if (time_range === 'custom' && start_date && end_date) {
            dailyStartDate = new Date(start_date);
            dailyEndDate = new Date(end_date);
        } else if (time_range === 'month') {
            dailyStartDate = new Date(year, month - 1, 1);
            dailyEndDate = new Date(year, month, 0);
        } else {
            // Default to last 30 days
            dailyEndDate = new Date();
            dailyStartDate = new Date();
            dailyStartDate.setDate(dailyStartDate.getDate() - 30);
        }

        // Limit to 90 days maximum to avoid performance issues
        const maxDays = 90;
        const dayDiff = Math.min(
            Math.round((dailyEndDate - dailyStartDate) / (1000 * 60 * 60 * 24)),
            maxDays
        );

        if (dayDiff > maxDays) {
            dailyStartDate = new Date(dailyEndDate);
            dailyStartDate.setDate(dailyStartDate.getDate() - maxDays);
        }

        // Loop through each day
        for (let i = 0; i <= dayDiff; i++) {
            const currentDate = new Date(dailyStartDate);
            currentDate.setDate(currentDate.getDate() + i);

            const nextDate = new Date(currentDate);
            nextDate.setDate(nextDate.getDate() + 1);

            const [dayRevenue, dayExpenses] = await Promise.all([
                prisma.registro_Caixa.aggregate({
                    where: {
                        data: {
                            gte: currentDate,
                            lt: nextDate
                        },
                        ...storeFilter,
                        sistema: false
                    },
                    _sum: {
                        valor: true
                    }
                }),
                prisma.registro_Despesa.aggregate({
                    where: {
                        data: {
                            gte: currentDate,
                            lt: nextDate
                        },
                        ...(loja_id ? { lojaId: loja_id } : {}),
                    },
                    _sum: {
                        valor: true
                    }
                })
            ]);

            dailyData.push({
                date: currentDate.toISOString().split('T')[0],
                revenue: dayRevenue._sum.valor || 0,
                expenses: dayExpenses._sum.valor || 0,
                net_profit: (dayRevenue._sum.valor || 0) - (dayExpenses._sum.valor || 0)
            });
        }

        // Calculate trend indicators
        // For revenue trend, we compare the average of the last 7 days with the previous 7 days
        const last7Days = dailyData.slice(-7);
        const previous7Days = dailyData.slice(-14, -7);

        const last7DaysAvgRevenue = last7Days.reduce((sum, day) => sum + day.revenue, 0) / last7Days.length;
        const previous7DaysAvgRevenue = previous7Days.reduce((sum, day) => sum + day.revenue, 0) / previous7Days.length;

        const revenueTrend = calculatePercentChange(last7DaysAvgRevenue, previous7DaysAvgRevenue);

        const last7DaysAvgExpenses = last7Days.reduce((sum, day) => sum + day.expenses, 0) / last7Days.length;
        const previous7DaysAvgExpenses = previous7Days.reduce((sum, day) => sum + day.expenses, 0) / previous7Days.length;

        const expenseTrend = calculatePercentChange(last7DaysAvgExpenses, previous7DaysAvgExpenses);

        // Find peak month for seasonality
        const peakMonth = monthlyData.reduce((max, month) =>
            month.revenue > max.revenue ? month : max,
            { revenue: 0 }
        );

        // Calculate average store profit
        const averageStoreProfit = storePerformance.length > 0
            ? storePerformance.reduce((sum, store) => sum + store.net_profit, 0) / storePerformance.length
            : 0;

        // Prepare response data
        const dashboardData = {
            summary: {
                totalRevenue,
                totalExpenses,
                netProfit,
                totalTransactions,
                averageTicket,
                revenueTrend,
                expenseTrend,
                averageStoreProfit,
                seasonality: {
                    peak_month: peakMonth.month,
                    peak_value: peakMonth.revenue
                },
                comparisonPeriod: {
                    totalRevenue: comparisonTotalRevenue,
                    totalExpenses: comparisonTotalExpenses,
                    netProfit: comparisonNetProfit,
                    totalTransactions: comparisonTotalTransactions,
                    averageTicket: comparisonAverageTicket
                }
            },
            revenueByStore: storePerformance,
            expensesByCategory: expenseCategories,
            monthlyData,
            dailyData,
            yearlyComparison,
            topStores,
            worstStores
        };

        return res.status(200).json(dashboardData);
    } catch (error) {
        console.error('Error fetching dashboard data:', error);
        return next(error);
    }
};

// Get detailed store performance
export const getStorePerformanceAdmin = async (req, res, next) => {
    try {
        const { loja_id, year = new Date().getFullYear() } = req.body;

        if (!loja_id) {
            return res.status(400).json({ error: 'Store ID is required' });
        }

        // Check if store exists
        const store = await prisma.loja.findUnique({
            where: { id: loja_id }
        });

        if (!store) {
            return res.status(404).json({ error: 'Store not found' });
        }

        // Get monthly performance for the store
        const monthlyPerformance = [];
        for (let month = 1; month <= 12; month++) {
            const startDate = new Date(year, month - 1, 1);
            const endDate = new Date(year, month, 0);

            const [revenue, expenses] = await Promise.all([
                prisma.registro_Caixa.aggregate({
                    where: {
                        loja_id,
                        data: {
                            gte: startDate,
                            lte: endDate
                        },
                        sistema: false
                    },
                    _sum: {
                        valor: true
                    },
                    _count: {
                        id: true
                    }
                }),
                prisma.registro_Despesa.aggregate({
                    where: {
                        lojaId:loja_id,
                        data: {
                            gte: startDate,
                            lte: endDate
                        },
                        sistema: false
                    },
                    _sum: {
                        valor: true
                    },
                    _count: {
                        id: true
                    }
                })
            ]);

            monthlyPerformance.push({
                month,
                revenue: revenue._sum.valor || 0,
                expenses: expenses._sum.valor || 0,
                net_profit: (revenue._sum.valor || 0) - (expenses._sum.valor || 0),
                transaction_count: revenue._count.id || 0
            });
        }

        // Get top expense categories for the store
        const expenseCategories = await prisma.registro_Despesa.groupBy({
            by: ['categoria_despesa_id'],
            where: {
                lojaId: loja_id,
                data: {
                    gte: new Date(year, 0, 1),
                    lte: new Date(year, 11, 31)
                },
                sistema: false
            },
            _sum: {
                valor: true
            }
        });

        // Get category details
        const categories = await prisma.categoria_Despesa.findMany({
            select: {
                id: true,
                nome: true
            }
        });

        // Combine category data
        const topExpenseCategories = expenseCategories.map(expense => {
            const category = categories.find(c => c.id === expense.categoria_despesa_id);
            return {
                category_id: expense.categoria_despesa_id,
                category_name: category?.nome || 'Sem categoria',
                amount: expense._sum.valor || 0
            };
        }).sort((a, b) => b.amount - a.amount).slice(0, 5);

        // Get payment method breakdown
        const paymentMethods = await prisma.registro_Caixa.groupBy({
            by: ['tipo_pagamento_id'],
            where: {
                loja_id,
                data: {
                    gte: new Date(year, 0, 1),
                    lte: new Date(year, 11, 31)
                },
                sistema: false
            },
            _sum: {
                valor: true
            }
        });

        // Get payment method details
        const paymentTypes = await prisma.tipo_Pagamento.findMany({
            select: {
                id: true,
                nome: true
            }
        });

        // Combine payment method data
        const paymentMethodBreakdown = paymentMethods.map(payment => {
            const paymentType = paymentTypes.find(p => p.id === payment.tipo_pagamento_id);
            return {
                payment_type_id: payment.tipo_pagamento_id,
                payment_type_name: paymentType?.nome || 'Desconhecido',
                amount: payment._sum.valor || 0
            };
        }).sort((a, b) => b.amount - a.amount);

        // Calculate yearly totals
        const yearlyTotals = await Promise.all([
            prisma.registro_Caixa.aggregate({
                where: {
                    loja_id,
                    data: {
                        gte: new Date(year, 0, 1),
                        lte: new Date(year, 11, 31)
                    },
                    sistema: false
                },
                _sum: {
                    valor: true
                },
                _count: {
                    id: true
                }
            }),
            prisma.registro_Despesa.aggregate({
                where: {
                    lojaId:loja_id,
                    data: {
                        gte: new Date(year, 0, 1),
                        lte: new Date(year, 11, 31)
                    },
                    sistema: false
                },
                _sum: {
                    valor: true
                }
            }),
            // Previous year for comparison
            prisma.registro_Caixa.aggregate({
                where: {
                    loja_id,
                    data: {
                        gte: new Date(year - 1, 0, 1),
                        lte: new Date(year - 1, 11, 31)
                    },
                    sistema: false
                },
                _sum: {
                    valor: true
                }
            }),
            prisma.registro_Despesa.aggregate({
                where: {
                    lojaId:loja_id,
                    data: {
                        gte: new Date(year - 1, 0, 1),
                        lte: new Date(year - 1, 11, 31)
                    },
                    sistema: false
                },
                _sum: {
                    valor: true
                }
            })
        ]);

        const [currentYearRevenue, currentYearExpenses, prevYearRevenue, prevYearExpenses] = yearlyTotals;

        const storePerformanceData = {
            store: {
                id: store.id,
                name: store.nome,
                code: store.codigo
            },
            yearlyTotals: {
                year,
                revenue: currentYearRevenue._sum.valor || 0,
                expenses: currentYearExpenses._sum.valor || 0,
                net_profit: (currentYearRevenue._sum.valor || 0) - (currentYearExpenses._sum.valor || 0),
                transaction_count: currentYearRevenue._count.id || 0,
                previous_year: {
                    revenue: prevYearRevenue._sum.valor || 0,
                    expenses: prevYearExpenses._sum.valor || 0,
                    net_profit: (prevYearRevenue._sum.valor || 0) - (prevYearExpenses._sum.valor || 0)
                }
            },
            monthlyPerformance,
            topExpenseCategories,
            paymentMethodBreakdown
        };

        return res.status(200).json(storePerformanceData);
    } catch (error) {
        console.error('Error fetching store performance:', error);
        return next(error);
    }
};

// Get detailed expense analysis
export const getExpenseAnalysisAdmin = async (req, res, next) => {
    try {
        const {
            time_range = 'month',
            loja_id,
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            start_date,
            end_date
        } = req.body;

        // Build date filters
        const dateFilter = {};

        if (time_range === 'custom' && start_date && end_date) {
            // Custom date range
            dateFilter.gte = new Date(`${start_date}T00:00:00-03:00`);
            dateFilter.lte = new Date(`${end_date}T23:59:59-03:00`);
        } else if (time_range === 'month') {
            // Monthly data
            const startDate = new Date(year, month - 1, 1);
            const endDate = new Date(year, month, 0);
            dateFilter.gte = startDate;
            dateFilter.lte = endDate;
        } else if (time_range === 'year') {
            // Yearly data
            dateFilter.gte = new Date(year, 0, 1);
            dateFilter.lte = new Date(year, 11, 31);
        }

        // Build store filter
        const storeFilter = loja_id ? { loja_id } : {};

        // Get expenses by category
        const expensesByCategory = await prisma.registro_Despesa.groupBy({
            by: ['categoria_despesa_id'],
            where: {
                data: dateFilter,
                ...storeFilter,
                sistema: false
            },
            _sum: {
                valor: true
            }
        });

        // Get category details
        const categories = await prisma.categoria_Despesa.findMany({
            select: {
                id: true,
                nome: true
            }
        });

        // Combine category data
        const expenseCategories = expensesByCategory.map(expense => {
            const category = categories.find(c => c.id === expense.categoria_despesa_id);
            return {
                category_id: expense.categoria_despesa_id,
                category_name: category?.nome || 'Sem categoria',
                amount: expense._sum.valor || 0
            };
        }).sort((a, b) => b.amount - a.amount);

        // Get expenses by store
        const expensesByStore = await prisma.registro_Despesa.groupBy({
            by: ['lojaId'],
            where: {
                data: dateFilter,
                sistema: false
            },
            _sum: {
                valor: true
            }
        });

        // Get store details
        const stores = await prisma.loja.findMany({
            select: {
                id: true,
                nome: true,
                codigo: true
            }
        });

        // Combine store data
        const storeExpenses = expensesByStore.map(expense => {
            const store = stores.find(s => s.id === expense.lojaId);
            return {
                store_id: expense.loja_id,
                store_name: store?.nome || 'Loja desconhecida',
                store_code: store?.codigo || '',
                amount: expense._sum.valor || 0
            };
        }).sort((a, b) => b.amount - a.amount);

        // Get monthly expense trend
        const monthlyTrend = [];
        for (let m = 1; m <= 12; m++) {
            const startDate = new Date(year, m - 1, 1);
            const endDate = new Date(year, m, 0);

            const monthExpenses = await prisma.registro_Despesa.aggregate({
                where: {
                    data: {
                        gte: startDate,
                        lte: endDate
                    },
                    ...storeFilter,
                    sistema: false
                },
                _sum: {
                    valor: true
                }
            });

            monthlyTrend.push({
                month: m,
                expenses: monthExpenses._sum.valor || 0
            });
        }

        // Get total expenses
        const totalExpenses = await prisma.registro_Despesa.aggregate({
            where: {
                data: dateFilter,
                ...storeFilter,
                sistema: false
            },
            _sum: {
                valor: true
            },
            _count: {
                id: true
            }
        });

        // Get expenses by type
        const expensesByType = await prisma.registro_Despesa.groupBy({
            by: ['tipo_despesa_id'],
            where: {
                data: dateFilter,
                ...storeFilter,
                sistema: false
            },
            _sum: {
                valor: true
            }
        });

        // Get expense type details
        const expenseTypes = await prisma.tipo_Despesa.findMany({
            select: {
                id: true,
                nome: true
            }
        });

        // Combine expense type data
        const typeExpenses = expensesByType.map(expense => {
            const type = expenseTypes.find(t => t.id === expense.tipo_despesa_id);
            return {
                type_id: expense.tipo_despesa_id,
                type_name: type?.nome || 'Tipo desconhecido',
                amount: expense._sum.valor || 0
            };
        }).sort((a, b) => b.amount - a.amount);

        const expenseAnalysisData = {
            totalExpenses: totalExpenses._sum.valor || 0,
            expenseCount: totalExpenses._count.id || 0,
            expensesByCategory: expenseCategories,
            expensesByStore: storeExpenses,
            expensesByType: typeExpenses,
            monthlyTrend
        };

        return res.status(200).json(expenseAnalysisData);
    } catch (error) {
        console.error('Error fetching expense analysis:', error);
        return next(error);
    }
};

// Get revenue analysis
export const getRevenueAnalysisAdmin = async (req, res, next) => {
    try {
        const {
            time_range = 'month',
            loja_id,
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            start_date,
            end_date
        } = req.body;

        // Build date filters
        const dateFilter = {};

        if (time_range === 'custom' && start_date && end_date) {
            // Custom date range
            dateFilter.gte = new Date(`${start_date}T00:00:00-03:00`);
            dateFilter.lte = new Date(`${end_date}T23:59:59-03:00`);
        } else if (time_range === 'month') {
            // Monthly data
            const startDate = new Date(year, month - 1, 1);
            const endDate = new Date(year, month, 0);
            dateFilter.gte = startDate;
            dateFilter.lte = endDate;
        } else if (time_range === 'year') {
            // Yearly data
            dateFilter.gte = new Date(year, 0, 1);
            dateFilter.lte = new Date(year, 11, 31);
        }

        // Build store filter
        const storeFilter = loja_id ? { loja_id } : {};

        // Get revenue by payment type
        const revenueByPaymentType = await prisma.registro_Caixa.groupBy({
            by: ['tipo_pagamento_id'],
            where: {
                data: dateFilter,
                ...storeFilter,
                sistema: false
            },
            _sum: {
                valor: true
            },
            _count: {
                id: true
            }
        });

        // Get payment type details
        const paymentTypes = await prisma.tipo_Pagamento.findMany({
            select: {
                id: true,
                nome: true
            }
        });

        // Combine payment type data
        const paymentTypeRevenue = revenueByPaymentType.map(revenue => {
            const paymentType = paymentTypes.find(p => p.id === revenue.tipo_pagamento_id);
            return {
                payment_type_id: revenue.tipo_pagamento_id,
                payment_type_name: paymentType?.nome || 'Tipo desconhecido',
                amount: revenue._sum.valor || 0,
                transaction_count: revenue._count.id || 0
            };
        }).sort((a, b) => b.amount - a.amount);

        // Get revenue by store
        const revenueByStore = await prisma.registro_Caixa.groupBy({
            by: ['loja_id'],
            where: {
                data: dateFilter,
                sistema: false
            },
            _sum: {
                valor: true
            },
            _count: {
                id: true
            }
        });

        // Get store details
        const stores = await prisma.loja.findMany({
            select: {
                id: true,
                nome: true,
                codigo: true
            }
        });

        // Combine store data
        const storeRevenue = revenueByStore.map(revenue => {
            const store = stores.find(s => s.id === revenue.loja_id);
            return {
                store_id: revenue.loja_id,
                store_name: store?.nome || 'Loja desconhecida',
                store_code: store?.codigo || '',
                amount: revenue._sum.valor || 0,
                transaction_count: revenue._count.id || 0,
                average_ticket: revenue._count.id > 0 ? revenue._sum.valor / revenue._count.id : 0
            };
        }).sort((a, b) => b.amount - a.amount);

        // Get monthly revenue trend
        const monthlyTrend = [];
        for (let m = 1; m <= 12; m++) {
            const startDate = new Date(year, m - 1, 1);
            const endDate = new Date(year, m, 0);

            const monthRevenue = await prisma.registro_Caixa.aggregate({
                where: {
                    data: {
                        gte: startDate,
                        lte: endDate
                    },
                    ...storeFilter,
                    sistema: false
                },
                _sum: {
                    valor: true
                },
                _count: {
                    id: true
                }
            });

            monthlyTrend.push({
                month: m,
                revenue: monthRevenue._sum.valor || 0,
                transaction_count: monthRevenue._count.id || 0
            });
        }

        // Get total revenue
        const totalRevenue = await prisma.registro_Caixa.aggregate({
            where: {
                data: dateFilter,
                ...storeFilter,
                sistema: false
            },
            _sum: {
                valor: true
            },
            _count: {
                id: true
            }
        });

        // Get revenue by payment category
        const revenueByPaymentCategory = await prisma.registro_Caixa.groupBy({
            by: ['categoria_pagamento_id'],
            where: {
                data: dateFilter,
                ...storeFilter,
                sistema: false
            },
            _sum: {
                valor: true
            }
        });

        // Get payment category details
        const paymentCategories = await prisma.categoria_Pagamento.findMany({
            select: {
                id: true,
                nome: true
            }
        });

        // Combine payment category data
        const paymentCategoryRevenue = revenueByPaymentCategory.map(revenue => {
            const category = paymentCategories.find(c => c.id === revenue.categoria_pagamento_id);
            return {
                category_id: revenue.categoria_pagamento_id,
                category_name: category?.nome || 'Categoria desconhecida',
                amount: revenue._sum.valor || 0
            };
        }).sort((a, b) => b.amount - a.amount);

        // Get daily revenue data for the selected period
        const dailyRevenue = [];

        // Determine the start and end dates for daily data
        let dailyStartDate, dailyEndDate;

        if (time_range === 'custom' && start_date && end_date) {
            dailyStartDate = new Date(start_date);
            dailyEndDate = new Date(end_date);
        } else if (time_range === 'month') {
            dailyStartDate = new Date(year, month - 1, 1);
            dailyEndDate = new Date(year, month, 0);
        } else {
            // Default to last 30 days for yearly data
            dailyEndDate = new Date(year, 11, 31);
            dailyStartDate = new Date(year, 11, 31);
            dailyStartDate.setDate(dailyStartDate.getDate() - 30);
        }

        // Limit to 90 days maximum to avoid performance issues
        const maxDays = 90;
        const dayDiff = Math.min(
            Math.round((dailyEndDate - dailyStartDate) / (1000 * 60 * 60 * 24)),
            maxDays
        );

        if (dayDiff > maxDays) {
            dailyStartDate = new Date(dailyEndDate);
            dailyStartDate.setDate(dailyStartDate.getDate() - maxDays);
        }

        // Loop through each day
        for (let i = 0; i <= dayDiff; i++) {
            const currentDate = new Date(dailyStartDate);
            currentDate.setDate(currentDate.getDate() + i);

            const nextDate = new Date(currentDate);
            nextDate.setDate(nextDate.getDate() + 1);

            const dayRevenue = await prisma.registro_Caixa.aggregate({
                where: {
                    data: {
                        gte: currentDate,
                        lt: nextDate
                    },
                    ...storeFilter,
                    sistema: false
                },
                _sum: {
                    valor: true
                },
                _count: {
                    id: true
                }
            });

            dailyRevenue.push({
                date: currentDate.toISOString().split('T')[0],
                revenue: dayRevenue._sum.valor || 0,
                transaction_count: dayRevenue._count.id || 0
            });
        }

        const revenueAnalysisData = {
            totalRevenue: totalRevenue._sum.valor || 0,
            transactionCount: totalRevenue._count.id || 0,
            averageTicket: totalRevenue._count.id > 0 ? totalRevenue._sum.valor / totalRevenue._count.id : 0,
            revenueByPaymentType: paymentTypeRevenue,
            revenueByPaymentCategory: paymentCategoryRevenue,
            revenueByStore: storeRevenue,
            monthlyTrend,
            dailyRevenue
        };

        return res.status(200).json(revenueAnalysisData);
    } catch (error) {
        console.error('Error fetching revenue analysis:', error);
        return next(error);
    }
};

// Get user performance analysis
export const getUserPerformanceAdmin = async (req, res, next) => {
    try {
        const {
            time_range = 'month',
            loja_id,
            user_id,
            year = new Date().getFullYear(),
            month = new Date().getMonth() + 1,
            start_date,
            end_date
        } = req.body;

        // Build date filters
        const dateFilter = {};

        if (time_range === 'custom' && start_date && end_date) {
            // Custom date range
            dateFilter.gte = new Date(`${start_date}T00:00:00-03:00`);
            dateFilter.lte = new Date(`${end_date}T23:59:59-03:00`);
        } else if (time_range === 'month') {
            // Monthly data
            const startDate = new Date(year, month - 1, 1);
            const endDate = new Date(year, month, 0);
            dateFilter.gte = startDate;
            dateFilter.lte = endDate;
        } else if (time_range === 'year') {
            // Yearly data
            dateFilter.gte = new Date(year, 0, 1);
            dateFilter.lte = new Date(year, 11, 31);
        }

        // Build filters
        const storeFilter = loja_id ? { lojaId: loja_id } : {};
        const userFilter = user_id ? { userId: user_id } : {};

        // Get revenue by user
        const revenueByUser = await prisma.registro_Caixa.groupBy({
            by: ['usuario_id'],
            where: {
                data: dateFilter,
                ...storeFilter,
                sistema: false
            },
            _sum: {
                valor: true
            },
            _count: {
                id: true
            }
        });

        // Get user details
        const users = await prisma.user.findMany({
            select: {
                id: true,
                username: true,
                email: true,
                fullName: true,
                display_name: true,
                profile_img: true
            }
        });

        // Combine user data
        const userRevenue = await Promise.all(revenueByUser.map(async (revenue) => {
            const user = users.find(u => u.id === revenue.usuario_id);

            // Get user's expenses
            const userExpenses = await prisma.registro_Despesa.aggregate({
                where: {
                    data: dateFilter,
                    usuario_id: revenue.usuario_id,
                    ...(storeFilter.lojaId ? { lojaId: storeFilter.lojaId } : {}),
                },
                _sum: {
                    valor: true
                }
            });

            // Get user's store assignments
            const userStores = await prisma.loja_Funcionario.findMany({
                where: {
                    user_id: revenue.usuario_id
                },
                include: {
                    loja: true,
                    funcao: true
                }
            });

            // Get user's meta information
            const userMetas = await prisma.meta_Individual.findMany({
                where: {
                    colaborador_id: revenue.usuario_id,
                    data_inicial: { lte: dateFilter.lte },
                    data_final: { gte: dateFilter.gte }
                },
                include: {
                    meta: true
                }
            });

            // Calculate meta achievement
            const metaAchievement = userMetas.map(meta => {
                const percentAchieved = meta.valor_meta > 0
                    ? (revenue._sum.valor / Number(meta.valor_meta)) * 100
                    : 0;

                return {
                    meta_id: meta.meta_id,
                    meta_name: meta.meta.nome,
                    valor_meta: Number(meta.valor_meta),
                    valor_realizado: revenue._sum.valor,
                    percent_achieved: percentAchieved,
                    is_achieved: percentAchieved >= 100,
                    is_super_meta: percentAchieved >= (100 + meta.super_meta_percentual)
                };
            });

            return {
                user_id: revenue.usuario_id,
                username: user?.username || 'Usuário desconhecido',
                full_name: user?.fullName || user?.display_name || user?.username || 'Usuário desconhecido',
                email: user?.email || '',
                profile_img: user?.profile_img || null,
                revenue: revenue._sum.valor || 0,
                expenses: userExpenses._sum.valor || 0,
                net_contribution: (revenue._sum.valor || 0) - (userExpenses._sum.valor || 0),
                transaction_count: revenue._count.id || 0,
                average_ticket: revenue._count.id > 0 ? revenue._sum.valor / revenue._count.id : 0,
                stores: userStores.map(store => ({
                    store_id: store.loja_id,
                    store_name: store.loja.nome,
                    role: store.funcao?.nome || 'Sem função'
                })),
                meta_achievement: metaAchievement
            };
        }));

        // Sort users by revenue
        userRevenue.sort((a, b) => b.revenue - a.revenue);

        // Get top performers (top 5)
        const topPerformers = userRevenue.slice(0, 5);

        // Get monthly performance for specific user if requested
        let userMonthlyPerformance = [];
        if (user_id) {
            for (let m = 1; m <= 12; m++) {
                const startDate = new Date(year, m - 1, 1);
                const endDate = new Date(year, m, 0);

                const [monthRevenue, monthExpenses] = await Promise.all([
                    prisma.registro_Caixa.aggregate({
                        where: {
                            data: {
                                gte: startDate,
                                lte: endDate
                            },
                            usuario_id: user_id,
                            ...storeFilter,
                            sistema: false
                        },
                        _sum: {
                            valor: true
                        },
                        _count: {
                            id: true
                        }
                    }),
                    prisma.registro_Despesa.aggregate({
                        where: {
                            data: {
                                gte: startDate,
                                lte: endDate
                            },
                            usuario_id: user_id,
                            ...storeFilter,
                            sistema: false
                        },
                        _sum: {
                            valor: true
                        }
                    })
                ]);

                userMonthlyPerformance.push({
                    month: m,
                    revenue: monthRevenue._sum.valor || 0,
                    expenses: monthExpenses._sum.valor || 0,
                    net_contribution: (monthRevenue._sum.valor || 0) - (monthExpenses._sum.valor || 0),
                    transaction_count: monthRevenue._count.id || 0
                });
            }
        }

        // Get user meta achievement statistics
        const metaStatistics = {
            total_users: userRevenue.length,
            users_with_meta: 0,
            users_achieved_meta: 0,
            users_achieved_super_meta: 0,
            average_achievement_percentage: 0
        };

        let totalAchievementPercentage = 0;
        let usersWithMeta = 0;

        userRevenue.forEach(user => {
            if (user.meta_achievement && user.meta_achievement.length > 0) {
                usersWithMeta++;

                // Use the first meta for statistics (assuming primary meta)
                const primaryMeta = user.meta_achievement[0];
                totalAchievementPercentage += primaryMeta.percent_achieved;

                if (primaryMeta.is_achieved) {
                    metaStatistics.users_achieved_meta++;
                }

                if (primaryMeta.is_super_meta) {
                    metaStatistics.users_achieved_super_meta++;
                }
            }
        });

        metaStatistics.users_with_meta = usersWithMeta;
        metaStatistics.average_achievement_percentage = usersWithMeta > 0
            ? totalAchievementPercentage / usersWithMeta
            : 0;

        const userPerformanceData = {
            allUsers: userRevenue,
            topPerformers,
            metaStatistics,
            userMonthlyPerformance: user_id ? userMonthlyPerformance : []
        };

        return res.status(200).json(userPerformanceData);
    } catch (error) {
        console.error('Error fetching user performance:', error);
        return next(error);
    }
};



