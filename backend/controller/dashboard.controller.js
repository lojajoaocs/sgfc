import prisma from '../db/db.js';
import { centsToMoneyBRL } from "../services/moneyToCents.service.js";

// Helper function to safely convert BigInt to Number
const safeBigIntToNumber = (value) => {
    if (typeof value === 'bigint') {
        const num = Number(value);
        return num > Number.MAX_SAFE_INTEGER ? value.toString() : num;
    }
    return value;
};

// Helper function to recursively convert BigInt in objects
const convertBigIntInObject = (obj) => {
    if (obj === null || obj === undefined) return obj;
    if (typeof obj === 'bigint') return safeBigIntToNumber(obj);
    if (Array.isArray(obj)) return obj.map(convertBigIntInObject);
    if (typeof obj === 'object') {
        const converted = {};
        for (const [key, value] of Object.entries(obj)) {
            converted[key] = convertBigIntInObject(value);
        }
        return converted;
    }
    return obj;
};

// Helper function to safely send JSON response with BigInt conversion
const sendJsonResponse = (res, statusCode, data) => {
    return res.status(statusCode).json(convertBigIntInObject(data));
};

/**
 * Get recent activity for the dashboard
 * Includes recent caixa entries, despesas, and user activities
 */
export const getRecentActivity = async (req, res, next) => {
    try {
        const userId = req.user.id; // Get the current user's ID from the request

        // Get user information to determine permissions
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                capacidades: true,
                colaboradores: {
                    include: {
                        loja: true
                    }
                }
            }
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        // Check if user is admin or has ALL-USERS permission
        const isAdmin = user.capacidades.some(cap =>
            cap.codigo === 'ADMIN' || cap.codigo === 'ALL-USERS'
        );

        // Get the user's lojas IDs
        const userLojaIds = user.colaboradores.map(col => col.loja_id);

        // Build where clause based on permissions
        const whereClauseForCaixa = isAdmin
            ? {} // Admin can see all activities
            : { loja_id: { in: userLojaIds } }; // Regular users only see their lojas' activities

        const whereClauseForDespesa = isAdmin
            ? {} // Admin can see all activities
            : { lojaId: { in: userLojaIds } }; // Note: Different field name in Registro_Despesa

        // Get recent caixa entries (regular)
        const recentCaixas = await prisma.registro_caixa.findMany({
            where: whereClauseForCaixa,
            orderBy: { data: 'desc' },
            take: 5,
            include: {
                loja: true,
                usuario: true
            }
        });

        // Get recent caixa entries (ponto extra)
        const recentCaixasPE = await prisma.registro_caixa_ponto_extra.findMany({
            where: whereClauseForCaixa,
            orderBy: { data: 'desc' },
            take: 5,
            include: {
                loja: true,
                usuario: true,
                pontoExtra: true
            }
        });

        // Get recent caixa entries (venda corporativa)
        const recentCaixasVC = await prisma.registro_caixa_venda_corporativa.findMany({
            where: whereClauseForCaixa,
            orderBy: { data: 'desc' },
            take: 5,
            include: {
                loja: true,
                usuario: true,
                vendasCorporativas: true
            }
        });

        // Get recent despesas (regular)
        const recentDespesas = await prisma.registro_despesa.findMany({
            where: whereClauseForDespesa,
            orderBy: { data: 'desc' },
            take: 5,
            include: {
                loja: true,
                usuario: true,
                tipoDespesa: true
            }
        });

        // Get recent despesas (ponto extra)
        const recentDespesasPE = await prisma.registro_despesa_ponto_extra.findMany({
            where: whereClauseForCaixa, // Using loja_id
            orderBy: { data: 'desc' },
            take: 5,
            include: {
                loja: true,
                usuario: true,
                tipoDespesa: true,
                pontosExtras: true
            }
        });

        // Get recent despesas (venda corporativa)
        const recentDespesasVC = await prisma.registro_despesa_venda_corporativa.findMany({
            where: whereClauseForCaixa, // Using loja_id
            orderBy: { data: 'desc' },
            take: 5,
            include: {
                loja: true,
                usuario: true,
                tipoDespesa: true,
                vendaCorporativa: true
            }
        });

        // Combine and format the activities
        const activities = [
            // Regular caixas
            ...recentCaixas.map(caixa => ({
                id: `caixa-${caixa.id}`,
                type: 'caixa',
                title: `Registro de Caixa`,
                description: caixa.descricao || 'Sem descrição',
                date: caixa.data,
                user: caixa.usuario?.username || 'Sistema',
                store: caixa.loja?.nome || 'Loja não especificada',
                amount: centsToMoneyBRL(caixa.valor),
                raw_amount: caixa.valor,
                entity_id: caixa.id
            })),
            
            // Ponto Extra caixas
            ...recentCaixasPE.map(caixa => ({
                id: `caixa-pe-${caixa.id}`,
                type: 'caixa',
                title: `Caixa Ponto Extra: ${caixa.pontoExtra?.nome || ''}`,
                description: caixa.descricao || 'Sem descrição',
                date: caixa.data,
                user: caixa.usuario?.username || 'Sistema',
                store: caixa.loja?.nome || 'Loja não especificada',
                amount: centsToMoneyBRL(caixa.valor),
                raw_amount: caixa.valor,
                entity_id: caixa.id,
                entity_type: 'ponto-extra'
            })),
            
            // Venda Corporativa caixas
            ...recentCaixasVC.map(caixa => ({
                id: `caixa-vc-${caixa.id}`,
                type: 'caixa',
                title: `Caixa Venda Corp.: ${caixa.vendasCorporativas?.nome || ''}`,
                description: caixa.descricao || 'Sem descrição',
                date: caixa.data,
                user: caixa.usuario?.username || 'Sistema',
                store: caixa.loja?.nome || 'Loja não especificada',
                amount: centsToMoneyBRL(caixa.valor),
                raw_amount: caixa.valor,
                entity_id: caixa.id,
                entity_type: 'venda-corporativa'
            })),
            
            // Regular despesas
            ...recentDespesas.map(despesa => ({
                id: `despesa-${despesa.id}`,
                type: 'despesa',
                title: `Despesa: ${despesa.tipoDespesa?.nome || 'Geral'}`,
                description: despesa.descricao || 'Sem descrição',
                date: despesa.data,
                user: despesa.usuario?.username || 'Sistema',
                store: despesa.loja?.nome || 'Loja não especificada',
                amount: -centsToMoneyBRL(despesa.valor), // Negative for expenses
                raw_amount: -despesa.valor,
                entity_id: despesa.id
            })),
            
            // Ponto Extra despesas
            ...recentDespesasPE.map(despesa => ({
                id: `despesa-pe-${despesa.id}`,
                type: 'despesa',
                title: `Despesa PE: ${despesa.tipoDespesa?.nome || 'Geral'} - ${despesa.pontosExtras?.nome || ''}`,
                description: despesa.descricao || 'Sem descrição',
                date: despesa.data,
                user: despesa.usuario?.username || 'Sistema',
                store: despesa.loja?.nome || 'Loja não especificada',
                amount: -centsToMoneyBRL(despesa.valor), // Negative for expenses
                raw_amount: -despesa.valor,
                entity_id: despesa.id,
                entity_type: 'ponto-extra'
            })),
            
            // Venda Corporativa despesas
            ...recentDespesasVC.map(despesa => ({
                id: `despesa-vc-${despesa.id}`,
                type: 'despesa',
                title: `Despesa VC: ${despesa.tipoDespesa?.nome || 'Geral'} - ${despesa.vendaCorporativa?.nome || ''}`,
                description: despesa.descricao || 'Sem descrição',
                date: despesa.data,
                user: despesa.usuario?.username || 'Sistema',
                store: despesa.loja?.nome || 'Loja não especificada',
                amount: -centsToMoneyBRL(despesa.valor), // Negative for expenses
                raw_amount: -despesa.valor,
                entity_id: despesa.id,
                entity_type: 'venda-corporativa'
            }))
        ];

        // Sort by date (most recent first)
        activities.sort((a, b) => new Date(b.date) - new Date(a.date));

        // Take only the 15 most recent activities
        const recentActivities = activities.slice(0, 15);

        return sendJsonResponse(res, 200, recentActivities);
    } catch (error) {
        console.error('Error in getRecentActivity:', error);
        return res.status(500).json({
            error: 'Failed to fetch recent activity',
            message: process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message
        });
    }
};

