import prisma from '../db/db.js';
import { centsToMoney, centsToMoneyBRL } from "./moneyToCents.service.js";
import { formatRelativeTime } from './admin.service.js';

/**
 * Fetch revenue data
 */
export const fetchRevenue = async (whereClause) => {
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
 * Fetch expenses data
 */
export const fetchExpenses = async (whereClause) => {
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
        registros: registrosDespesa
    };
};

/**
 * Fetch stores data with performance metrics
 */
export const fetchStores = async (loja_id, startDate, endDate, include_ponto_extra, include_venda_corporativa) => {
    // Fetch all stores or a specific store
    const storesQuery = loja_id
        ? prisma.loja.findMany({ where: { id: loja_id } })
        : prisma.loja.findMany({ where: { ativo: true } });

    const stores = await storesQuery;

    // Prepare store performance data
    return Promise.all(
        stores.map(async (store) => {
            // Build where clause for this store
            const storeWhereClause = {
                data: {
                    gte: startDate,
                    lte: endDate
                },
                loja_id: store.id
            };

            // Fetch store performance data
            const [revenue, expenses, metas] = await Promise.all([
                fetchRevenue(storeWhereClause),
                fetchExpenses(storeWhereClause),
                fetchMetasByStore(store.id, startDate, endDate)
            ]);

            // Calculate metrics
            const profit = revenue.total - expenses.total;
            const profitMargin = revenue.total > 0 ? (profit / revenue.total) * 100 : 0;

            // Calculate meta statistics
            const totalMetas = metas.length;
            const completedMetas = metas.filter(meta => meta.isCompleted).length;
            const metaCompletionRate = totalMetas > 0 ? (completedMetas / totalMetas) * 100 : 0;

            return {
                id: store.id,
                name: store.nome,
                code: store.codigo,
                revenue: revenue.total,
                expenses: expenses.total,
                profit,
                profitMargin,
                revenueCount: revenue.count,
                expensesCount: expenses.count,
                metaStats: {
                    total: totalMetas,
                    completed: completedMetas,
                    completionRate: metaCompletionRate
                }
            };
        })
    );
};

/**
 * Fetch users data with performance metrics
 */
export const fetchUsers = async (loja_id, user_ids = null) => {
    // Build query to fetch users
    const whereClause = {};

    if (user_ids && Array.isArray(user_ids) && user_ids.length > 0) {
        whereClause.id = { in: user_ids };
    }

    // Fetch users
    const users = await prisma.user.findMany({
        where: whereClause,
        include: {
            colaboradores: {
                include: {
                    loja: true,
                    funcao: true
                }
            }
        }
    });

    // Filter users by loja if specified
    const filteredUsers = loja_id
        ? users.filter(user => user.colaboradores.some(col => col.loja_id === loja_id))
        : users;

    return filteredUsers.map(user => ({
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        email: user.email,
        ativo: user.ativo,
        profile_img: user.profile_img,
        lojas: user.colaboradores.map(col => ({
            id: col.loja_id,
            nome: col.loja?.nome || 'Unknown',
            funcao: col.funcao?.nome || 'Unknown'
        }))
    }));
};

/**
 * Fetch metas data by store
 */
export const fetchMetasByStore = async (loja_id, startDate, endDate) => {
    // Fetch metas for the specified store and date range
    const metas = await prisma.meta.findMany({
        where: {
            loja_campanha: {
                loja_id: loja_id
            },
            data_inicial: { lte: endDate },
            data_final: { gte: startDate }
        },
        include: {
            loja_campanha: {
                include: {
                    loja: true
                }
            },
            metasIndividuais: {
                include: {
                    colaborador: true
                }
            }
        }
    });

    // Process metas data
    return metas.map(meta => {
        const achievementPercentage = meta.valor > 0 ? (meta.valor_realizado / meta.valor) * 100 : 0;
        const isCompleted = meta.valor > 0 && meta.valor_realizado >= meta.valor;

        return {
            id: meta.id,
            name: meta.nome,
            description: meta.descricao,
            store: meta.lojaCampanha.loja.nome,
            target: meta.valor,
            achieved: meta.valor_realizado,
            achievementPercentage,
            isCompleted,
            startDate: meta.data_inicial,
            endDate: meta.data_final,
            individualMetas: meta.metasIndividuais.map(mi => ({
                id: mi.id,
                user: mi.colaborador.username,
                target: Number(mi.valor_meta),
                achieved: mi.valor_realizado,
                achievementPercentage: Number(mi.valor_meta) > 0 ? (mi.valor_realizado / Number(mi.valor_meta)) * 100 : 0,
                isCompleted: Number(mi.valor_meta) > 0 && mi.valor_realizado >= Number(mi.valor_meta)
            }))
        };
    });
};

