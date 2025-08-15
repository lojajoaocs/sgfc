import prisma from '../db/db.js';
import { centsToMoneyBRL } from '../services/moneytocents.service.js';

// Fix missing import
if (!prisma) {
    throw new Error('Prisma client not initialized');
}

/**
 * Dashboard Service - Extracted business logic for better organization
 */

export class DashboardService {
    static async getUserPermissions(userId) {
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
            throw new Error("User not found");
        }

        const isAdmin = user.capacidades.some(cap =>
            cap.codigo === 'ADMIN' || cap.codigo === 'ALL-USERS'
        );

        const userLojaIds = user.colaboradores.map(col => col.loja_id);

        return { user, isAdmin, userLojaIds };
    }

    static buildWhereClause(isAdmin, userLojaIds, fieldName = 'loja_id') {
        return isAdmin ? {} : { [fieldName]: { in: userLojaIds } };
    }

    static async getFinancialDataForDateRange(startDate, endDate, isAdmin, userLojaIds) {
        const caixaWhereClause = this.buildWhereClause(isAdmin, userLojaIds, 'loja_id');
        const despesaWhereClause = this.buildWhereClause(isAdmin, userLojaIds, 'lojaId');

        const dateFilter = endDate 
            ? { gte: startDate, lte: endDate }
            : { gte: startDate };

        // Use Promise.all for parallel queries
        const [
            caixas,
            caixasPE,
            caixasVC,
            despesas,
            despesasPE,
            despesasVC
        ] = await Promise.all([
            // Regular caixas
            prisma.registro_Caixa.aggregate({
                where: { ...caixaWhereClause, data: dateFilter },
                _sum: { valor: true },
                _count: true
            }),

            // Ponto Extra caixas
            prisma.registro_Caixa_Ponto_Extra.aggregate({
                where: { ...caixaWhereClause, data: dateFilter },
                _sum: { valor: true },
                _count: true
            }),

            // Venda Corporativa caixas
            prisma.registro_Caixa_Venda_Corporativa.aggregate({
                where: { ...caixaWhereClause, data: dateFilter },
                _sum: { valor: true },
                _count: true
            }),

            // Regular despesas
            prisma.registro_Despesa.aggregate({
                where: { ...despesaWhereClause, data: dateFilter },
                _sum: { valor: true },
                _count: true
            }),

            // Ponto Extra despesas
            prisma.registro_Despesa_Ponto_Extra.aggregate({
                where: { ...caixaWhereClause, data: dateFilter },
                _sum: { valor: true },
                _count: true
            }),

            // Venda Corporativa despesas
            prisma.registro_Despesa_Venda_Corporativa.aggregate({
                where: { ...caixaWhereClause, data: dateFilter },
                _sum: { valor: true },
                _count: true
            })
        ]);

        const totalRevenue = 
            (caixas._sum.valor || 0) +
            (caixasPE._sum.valor || 0) +
            (caixasVC._sum.valor || 0);

        const totalExpenses = 
            (despesas._sum.valor || 0) +
            (despesasPE._sum.valor || 0) +
            (despesasVC._sum.valor || 0);

        const totalCount = 
            (caixas._count || 0) +
            (caixasPE._count || 0) +
            (caixasVC._count || 0) +
            (despesas._count || 0) +
            (despesasPE._count || 0) +
            (despesasVC._count || 0);

        return {
            revenue: totalRevenue,
            expenses: totalExpenses,
            profit: totalRevenue - totalExpenses,
            count: totalCount
        };
    }

    static async getRecentActivitiesOptimized(isAdmin, userLojaIds, limit = 15) {
        const caixaWhereClause = this.buildWhereClause(isAdmin, userLojaIds, 'loja_id');
        const despesaWhereClause = this.buildWhereClause(isAdmin, userLojaIds, 'lojaId');

        // Use raw SQL with UNION for better performance
        const recentActivities = await prisma.$queryRaw`
            (
                SELECT 
                    'caixa' as type,
                    id,
                    valor,
                    data,
                    descricao,
                    user_id,
                    loja_id,
                    NULL as entity_type
                FROM registros_caixas 
                WHERE ${isAdmin ? prisma.Prisma.sql`1=1` : prisma.Prisma.sql`loja_id = ANY(${userLojaIds})`}
                ORDER BY data DESC
                LIMIT ${limit / 3}
            )
            UNION ALL
            (
                SELECT 
                    'caixa-pe' as type,
                    id,
                    valor,
                    data,
                    descricao,
                    user_id,
                    loja_id,
                    'ponto-extra' as entity_type
                FROM registros_caixas_pontos_extras
                WHERE ${isAdmin ? prisma.Prisma.sql`1=1` : prisma.Prisma.sql`loja_id = ANY(${userLojaIds})`}
                ORDER BY data DESC
                LIMIT ${limit / 6}
            )
            UNION ALL
            (
                SELECT 
                    'despesa' as type,
                    id,
                    valor,
                    data,
                    descricao,
                    "userId" as user_id,
                    "lojaId" as loja_id,
                    NULL as entity_type
                FROM registros_despesas
                WHERE ${isAdmin ? prisma.Prisma.sql`1=1` : prisma.Prisma.sql`"lojaId" = ANY(${userLojaIds})`}
                ORDER BY data DESC
                LIMIT ${limit / 3}
            )
            ORDER BY data DESC
            LIMIT ${limit}
        `;

        // Get additional data for activities in a single query
        const userIds = [...new Set(recentActivities.map(a => a.user_id))];
        const lojaIds = [...new Set(recentActivities.map(a => a.loja_id))];

        const [users, lojas] = await Promise.all([
            prisma.user.findMany({
                where: { id: { in: userIds } },
                select: { id: true, username: true }
            }),
            prisma.loja.findMany({
                where: { id: { in: lojaIds } },
                select: { id: true, nome: true }
            })
        ]);

        const userMap = new Map(users.map(u => [u.id, u]));
        const lojaMap = new Map(lojas.map(l => [l.id, l]));

        return recentActivities.map(activity => ({
            id: `${activity.type}-${activity.id}`,
            type: activity.type.startsWith('despesa') ? 'despesa' : 'caixa',
            title: this.getActivityTitle(activity.type),
            description: activity.descricao || 'Sem descrição',
            date: activity.data,
            user: userMap.get(activity.user_id)?.username || 'Sistema',
            store: lojaMap.get(activity.loja_id)?.nome || 'Loja não especificada',
            amount: activity.type.startsWith('despesa') 
                ? -centsToMoneyBRL(activity.valor)
                : centsToMoneyBRL(activity.valor),
            raw_amount: activity.type.startsWith('despesa') 
                ? -activity.valor 
                : activity.valor,
            entity_id: activity.id,
            entity_type: activity.entity_type
        }));
    }

    static getActivityTitle(type) {
        const titles = {
            'caixa': 'Registro de Caixa',
            'caixa-pe': 'Caixa Ponto Extra',
            'caixa-vc': 'Caixa Venda Corporativa',
            'despesa': 'Despesa',
            'despesa-pe': 'Despesa Ponto Extra',
            'despesa-vc': 'Despesa Venda Corporativa'
        };
        return titles[type] || 'Atividade';
    }

    static async getStorePerformanceOptimized(isAdmin, userLojaIds, currentMonth, currentYear) {
        const startOfMonth = new Date(currentYear, currentMonth - 1, 1);
        const endOfMonth = new Date(currentYear, currentMonth, 0, 23, 59, 59);

        // Get stores and their performance in a single query using aggregation
        const storePerformance = await prisma.loja.findMany({
            where: isAdmin ? {} : { id: { in: userLojaIds } },
            include: {
                _count: {
                    select: {
                        registrosCaixas: {
                            where: { data: { gte: startOfMonth, lte: endOfMonth } }
                        },
                        registrosDespesas: {
                            where: { data: { gte: startOfMonth, lte: endOfMonth } }
                        }
                    }
                }
            },
            orderBy: { nome: 'asc' }
        });

        // Get metas for current month in a single query
        const metas = await prisma.meta.findMany({
            where: {
                mes_inicial: { lte: currentMonth },
                mes_final: { gte: currentMonth },
                ano_inicial: { lte: currentYear },
                ano_final: { gte: currentYear },
                lojaCampanha: {
                    loja_id: isAdmin ? undefined : { in: userLojaIds }
                }
            },
            include: {
                lojaCampanha: {
                    select: {
                        loja_id: true
                    }
                }
            }
        });

        const metasByLoja = new Map(metas.map(meta => [meta.lojaCampanha.loja_id, meta]));

        // Calculate totals for all stores in parallel
        const storeResults = await Promise.all(
            storePerformance.map(async (loja) => {
                const totals = await this.getFinancialDataForDateRange(
                    startOfMonth, 
                    endOfMonth, 
                    false, 
                    [loja.id]
                );

                const meta = metasByLoja.get(loja.id);
                const valorMeta = meta ? Number(meta.valor) : 0;
                const progresso = valorMeta > 0 
                    ? Math.min(Math.round((totals.profit / valorMeta) * 100), 100) 
                    : 0;

                return {
                    id: loja.id,
                    nome: loja.nome,
                    valor_meta: centsToMoneyBRL(valorMeta),
                    valor_realizado: centsToMoneyBRL(totals.profit),
                    progresso,
                    raw: {
                        valor_meta: valorMeta,
                        valor_realizado: totals.profit
                    }
                };
            })
        );

        return storeResults
            .sort((a, b) => b.progresso - a.progresso)
            .slice(0, 3);
    }
}