/**
 * Get financial summary for the dashboard
 * Includes today's, this week's, and this month's totals
 */
export const getFinancialSummary = async (req, res, next) => {
    try {
        const userId = req.user.id;

        // Get user information to determine permissions
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                capacidades: true,
                colaboradores: {
                    include: {
                        loja: true
                    }
                }
            }
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        // Check if user is admin or has ALL-USERS permission
        const isAdmin = user.capacidades.some(cap =>
            cap.codigo === 'ADMIN' || cap.codigo === 'ALL-USERS'
        );

        // Get the user's lojas IDs
        const userLojaIds = user.colaboradores.map(col => col.loja_id);

        // Calculate date ranges
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay()); // Start of week (Sunday)

        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

        // Build where clauses based on permissions
        const caixaWhereClause = isAdmin
            ? {} // Admin can see all data
            : { loja_id: { in: userLojaIds } }; // Regular users only see their lojas' data

        const despesaWhereClause = isAdmin
            ? {} // Admin can see all data
            : { lojaId: { in: userLojaIds } }; // Note: Different field name in Registro_Despesa

        // Function to get totals for a specific date range
        const getTotalsForDateRange = async (startDate, endDate = null) => {
            const dateFilter = endDate 
                ? { gte: startDate, lte: endDate }
                : { gte: startDate };

            // Regular caixas
            const caixas = await prisma.registro_caixa.findMany({
                where: {
                    ...caixaWhereClause,
                    data: dateFilter
                },
                select: { valor: true }
            });

            // Ponto Extra caixas
            const caixasPE = await prisma.registro_caixa_ponto_extra.findMany({
                where: {
                    ...caixaWhereClause,
                    data: dateFilter
                },
                select: { valor: true }
            });

            // Venda Corporativa caixas
            const caixasVC = await prisma.registro_caixa_venda_corporativa.findMany({
                where: {
                    ...caixaWhereClause,
                    data: dateFilter
                },
                select: { valor: true }
            });

            // Regular despesas
            const despesas = await prisma.registro_despesa.findMany({
                where: {
                    ...despesaWhereClause,
                    data: dateFilter
                },
                select: { valor: true }
            });

            // Ponto Extra despesas
            const despesasPE = await prisma.registro_despesa_ponto_extra.findMany({
                where: {
                    ...caixaWhereClause, // Using loja_id
                    data: dateFilter
                },
                select: { valor: true }
            });

            // Venda Corporativa despesas
            const despesasVC = await prisma.registro_despesa_venda_corporativa.findMany({
                where: {
                    ...caixaWhereClause, // Using loja_id
                    data: dateFilter
                },
                select: { valor: true }
            });

            // Calculate totals
            const caixaTotal = 
                caixas.reduce((sum, item) => sum + Number(item.valor), 0) +
                caixasPE.reduce((sum, item) => sum + Number(item.valor), 0) +
                caixasVC.reduce((sum, item) => sum + Number(item.valor), 0);

            const despesaTotal = 
                despesas.reduce((sum, item) => sum + Number(item.valor), 0) +
                despesasPE.reduce((sum, item) => sum + Number(item.valor), 0) +
                despesasVC.reduce((sum, item) => sum + Number(item.valor), 0);

            return caixaTotal - despesaTotal;
        };

        // Get totals for different time periods
        const todayTotal = await getTotalsForDateRange(today);
        const weekTotal = await getTotalsForDateRange(startOfWeek);
        const monthTotal = await getTotalsForDateRange(startOfMonth);

        // Format the response
        const summary = {
            today: centsToMoneyBRL(todayTotal),
            week: centsToMoneyBRL(weekTotal),
            month: centsToMoneyBRL(monthTotal),
            raw: {
                today: todayTotal,
                week: weekTotal,
                month: monthTotal
            }
        };

        return sendJsonResponse(res, 200, summary);
    } catch (error) {
        console.error('Error in getFinancialSummary:', error);
        return res.status(500).json({
            error: 'Failed to fetch financial summary',
            message: process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message
        });
    }
};