/**
 * Fetch metas data by user
 */
export const fetchMetasByUser = async (user_id, startDate, endDate) => {
    // Fetch metas for the specified user and date range
    const metasIndividuais = await prisma.meta_individual.findMany({
        where: {
            colaborador_id: user_id,
            data_inicial: { lte: endDate },
            data_final: { gte: startDate }
        },
        include: {
            meta: {
                include: {
                    loja_campanha: {
                        include: {
                            loja: true
                        }
                    }
                }
            },
            colaborador: true
        }
    });

    // Process metas data
    return metasIndividuais.map(mi => {
        const achievementPercentage = Number(mi.valor_meta) > 0 ? (mi.valor_realizado / Number(mi.valor_meta)) * 100 : 0;
        const isCompleted = Number(mi.valor_meta) > 0 && mi.valor_realizado >= Number(mi.valor_meta);

        return {
            id: mi.id,
            name: mi.meta.nome,
            description: mi.meta.descricao,
            store: mi.meta.lojaCampanha.loja.nome,
            target: Number(mi.valor_meta),
            achieved: mi.valor_realizado,
            achievementPercentage,
            isCompleted,
            startDate: mi.data_inicial,
            endDate: mi.data_final
        };
    });
};

/**
 * Fetch recent activity
 */
export const fetchRecentActivity = async (loja_id, limit = 10) => {
    // Fetch recent caixa registros
    const caixaWhereClause = loja_id ? { loja_id } : {};
    const recentCaixa = await prisma.registro_caixa.findMany({
        where: caixaWhereClause,
        orderBy: { created_at: 'desc' },
        take: limit,
        include: {
            loja: true,
            usuario: true,
            categoriaPagamento: true,
            tipoPagamento: true
        }
    });

    // Fetch recent despesa registros
    const despesaWhereClause = loja_id ? { lojaId: loja_id } : {};
    const recentDespesa = await prisma.registro_despesa.findMany({
        where: despesaWhereClause,
        orderBy: { created_at: 'desc' },
        take: limit,
        include: {
            loja: true,
            usuario: true,
            categoriaDespesa: true,
            tipoDespesa: true
        }
    });

    // Combine and sort by created_at
    const combinedActivity = [
        ...recentCaixa.map(item => ({
            id: item.id,
            type: 'caixa',
            title: `Registro de caixa: ${item.categoriaPagamento?.nome || 'N/A'}`,
            amount: Number(item.valor),
            date: item.created_at,
            user: item.usuario?.username || 'Sistema',
            store: item.loja?.nome || 'N/A',
            details: {
                categoria: item.categoriaPagamento?.nome || 'N/A',
                tipo: item.tipoPagamento?.nome || 'N/A',
                data: item.data
            }
        })),
        ...recentDespesa.map(item => ({
            id: item.id,
            type: 'despesa',
            title: `Despesa: ${item.categoriaDespesa?.nome || 'N/A'}`,
            amount: -Number(item.valor), // Negative for expenses
            date: item.created_at,
            user: item.usuario?.username || 'Sistema',
            store: item.loja?.nome || 'N/A',
            details: {
                categoria: item.categoriaDespesa?.nome || 'N/A',
                tipo: item.tipoDespesa?.nome || 'N/A',
                data: item.data
            }
        }))
    ]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, limit);

    // Add relative time
    return combinedActivity.map(activity => ({
        ...activity,
        timeAgo: formatRelativeTime(activity.date)
    }));
};

/**
 * Fetch expense categories data
 */
export const fetchExpenseCategories = async (whereClause) => {
    // Adjust where clause for registro_despesa
    const despesaWhereClause = { ...whereClause };
    if (despesaWhereClause.loja_id) {
        despesaWhereClause.lojaId = despesaWhereClause.loja_id;
        delete despesaWhereClause.loja_id;
    }

    // Fetch all despesas for the period
    const despesas = await prisma.registro_despesa.findMany({
        where: despesaWhereClause,
        include: {
            categoriaDespesa: true
        }
    });

    // Group by category
    const categoriesMap = despesas.reduce((acc, despesa) => {
        const categoryId = despesa.categoria_despesa_id;
        const categoryName = despesa.categoriaDespesa?.nome || 'Sem categoria';

        if (!acc[categoryId]) {
            acc[categoryId] = {
                id: categoryId,
                name: categoryName,
                total: 0,
                count: 0
            };
        }

        acc[categoryId].total += Number(despesa.valor);
        acc[categoryId].count += 1;

        return acc;
    }, {});

    // Convert to array and sort by total
    return Object.values(categoriesMap)
        .sort((a, b) => b.total - a.total);
};

/**
 * Fetch monthly data for charts
 */
export const fetchMonthlyData = async (year, loja_id, include_ponto_extra, include_venda_corporativa) => {
    const monthlyData = [];

    // Fetch data for each month
    for (let month = 1; month <= 12; month++) {
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0, 23, 59, 59);

        // Build where clause for this month
        const whereClause = {
            data: {
                gte: startDate,
                lte: endDate
            }
        };

        if (loja_id) {
            whereClause.loja_id = loja_id;
        }

        // Fetch revenue and expenses
        const [revenue, expenses] = await Promise.all([
            fetchRevenue(whereClause),
            fetchExpenses(whereClause)
        ]);

        // Calculate profit
        const profit = revenue.total - expenses.total;

        // Add to monthly data
        monthlyData.push({
            year,
            month,
            monthName: new Date(year, month - 1, 1).toLocaleString('pt-BR', { month: 'short' }),
            revenue: revenue.total,
            expenses: expenses.total,
            profit
        });
    }

    return monthlyData;
};

/**
 * Fetch user revenue
 */
export const fetchUserRevenue = async (whereClause, include_ponto_extra, include_venda_corporativa) => {
    // Fetch regular revenue
    const regularRevenue = await prisma.registro_caixa.aggregate({
        where: whereClause,
        _sum: {
            valor: true
        },
        _count: true
    });

    // Initialize result
    const result = {
        regular: regularRevenue._sum.valor ? Number(regularRevenue._sum.valor) : 0,
        pontoExtra: 0,
        vendaCorporativa: 0,
        total: 0,
        count: regularRevenue._count
    };

    // Add ponto extra revenue if included
    if (include_ponto_extra) {
        // Logic to fetch ponto extra revenue
        // This would depend on your data model
        const pontoExtraWhereClause = { ...whereClause };
        if (pontoExtraWhereClause.user_id) {
            pontoExtraWhereClause.usuario_id = pontoExtraWhereClause.user_id;
            delete pontoExtraWhereClause.user_id;
        }

        try {
            const pontoExtraRevenue = await prisma.registro_caixa_ponto_extra.aggregate({
                where: pontoExtraWhereClause,
                _sum: {
                    valor: true
                },
                _count: true
            });

            result.pontoExtra = pontoExtraRevenue._sum.valor ? Number(pontoExtraRevenue._sum.valor) : 0;
            result.count += pontoExtraRevenue._count || 0;
        } catch (error) {
            console.error("Error fetching ponto extra revenue:", error);
        }
    }

    // Add venda corporativa revenue if included
    if (include_venda_corporativa) {
        // Logic to fetch venda corporativa revenue
        // This would depend on your data model
        const vendaCorporativaWhereClause = { ...whereClause };
        if (vendaCorporativaWhereClause.user_id) {
            vendaCorporativaWhereClause.usuario_id = vendaCorporativaWhereClause.user_id;
            delete vendaCorporativaWhereClause.user_id;
        }

        try {
            const vendaCorporativaRevenue = await prisma.registro_caixa_venda_corporativa.aggregate({
                where: vendaCorporativaWhereClause,
                _sum: {
                    valor: true
                },
                _count: true
            });

            result.vendaCorporativa = vendaCorporativaRevenue._sum.valor ? Number(vendaCorporativaRevenue._sum.valor) : 0;
            result.count += vendaCorporativaRevenue._count || 0;
        } catch (error) {
            console.error("Error fetching venda corporativa revenue:", error);
        }
    }

    // Calculate total
    result.total = result.regular + result.pontoExtra + result.vendaCorporativa;

    return result;
};

/**
 * Fetch user expenses
 */