/**
 * Get store performance data for the dashboard
 * Includes sales, goals, and progress for each store
 */
export const getStorePerformance = async (req, res, next) => {
    try {
        const userId = req.user.id;

        // Get user information to determine permissions
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                capacidades: true,
                colaboradores: {
                    include: {
                        loja: true
                    }
                }
            }
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        // Check if user is admin or has ALL-USERS permission
        const isAdmin = user.capacidades.some(cap => 
            cap.codigo === 'ADMIN' || cap.codigo === 'ALL-USERS'
        );

        // Get the user's lojas IDs
        const userLojaIds = user.colaboradores.map(col => col.loja_id);

        // Get current month and year
        const today = new Date();
        const currentMonth = today.getMonth() + 1; // JavaScript months are 0-indexed
        const currentYear = today.getFullYear();

        // Get all lojas or just the user's lojas based on permissions
        const lojas = await prisma.loja.findMany({
            where: isAdmin ? {} : { id: { in: userLojaIds } },
            orderBy: { nome: 'asc' }
        });

        // Get metas for the current month
        const metas = await prisma.meta.findMany({
            where: {
                mes_inicial: { lte: currentMonth },
                mes_final: { gte: currentMonth },
                ano_inicial: { lte: currentYear },
                ano_final: { gte: currentYear },
                loja_campanha: {
                    loja_id: isAdmin ? undefined : { in: userLojaIds }
                }
            },
            include: {
                loja_campanha: {
                    include: {
                        loja: true
                    }
                }
            }
        });

        // Create a map of loja_id to meta
        const metasByLoja = new Map();
        metas.forEach(meta => {
            if (meta.lojaCampanha?.loja_id) {
                metasByLoja.set(meta.lojaCampanha.loja_id, meta);
            }
        });

        // Calculate date ranges for the current month
        const startOfMonth = new Date(currentYear, currentMonth - 1, 1);
        const endOfMonth = new Date(currentYear, currentMonth, 0, 23, 59, 59);
        
        // Function to get totals for a specific loja
        const getTotalsForLoja = async (lojaId) => {
            // Regular caixas
            const caixas = await prisma.registro_caixa.findMany({
                where: {
                    loja_id: lojaId,
                    data: {
                        gte: startOfMonth,
                        lte: endOfMonth
                    }
                },
                select: { valor: true }
            });

            // Ponto Extra caixas
            const caixasPE = await prisma.registro_caixa_ponto_extra.findMany({
                where: {
                    loja_id: lojaId,
                    data: {
                        gte: startOfMonth,
                        lte: endOfMonth
                    }
                },
                select: { valor: true }
            });

            // Venda Corporativa caixas
            const caixasVC = await prisma.registro_caixa_venda_corporativa.findMany({
                where: {
                    loja_id: lojaId,
                    data: {
                        gte: startOfMonth,
                        lte: endOfMonth
                    }
                },
                select: { valor: true }
            });

            // Regular despesas
            const despesas = await prisma.registro_despesa.findMany({
                where: {
                    lojaId: lojaId,
                    data: {
                        gte: startOfMonth,
                        lte: endOfMonth
                    }
                },
                select: { valor: true }
            });

            // Ponto Extra despesas
            const despesasPE = await prisma.registro_despesa_ponto_extra.findMany({
                where: {
                    loja_id: lojaId,
                    data: {
                        gte: startOfMonth,
                        lte: endOfMonth
                    }
                },
                select: { valor: true }
            });

            // Venda Corporativa despesas
            const despesasVC = await prisma.registro_despesa_venda_corporativa.findMany({
                where: {
                    loja_id: lojaId,
                    data: {
                        gte: startOfMonth,
                        lte: endOfMonth
                    }
                },
                select: { valor: true }
            });

            // Calculate totals
            const caixaTotal = 
                caixas.reduce((sum, item) => sum + Number(item.valor), 0) +
                caixasPE.reduce((sum, item) => sum + Number(item.valor), 0) +
                caixasVC.reduce((sum, item) => sum + Number(item.valor), 0);

            const despesaTotal = 
                despesas.reduce((sum, item) => sum + Number(item.valor), 0) +
                despesasPE.reduce((sum, item) => sum + Number(item.valor), 0) +
                despesasVC.reduce((sum, item) => sum + Number(item.valor), 0);

            return caixaTotal - despesaTotal;
        };

        // Process each loja to get performance data
        const storePerformancePromises = lojas.map(async (loja) => {
            const meta = metasByLoja.get(loja.id);
            const valorRealizado = await getTotalsForLoja(loja.id);
            const valorMeta = meta ? Number(meta.valor) : 0;
            const progresso = valorMeta > 0 ? Math.min(Math.round((valorRealizado / valorMeta) * 100), 100) : 0;

            return {
                id: loja.id,
                nome: loja.nome,
                valor_meta: centsToMoneyBRL(valorMeta),
                valor_realizado: centsToMoneyBRL(valorRealizado),
                progresso,
                raw: {
                    valor_meta: valorMeta,
                    valor_realizado: valorRealizado
                }
            };
        });

        const storePerformance = await Promise.all(storePerformancePromises);

        // Sort by performance (highest progresso first)
        storePerformance.sort((a, b) => b.progresso - a.progresso);

        // Take only the top 3 stores
        const topStores = storePerformance.slice(0, 3);

        return res.status(200).json(topStores);
    } catch (error) {
        console.error('Error in getStorePerformance:', error);
        next(error);
    }
};