export const fetchUserExpenses = async (whereClause, include_ponto_extra, include_venda_corporativa) => {
    // Adjust where clause for registro_despesa
    const despesaWhereClause = { ...whereClause };
    if (despesaWhereClause.loja_id) {
        despesaWhereClause.lojaId = despesaWhereClause.loja_id;
        delete despesaWhereClause.loja_id;
    }
    if (despesaWhereClause.user_id) {
        despesaWhereClause.usuario_id = despesaWhereClause.user_id;
        delete despesaWhereClause.user_id;
    }

    // Fetch regular expenses
    const regularExpenses = await prisma.registro_despesa.aggregate({
        where: despesaWhereClause,
        _sum: {
            valor: true
        },
        _count: true
    });

    // Initialize result
    const result = {
        regular: regularExpenses._sum.valor ? Number(regularExpenses._sum.valor) : 0,
        pontoExtra: 0,
        vendaCorporativa: 0,
        total: 0,
        count: regularExpenses._count
    };

    // Add ponto extra expenses if included
    if (include_ponto_extra) {
        // Logic to fetch ponto extra expenses
        const pontoExtraWhereClause = { ...whereClause };
        if (pontoExtraWhereClause.user_id) {
            pontoExtraWhereClause.usuario_id = pontoExtraWhereClause.user_id;
            delete pontoExtraWhereClause.user_id;
        }

        try {
            const pontoExtraExpenses = await prisma.registro_despesa_ponto_extra.aggregate({
                where: pontoExtraWhereClause,
                _sum: {
                    valor: true
                },
                _count: true
            });

            result.pontoExtra = pontoExtraExpenses._sum.valor ? Number(pontoExtraExpenses._sum.valor) : 0;
            result.count += pontoExtraExpenses._count || 0;
        } catch (error) {
            console.error("Error fetching ponto extra expenses:", error);
        }
    }

    // Add venda corporativa expenses if included
    if (include_venda_corporativa) {
        // Logic to fetch venda corporativa expenses
        const vendaCorporativaWhereClause = { ...whereClause };
        if (vendaCorporativaWhereClause.user_id) {
            vendaCorporativaWhereClause.usuario_id = vendaCorporativaWhereClause.user_id;
            delete vendaCorporativaWhereClause.user_id;
        }

        try {
            const vendaCorporativaExpenses = await prisma.registro_despesa_venda_corporativa.aggregate({
                where: vendaCorporativaWhereClause,
                _sum: {
                    valor: true
                },
                _count: true
            });

            result.vendaCorporativa = vendaCorporativaExpenses._sum.valor ? Number(vendaCorporativaExpenses._sum.valor) : 0;
            result.count += vendaCorporativaExpenses._count || 0;
        } catch (error) {
            console.error("Error fetching venda corporativa expenses:", error);
        }
    }

    // Calculate total
    result.total = result.regular + result.pontoExtra + result.vendaCorporativa;

    return result;
};

/**
 * Fetch monthly performance by user
 */
export const fetchMonthlyPerformanceByUser = async (user_id, loja_id, year, month_count, include_ponto_extra, include_venda_corporativa) => {
    const monthlyData = [];
    const currentDate = new Date();

    // Start from the current month and go back month_count months
    for (let i = 0; i < month_count; i++) {
        const month = currentDate.getMonth() + 1 - i;
        const adjustedYear = year + Math.floor((month - 1) / 12);
        const adjustedMonth = ((month - 1) % 12) + 1;

        const startDate = new Date(adjustedYear, adjustedMonth - 1, 1);
        const endDate = new Date(adjustedYear, adjustedMonth, 0, 23, 59, 59);

        // Build where clause for this month
        const whereClause = {
            user_id,
            data: {
                gte: startDate,
                lte: endDate
            }
        };

        if (loja_id) {
            whereClause.loja_id = loja_id;
        }

        // Fetch revenue and expenses
        const [revenue, expenses] = await Promise.all([
            fetchUserRevenue(whereClause, include_ponto_extra, include_venda_corporativa),
            fetchUserExpenses(whereClause, include_ponto_extra, include_venda_corporativa)
        ]);

        // Calculate profit
        const profit = revenue.total - expenses.total;

        // Add to monthly data
        monthlyData.push({
            year: adjustedYear,
            month: adjustedMonth,
            monthName: new Date(adjustedYear, adjustedMonth - 1, 1).toLocaleString('pt-BR', { month: 'short' }),
            revenue: revenue.total,
            expenses: expenses.total,
            profit
        });
    }

    return monthlyData;
};

/**
 * Fetch metas data
 */
export const fetchMetas = async (loja_id, startDate, endDate) => {
    // Build where clause for metas
    const whereClause = {
        data_inicial: { lte: endDate },
        data_final: { gte: startDate }
    };

    if (loja_id) {
        whereClause.lojaCampanha = {
            loja_id: loja_id
        };
    }

    // Fetch metas
    const metas = await prisma.meta.findMany({
        where: whereClause,
        include: {
            loja_campanha: {
                include: {
                    loja: true,
                    campanha: true
                }
            },
            metasIndividuais: {
                include: {
                    colaborador: true
                }
            }
        }
    });

    // Process metas data
    return metas.map(meta => {
        console.log('DEBUG - Processing meta for admin dashboard:', {
            id: meta.id,
            nome: meta.nome,
            valor_realizado: meta.valor_realizado,
            metasIndividuais: meta.metasIndividuais?.length || 0,
            metasIndividuaisValor: meta.metasIndividuais?.map(mi => ({
                id: mi.id,
                valor_realizado: mi.valor_realizado,
                colaborador: mi.colaborador?.username
            }))
        });
        
        const achievementPercentage = meta.valor > 0 ? (meta.valor_realizado / meta.valor) * 100 : 0;
        const isCompleted = meta.valor > 0 && meta.valor_realizado >= meta.valor;

        return {
            id: meta.id,
            name: meta.nome,
            description: meta.descricao,
            store: meta.lojaCampanha?.loja?.nome || 'N/A',
            campaign: meta.lojaCampanha?.campanha?.nome || 'N/A',
            target: meta.valor,
            achieved: meta.valor_realizado,
            achievementPercentage,
            isCompleted,
            startDate: meta.data_inicial,
            endDate: meta.data_final,
            individualCount: meta.metasIndividuais.length,
            individualCompleted: meta.metasIndividuais.filter(mi =>
                Number(mi.valor_meta) > 0 && mi.valor_realizado >= Number(mi.valor_meta)
            ).length
        };
    });
};

/**
 * Fetch ponto extra performance data
 */
export const fetchPontoExtraPerformance = async (ponto_extra_id, startDate, endDate) => {
    // Fetch ponto extra details
    const pontoExtra = await prisma.ponto_extra.findUnique({
        where: { id: ponto_extra_id },
        include: {
            lojas: true,
            pontoExtraFuncionarios: {
                include: {
                    colaborador: true,
                    funcao: true
                }
            }
        }
    });

    if (!pontoExtra) {
        throw new Error('Ponto extra not found');
    }

    // Fetch revenue data
    const revenueWhereClause = {
        ponto_extra_id,
        data: {
            gte: startDate,
            lte: endDate
        }
    };

    // Fetch revenue from Registro_Caixa_Ponto_Extra
    const pontoExtraRevenue = await prisma.registro_caixa_ponto_extra.findMany({
        where: revenueWhereClause,
        include: {
            loja: true,
            categoriaPagamento: true,
            tipoPagamento: true
        }
    });

    const revenueTotal = pontoExtraRevenue.reduce((sum, registro) => sum + Number(registro.valor), 0);
    const revenueCount = pontoExtraRevenue.length;

    // Fetch expenses data
    const expensesWhereClause = {
        ponto_extra_id,
        data: {
            gte: startDate,
            lte: endDate
        }
    };

    // Fetch expenses from Registro_Despesa_Ponto_Extra
    const pontoExtraExpenses = await prisma.registro_despesa_ponto_extra.findMany({
        where: expensesWhereClause,
        include: {
            loja: true,
            categoriaDespesa: true,
            tipoDespesa: true
        }
    });

    const expensesTotal = pontoExtraExpenses.reduce((sum, registro) => sum + Number(registro.valor), 0);
    const expensesCount = pontoExtraExpenses.length;

    // Calculate profit
    const profit = revenueTotal - expensesTotal;
    const profitMargin = revenueTotal > 0 ? (profit / revenueTotal) * 100 : 0;

    // Fetch monthly data
    const monthlyData = await fetchMonthlyDataForPontoExtra(ponto_extra_id, startDate.getFullYear(), startDate, endDate);

    // Prepare response
    return {
        pontoExtra: {
            id: pontoExtra.id,
            name: pontoExtra.nome,
            description: pontoExtra.descricao,
            startDate: pontoExtra.data_inicial,
            endDate: pontoExtra.data_final,
            stores: pontoExtra.lojas.map(loja => ({
                id: loja.id,
                name: loja.nome
            })),
            team: pontoExtra.pontoExtraFuncionarios.map(pef => ({
                id: pef.colaborador.id,
                name: pef.colaborador.username,
                role: pef.funcao.nome
            }))
        },
        performance: {
            revenue: revenueTotal,
            expenses: expensesTotal,
            profit,
            profitMargin,
            revenueCount,
            expensesCount
        },
        monthlyData
    };
};