/**
 * Get user-specific dashboard data
 * Includes user's meta individual progress and recent activities
 */
export const getUserDashboard = async (req, res, next) => {
    try {
        const userId = req.user.id;

        // Get user information
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                colaboradores: {
                    include: {
                        loja: true,
                        funcao: true
                    }
                }
            }
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        // Get current month and year
        const today = new Date();
        const currentMonth = today.getMonth() + 1;
        const currentYear = today.getFullYear();

        // Get user's meta individual for the current month
        const metaIndividual = await prisma.meta_individual.findFirst({
            where: {
                colaborador_id: userId,
                meta: {
                    mes_inicial: { lte: currentMonth },
                    mes_final: { gte: currentMonth },
                    ano_inicial: { lte: currentYear },
                    ano_final: { gte: currentYear }
                },
                ativo: true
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
            },
            orderBy: {
                created_at: 'desc'
            }
        });

        // Get user's recent activities (caixa and despesa records)
        const userLojaIds = user.colaboradores.map(col => col.loja_id);

        // Function to get recent activities for the user
        const getUserActivities = async () => {
            // Regular caixas
            const caixas = await prisma.registro_caixa.findMany({
                where: {
                    user_id: userId
                },
                orderBy: { data: 'desc' },
                take: 5,
                include: {
                    loja: true,
                    tipoPagamento: true
                }
            });

            // Ponto Extra caixas
            const caixasPE = await prisma.registro_caixa_ponto_extra.findMany({
                where: {
                    user_id: userId
                },
                orderBy: { data: 'desc' },
                take: 5,
                include: {
                    loja: true,
                    pontoExtra: true,
                    tipoPagamento: true
                }
            });

            // Venda Corporativa caixas
            const caixasVC = await prisma.registro_caixa_venda_corporativa.findMany({
                where: {
                    user_id: userId
                },
                orderBy: { data: 'desc' },
                take: 5,
                include: {
                    loja: true,
                    vendasCorporativas: true,
                    tipoPagamento: true
                }
            });

            // Regular despesas
            const despesas = await prisma.registro_despesa.findMany({
                where: {
                    userId: userId
                },
                orderBy: { data: 'desc' },
                take: 5,
                include: {
                    loja: true,
                    tipoDespesa: true
                }
            });

            // Ponto Extra despesas
            const despesasPE = await prisma.registro_despesa_ponto_extra.findMany({
                where: {
                    user_id: userId
                },
                orderBy: { data: 'desc' },
                take: 5,
                include: {
                    loja: true,
                    tipoDespesa: true,
                    pontosExtras: true
                }
            });

            // Venda Corporativa despesas
            const despesasVC = await prisma.registro_despesa_venda_corporativa.findMany({
                where: {
                    user_id: userId
                },
                orderBy: { data: 'desc' },
                take: 5,
                include: {
                    loja: true,
                    tipoDespesa: true,
                    vendaCorporativa: true
                }
            });

            // Combine and format the activities
            return [
                // Regular caixas
                ...caixas.map(caixa => ({
                    id: `caixa-${caixa.id}`,
                    type: 'caixa',
                    title: `Registro de Caixa`,
                    description: caixa.descricao || 'Sem descrição',
                    date: caixa.data,
                    store: caixa.loja?.nome || 'Loja não especificada',
                    payment: caixa.tipoPagamento?.nome || 'Não especificado',
                    amount: centsToMoneyBRL(caixa.valor),
                    raw_amount: caixa.valor,
                    entity_id: caixa.id
                })),
                
                // Ponto Extra caixas
                ...caixasPE.map(caixa => ({
                    id: `caixa-pe-${caixa.id}`,
                    type: 'caixa',
                    title: `Caixa Ponto Extra: ${caixa.pontoExtra?.nome || ''}`,
                    description: caixa.descricao || 'Sem descrição',
                    date: caixa.data,
                    store: caixa.loja?.nome || 'Loja não especificada',
                    payment: caixa.tipoPagamento?.nome || 'Não especificado',
                    amount: centsToMoneyBRL(caixa.valor),
                    raw_amount: caixa.valor,
                    entity_id: caixa.id,
                    entity_type: 'ponto-extra'
                })),
                
                // Venda Corporativa caixas
                ...caixasVC.map(caixa => ({
                    id: `caixa-vc-${caixa.id}`,
                    type: 'caixa',
                    title: `Caixa Venda Corp.: ${caixa.vendasCorporativas?.nome || ''}`,
                    description: caixa.descricao || 'Sem descrição',
                    date: caixa.data,
                    store: caixa.loja?.nome || 'Loja não especificada',
                    payment: caixa.tipoPagamento?.nome || 'Não especificado',
                    amount: centsToMoneyBRL(caixa.valor),
                    raw_amount: caixa.valor,
                    entity_id: caixa.id,
                    entity_type: 'venda-corporativa'
                })),
                
                // Regular despesas
                ...despesas.map(despesa => ({
                    id: `despesa-${despesa.id}`,
                    type: 'despesa',
                    title: `Despesa: ${despesa.tipoDespesa?.nome || 'Geral'}`,
                    description: despesa.descricao || 'Sem descrição',
                    date: despesa.data,
                    store: despesa.loja?.nome || 'Loja não especificada',
                    amount: -centsToMoneyBRL(despesa.valor), // Negative for expenses
                    raw_amount: -despesa.valor,
                    entity_id: despesa.id
                })),
                
                // Ponto Extra despesas
                ...despesasPE.map(despesa => ({
                    id: `despesa-pe-${despesa.id}`,
                    type: 'despesa',
                    title: `Despesa PE: ${despesa.tipoDespesa?.nome || 'Geral'} - ${despesa.pontosExtras?.nome || ''}`,
                    description: despesa.descricao || 'Sem descrição',
                    date: despesa.data,
                    store: despesa.loja?.nome || 'Loja não especificada',
                    amount: -centsToMoneyBRL(despesa.valor), // Negative for expenses
                    raw_amount: -despesa.valor,
                    entity_id: despesa.id,
                    entity_type: 'ponto-extra'
                })),
                
                // Venda Corporativa despesas
                ...despesasVC.map(despesa => ({
                    id: `despesa-vc-${despesa.id}`,
                    type: 'despesa',
                    title: `Despesa VC: ${despesa.tipoDespesa?.nome || 'Geral'} - ${despesa.vendaCorporativa?.nome || ''}`,
                    description: despesa.descricao || 'Sem descrição',
                    date: despesa.data,
                    store: despesa.loja?.nome || 'Loja não especificada',
                    amount: -centsToMoneyBRL(despesa.valor), // Negative for expenses
                    raw_amount: -despesa.valor,
                    entity_id: despesa.id,
                    entity_type: 'venda-corporativa'
                }))
            ];
        };

        // Get user activities
        const userActivities = await getUserActivities();

        // Sort by date (most recent first)
        userActivities.sort((a, b) => new Date(b.date) - new Date(a.date));

        // Format the response
        const userDashboard = {
            usuario: {
                id: user.id,
                username: user.username,
                email: user.email,
                lojas: user.colaboradores.map(col => ({
                    id: col.loja_id,
                    nome: col.loja?.nome || 'Loja não encontrada',
                    funcao: col.funcao?.nome || 'Função não especificada'
                }))
            },
            metaIndividual: metaIndividual ? {
                id: metaIndividual.id,
                meta_id: metaIndividual.meta_id,
                meta_nome: metaIndividual.meta?.nome || 'Meta não especificada',
                loja_nome: metaIndividual.meta?.lojaCampanha?.loja?.nome || 'Loja não especificada',
                valor_meta: centsToMoneyBRL(metaIndividual.valor_meta),
                valor_realizado: centsToMoneyBRL(metaIndividual.valor_realizado),
                desafio_percentual: metaIndividual.desafio_percentual,
                super_meta_percentual: metaIndividual.super_meta_percentual,
                progresso: metaIndividual.valor_meta > 0 
                    ? Math.min(Math.round((metaIndividual.valor_realizado / metaIndividual.valor_meta) * 100), 100) 
                    : 0,
                periodo: `${metaIndividual.meta?.mes_inicial}/${metaIndividual.meta?.ano_inicial} - ${metaIndividual.meta?.mes_final}/${metaIndividual.meta?.ano_final}`,
                raw: {
                    valor_meta: metaIndividual.valor_meta,
                    valor_realizado: metaIndividual.valor_realizado
                }
            } : null,
            recentActivities: userActivities
        };

        return res.status(200).json(userDashboard);
    } catch (error) {
        console.error('Error in getUserDashboard:', error);
        next(error);
    }
};

/**
 * Get user's meta individual progress for the dashboard
 */
export const getUserMetaProgress = async (req, res, next) => {
    try {
        const userId = req.user.id;

        // Get current month and year
        const today = new Date();
        const currentMonth = today.getMonth() + 1;
        const currentYear = today.getFullYear();

        // Get user's meta individual for the current month
        const metaIndividual = await prisma.meta_individual.findFirst({
            where: {
                colaborador_id: userId,
                meta: {
                    mes_inicial: { lte: currentMonth },
                    mes_final: { gte: currentMonth },
                    ano_inicial: { lte: currentYear },
                    ano_final: { gte: currentYear }
                },
                ativo: true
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
                colaborador: true,
                campanhas: true
            },
            orderBy: {
                created_at: 'desc'
            }
        });

        if (!metaIndividual) {
            return res.status(200).json({ 
                metaIndividual: null,
                message: "Nenhuma meta individual encontrada para o período atual" 
            });
        }

        // Calculate progress percentages
        const valorMeta = Number(metaIndividual.valor_meta || 0);
        const valorRealizado = Number(metaIndividual.valor_realizado || 0);
        
        const progresso = valorMeta > 0 
            ? Math.min(Math.round((valorRealizado / valorMeta) * 100), 100) 
            : 0;
            
        // Calculate desafio and super meta thresholds
        const desafioThreshold = valorMeta * (1 + (metaIndividual.desafio_percentual / 100));
        const superMetaThreshold = valorMeta * (1 + (metaIndividual.super_meta_percentual / 100));
        
        // Determine achievement level
        let achievementLevel = "normal";
        if (valorRealizado >= superMetaThreshold) {
            achievementLevel = "super";
        } else if (valorRealizado >= desafioThreshold) {
            achievementLevel = "desafio";
        }

        // Format the response
        const metaProgress = {
            id: metaIndividual.id,
            meta_id: metaIndividual.meta_id,
            meta_nome: metaIndividual.meta?.nome || 'Meta não especificada',
            loja_nome: metaIndividual.meta?.lojaCampanha?.loja?.nome || 'Loja não especificada',
            campanha_nome: metaIndividual.meta?.lojaCampanha?.campanha?.nome || 'Campanha não especificada',
            valor_meta: centsToMoneyBRL(valorMeta),
            valor_realizado: centsToMoneyBRL(valorRealizado),
            desafio_percentual: metaIndividual.desafio_percentual,
            super_meta_percentual: metaIndividual.super_meta_percentual,
            desafio_valor: centsToMoneyBRL(desafioThreshold),
            super_meta_valor: centsToMoneyBRL(superMetaThreshold),
            progresso,
            achievement_level: achievementLevel,
            data_inicial: metaIndividual.data_inicial,
            data_final: metaIndividual.data_final,
            periodo: `${metaIndividual.meta?.mes_inicial}/${metaIndividual.meta?.ano_inicial} - ${metaIndividual.meta?.mes_final}/${metaIndividual.meta?.ano_final}`,
            campanhas: metaIndividual.campanhas.map(campanha => ({
                id: campanha.id,
                nome: campanha.nome,
                descricao: campanha.descricao
            })),
            raw: {
                valor_meta: valorMeta,
                valor_realizado: valorRealizado,
                desafio_threshold: desafioThreshold,
                super_meta_threshold: superMetaThreshold
            }
        };

        return res.status(200).json({ metaIndividual: metaProgress });
    } catch (error) {
        console.error('Error in getUserMetaProgress:', error);
        next(error);
    }
};