/**
 * Fetch monthly data for ponto extra
 */
export const fetchMonthlyDataForPontoExtra = async (ponto_extra_id, year, startDate, endDate) => {
    const monthlyData = [];

    // Determine the range of months to fetch
    const startMonth = startDate.getMonth() + 1;
    const endMonth = endDate.getMonth() + 1;
    const startYear = startDate.getFullYear();
    const endYear = endDate.getFullYear();

    // Calculate total months to fetch
    const totalMonths = (endYear - startYear) * 12 + (endMonth - startMonth) + 1;

    // Fetch data for each month in the range
    for (let i = 0; i < totalMonths; i++) {
        const month = startMonth + i;
        const adjustedYear = startYear + Math.floor((month - 1) / 12);
        const adjustedMonth = ((month - 1) % 12) + 1;

        const monthStartDate = new Date(adjustedYear, adjustedMonth - 1, 1);
        const monthEndDate = new Date(adjustedYear, adjustedMonth, 0, 23, 59, 59);

        // Skip if outside the date range
        if (monthStartDate > endDate || monthEndDate < startDate) {
            continue;
        }

        // Build where clause for this month
        const revenueWhereClause = {
            ponto_extra_id,
            data: {
                gte: monthStartDate,
                lte: monthEndDate
            }
        };

        const expensesWhereClause = {
            ponto_extra_id,
            data: {
                gte: monthStartDate,
                lte: monthEndDate
            }
        };

        // Fetch revenue from Registro_Caixa_Ponto_Extra
        const pontoExtraRevenue = await prisma.registro_caixa_ponto_extra.findMany({
            where: revenueWhereClause
        });

        const revenueTotal = pontoExtraRevenue.reduce((sum, registro) => sum + Number(registro.valor), 0);

        // Fetch expenses from Registro_Despesa_Ponto_Extra
        const pontoExtraExpenses = await prisma.registro_despesa_ponto_extra.findMany({
            where: expensesWhereClause
        });

        const expensesTotal = pontoExtraExpenses.reduce((sum, registro) => sum + Number(registro.valor), 0);

        // Calculate profit
        const profit = revenueTotal - expensesTotal;

        // Add to monthly data
        monthlyData.push({
            year: adjustedYear,
            month: adjustedMonth,
            monthName: new Date(adjustedYear, adjustedMonth - 1, 1).toLocaleString('pt-BR', { month: 'short' }),
            revenue: revenueTotal,
            expenses: expensesTotal,
            profit
        });
    }

    return monthlyData;
};

/**
 * Fetch venda corporativa performance data
 */