/**
 * Get comprehensive dashboard data in a single endpoint
 */
export const getComprehensiveDashboard = async (req, res, next) => {
    try {
        const userId = req.user.id;

        // Get user information to determine permissions
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                capacidades: true,
                colaboradores: {
                    include: {
                        loja: true
                    }
                }
            }
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        // Check if user is admin or has ALL-USERS permission
        const isAdmin = user.capacidades.some(cap =>
            cap.codigo === 'ADMIN' || cap.codigo === 'ALL-USERS'
        );

        const today = new Date();
        const currentMonth = today.getMonth() + 1;
        const currentYear = today.getFullYear();

        // Calculate date ranges
        today.setHours(0, 0, 0, 0);
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay());
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

        // Get user's lojas IDs
        const userLojaIds = user.colaboradores.map(col => col.loja_id);

        // Fetch all data needed for dashboard
        const [
            todayTotals,
            weekTotals,
            monthTotals,
            recentActivity,
            storePerformance,
            userMetaProgress
        ] = await Promise.all([
            // Financial summary (today, week, month)
            getTotalsForDateRange(today, null, isAdmin, userLojaIds),
            getTotalsForDateRange(startOfWeek, null, isAdmin, userLojaIds),
            getTotalsForDateRange(startOfMonth, null, isAdmin, userLojaIds),

            // Recent activities
            getRecentActivitiesForUser(userId, isAdmin, userLojaIds),

            // Store performance (admin only)
            isAdmin ? getTopStoresForUser(isAdmin, userLojaIds, currentMonth, currentYear) : [],

            // User meta progress (with error handling)
            getUserMetaProgressData(userId, currentMonth, currentYear).catch(err => {
                console.error("Error in getUserMetaProgressData:", err.message);
                return [];
            })
        ]);

        const response = {
            financialSummary: {
                today: centsToMoneyBRL(todayTotals),
                week: centsToMoneyBRL(weekTotals),
                month: centsToMoneyBRL(monthTotals),
                raw: {
                    today: todayTotals,
                    week: weekTotals,
                    month: monthTotals
                }
            },
            recentActivities: recentActivity,
            storePerformance: isAdmin ? storePerformance : null,
            userMetaProgress,
            usuario: {
                id: user.id,
                username: user.username,
                isAdmin,
                lojas: user.colaboradores.map(col => ({
                    id: col.loja_id,
                    nome: col.loja?.nome || 'Loja não encontrada'
                }))
            },
            timestamp: new Date().toISOString()
        };

        return res.status(200).json(response);
    } catch (error) {
        console.error('Error in getComprehensiveDashboard:', error);
        next(error);
    }
};

// Helper functions for the comprehensive endpoint
async function getTotalsForDateRange(startDate, endDate, isAdmin, userLojaIds) {
    const dateFilter = endDate 
        ? { gte: startDate, lte: endDate }
        : { gte: startDate };

    const caixaWhereClause = isAdmin
        ? { data: dateFilter }
        : { loja_id: { in: userLojaIds }, data: dateFilter };

    const despesaWhereClause = isAdmin
        ? { data: dateFilter }
        : { lojaId: { in: userLojaIds }, data: dateFilter };

    // Get totals using aggregation for better performance
    const [caixaTotal, despesaTotal] = await Promise.all([
        prisma.registro_caixa.aggregate({
            where: caixaWhereClause,
            _sum: { valor: true }
        }).then(result => result._sum.valor || 0),
        
        prisma.registro_despesa.aggregate({
            where: despesaWhereClause,
            _sum: { valor: true }
        }).then(result => result._sum.valor || 0)
    ]);

    return caixaTotal - despesaTotal;
}

async function getRecentActivitiesForUser(userId, isAdmin, userLojaIds) {
    const caixaWhereClause = isAdmin
        ? {}
        : { loja_id: { in: userLojaIds } };

    const despesaWhereClause = isAdmin
        ? {}
        : { lojaId: { in: userLojaIds } };

    const [caixas, despesas] = await Promise.all([
        prisma.registro_caixa.findMany({
            where: caixaWhereClause,
            orderBy: { data: 'desc' },
            take: 8,
            include: {
                loja: true,
                usuario: true
            }
        }),
        
        prisma.registro_despesa.findMany({
            where: despesaWhereClause,
            orderBy: { data: 'desc' },
            take: 7,
            include: {
                loja: true,
                usuario: true
            }
        })
    ]);

    const activities = [
        ...caixas.map(caixa => ({
            id: `caixa-${caixa.id}`,
            type: 'caixa',
            title: 'Registro de Caixa',
            description: caixa.descricao || 'Sem descrição',
            date: caixa.data,
            user: caixa.usuario?.username || 'Sistema',
            store: caixa.loja?.nome || 'Loja não especificada',
            amount: centsToMoneyBRL(caixa.valor),
            raw_amount: caixa.valor,
            entity_id: caixa.id
        })),
        ...despesas.map(despesa => ({
            id: `despesa-${despesa.id}`,
            type: 'despesa',
            title: 'Despesa',
            description: despesa.descricao || 'Sem descrição',
            date: despesa.data,
            user: despesa.usuario?.username || 'Sistema',
            store: despesa.loja?.nome || 'Loja não especificada',
            amount: -centsToMoneyBRL(despesa.valor),
            raw_amount: -despesa.valor,
            entity_id: despesa.id
        }))
    ];

    return activities
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 15);
}