export const fetchVendaCorporativaPerformance = async (venda_corporativa_id, startDate, endDate) => {
    // Fetch venda corporativa details
    const vendaCorporativa = await prisma.venda_corporativa.findUnique({
        where: { id: venda_corporativa_id },
        include: {
            lojas: true,
            vendaCorporativaFuncionarios: {
                include: {
                    colaborador: true,
                    funcao: true
                }
            }
        }
    });

    if (!vendaCorporativa) {
        throw new Error('Venda corporativa not found');
    }

    // Fetch revenue data
    const revenueWhereClause = {
        venda_corporativa_id,
        data: {
            gte: startDate,
            lte: endDate
        }
    };

    // Fetch revenue from Registro_Caixa_Venda_Corporativa
    const vendaCorporativaRevenue = await prisma.registro_caixa_venda_corporativa.findMany({
        where: revenueWhereClause,
        include: {
            loja: true,
            categoriaPagamento: true,
            tipoPagamento: true
        }
    });

    const revenueTotal = vendaCorporativaRevenue.reduce((sum, registro) => sum + Number(registro.valor), 0);
    const revenueCount = vendaCorporativaRevenue.length;

    // Fetch expenses data
    const expensesWhereClause = {
        venda_corporativa_id,
        data: {
            gte: startDate,
            lte: endDate
        }
    };

    // Fetch expenses from Registro_Despesa_Venda_Corporativa
    const vendaCorporativaExpenses = await prisma.registro_despesa_venda_corporativa.findMany({
        where: expensesWhereClause,
        include: {
            loja: true,
            categoriaDespesa: true,
            tipoDespesa: true
        }
    });

    const expensesTotal = vendaCorporativaExpenses.reduce((sum, registro) => sum + Number(registro.valor), 0);
    const expensesCount = vendaCorporativaExpenses.length;

    // Calculate profit
    const profit = revenueTotal - expensesTotal;
    const profitMargin = revenueTotal > 0 ? (profit / revenueTotal) * 100 : 0;

    // Fetch monthly data
    const monthlyData = await fetchMonthlyDataForVendaCorporativa(venda_corporativa_id, startDate.getFullYear(), startDate, endDate);

    // Prepare response
    return {
        vendaCorporativa: {
            id: vendaCorporativa.id,
            name: vendaCorporativa.nome,
            description: vendaCorporativa.descricao,
            startDate: vendaCorporativa.data_inicial,
            endDate: vendaCorporativa.data_final,
            stores: vendaCorporativa.lojas.map(loja => ({
                id: loja.id,
                name: loja.nome
            })),
            team: vendaCorporativa.vendaCorporativaFuncionarios.map(vcf => ({
                id: vcf.colaborador.id,
                name: vcf.colaborador.username,
                role: vcf.funcao.nome
            }))
        },
        performance: {
            revenue: revenueTotal,
            expenses: expensesTotal,
            profit,
            profitMargin,
            revenueCount,
            expensesCount
        },
        monthlyData
    };
};

/**
 * Fetch monthly data for venda corporativa
 */
export const fetchMonthlyDataForVendaCorporativa = async (venda_corporativa_id, year, startDate, endDate) => {
    const monthlyData = [];

    // Determine the range of months to fetch
    const startMonth = startDate.getMonth() + 1;
    const endMonth = endDate.getMonth() + 1;
    const startYear = startDate.getFullYear();
    const endYear = endDate.getFullYear();

    // Calculate total months to fetch
    const totalMonths = (endYear - startYear) * 12 + (endMonth - startMonth) + 1;

    // Fetch data for each month in the range
    for (let i = 0; i < totalMonths; i++) {
        const month = startMonth + i;
        const adjustedYear = startYear + Math.floor((month - 1) / 12);
        const adjustedMonth = ((month - 1) % 12) + 1;

        const monthStartDate = new Date(adjustedYear, adjustedMonth - 1, 1);
        const monthEndDate = new Date(adjustedYear, adjustedMonth, 0, 23, 59, 59);

        // Skip if outside the date range
        if (monthStartDate > endDate || monthEndDate < startDate) {
            continue;
        }

        // Build where clause for this month
        const revenueWhereClause = {
            venda_corporativa_id,
            data: {
                gte: monthStartDate,
                lte: monthEndDate
            }
        };

        const expensesWhereClause = {
            venda_corporativa_id,
            data: {
                gte: monthStartDate,
                lte: monthEndDate
            }
        };

        // Fetch revenue from Registro_Caixa_Venda_Corporativa
        const vendaCorporativaRevenue = await prisma.registro_caixa_venda_corporativa.findMany({
            where: revenueWhereClause
        });

        const revenueTotal = vendaCorporativaRevenue.reduce((sum, registro) => sum + Number(registro.valor), 0);

        // Fetch expenses from Registro_Despesa_Venda_Corporativa
        const vendaCorporativaExpenses = await prisma.registro_despesa_venda_corporativa.findMany({
            where: expensesWhereClause
        });

        const expensesTotal = vendaCorporativaExpenses.reduce((sum, registro) => sum + Number(registro.valor), 0);

        // Calculate profit
        const profit = revenueTotal - expensesTotal;

        // Add to monthly data
        monthlyData.push({
            year: adjustedYear,
            month: adjustedMonth,
            monthName: new Date(adjustedYear, adjustedMonth - 1, 1).toLocaleString('pt-BR', { month: 'short' }),
            revenue: revenueTotal,
            expenses: expensesTotal,
            profit
        });
    }

    return monthlyData;
};