async function getTopStoresForUser(isAdmin, userLojaIds, currentMonth, currentYear) {
    // Safety check for userLojaIds
    const safeUserLojaIds = Array.isArray(userLojaIds) && userLojaIds.length > 0 ? userLojaIds : [];
    
    const lojas = await prisma.loja.findMany({
        where: isAdmin ? {} : (safeUserLojaIds.length > 0 ? { id: { in: safeUserLojaIds } } : { id: 'non-existent' }),
        take: 3,
        orderBy: { nome: 'asc' }
    });

    // Get performance data for each store
    const storePerformancePromises = lojas.map(async (loja) => {
        const startOfMonth = new Date(currentYear, currentMonth - 1, 1);
        const endOfMonth = new Date(currentYear, currentMonth, 0, 23, 59, 59);

        // Get store totals for current month
        const [caixaTotal, despesaTotal] = await Promise.all([
            prisma.registro_caixa.aggregate({
                where: {
                    loja_id: loja.id,
                    data: { gte: startOfMonth, lte: endOfMonth }
                },
                _sum: { valor: true }
            }),
            prisma.registro_despesa.aggregate({
                where: {
                    lojaId: loja.id,
                    data: { gte: startOfMonth, lte: endOfMonth }
                },
                _sum: { valor: true }
            })
        ]);

        const revenue = Number(caixaTotal._sum.valor || 0);
        const expenses = Number(despesaTotal._sum.valor || 0);
        const profit = revenue - expenses;

        // Get real meta for this store from database
        const metaData = await prisma.meta.findFirst({
            where: {
                loja_campanha: {
                    loja_id: loja.id
                },
                mes_inicial: { lte: currentMonth },
                mes_final: { gte: currentMonth },
                ano_inicial: { lte: currentYear },
                ano_final: { gte: currentYear },
                ativo: true
            }
        });

        const meta = metaData ? Number(metaData.valor) : 100000; // Default to 1000 reais in cents if no meta found
        const progresso = meta > 0 ? Math.min(Math.round((profit / meta) * 100), 100) : 0;

        return {
            id: loja.id,
            nome: loja.nome,
            valor_meta: centsToMoneyBRL(meta),
            valor_realizado: centsToMoneyBRL(profit),
            progresso,
            raw: {
                valor_meta: meta,
                valor_realizado: profit
            }
        };
    });

    return await Promise.all(storePerformancePromises);
}

async function getUserMetaProgressData(userId, currentMonth, currentYear) {
    try {
        // Return empty data if no userId provided
        if (!userId) {
            return [];
        }

        const metaIndividual = await prisma.meta_individual.findFirst({
            where: {
                colaborador_id: userId,
                ativo: true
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
            },
            orderBy: {
                created_at: 'desc'
            }
        });

        if (!metaIndividual) {
            return { metaIndividual: null };
        }

        const valorMeta = Number(metaIndividual.valor_meta || 0);
        const valorRealizado = Number(metaIndividual.valor_realizado || 0);
        
        const progresso = valorMeta > 0 
            ? Math.min(Math.round((valorRealizado / valorMeta) * 100), 100) 
            : 0;

        return {
            metaIndividual: {
                id: metaIndividual.id,
                meta_nome: metaIndividual.meta?.nome || 'Meta não especificada',
                loja_nome: metaIndividual.meta?.lojaCampanha?.loja?.nome || 'Loja não especificada',
                campanha_nome: metaIndividual.meta?.lojaCampanha?.campanha?.nome || 'Campanha não especificada',
                valor_meta: centsToMoneyBRL(valorMeta),
                valor_realizado: centsToMoneyBRL(valorRealizado),
                progresso,
                achievement_level: progresso >= 100 ? "super" : "normal",
                raw: {
                    valor_meta: valorMeta,
                    valor_realizado: valorRealizado
                }
            }
        };
    } catch (error) {
        console.error('Error fetching user meta progress:', error);
        return { metaIndividual: null };
    }
}

export default {
    getRecentActivity,
    getFinancialSummary,
    getStorePerformance,
    getUserDashboard,
    getUserMetaProgress,
    getComprehensiveDashboard
};


