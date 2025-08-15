import prisma from '../db/db.js';
import { centsToMoneyBRL } from './moneytocents.service.js';

/**
 * Dashboard Activity Service
 * Handles recent activities and user actions
 */
export class DashboardActivityService {
    
    /**
     * Format time ago for activities
     */
    static formatTimeAgo(date) {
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
    }

    /**
     * Get recent activities with proper formatting
     */
    static async getRecentActivities(limit = 15, lojaId = null) {
        const caixaWhere = lojaId ? { loja_id: lojaId } : {};
        const despesaWhere = lojaId ? { lojaId: lojaId } : {};

        // Get recent activities from both tables
        const [recentCaixas, recentDespesas] = await Promise.all([
            prisma.registro_Caixa.findMany({
                where: caixaWhere,
                orderBy: { data: 'desc' },
                take: Math.ceil(limit * 0.6), // 60% caixas
                include: {
                    loja: true,
                    usuario: true
                }
            }),
            prisma.registro_Despesa.findMany({
                where: despesaWhere,
                orderBy: { data: 'desc' },
                take: Math.ceil(limit * 0.4), // 40% despesas
                include: {
                    loja: true,
                    usuario: true
                }
            })
        ]);

        // Combine and format activities
        const activities = [
            ...recentCaixas.map(caixa => ({
                id: caixa.id,
                type: 'revenue',
                title: `Registro de Caixa - ${caixa.loja?.nome || 'N/A'}`,
                description: caixa.descricao || 'Sem descrição',
                user: caixa.usuario?.username || 'Sistema',
                store: caixa.loja?.nome || 'N/A',
                amount: {
                    formatted: centsToMoneyBRL(caixa.valor),
                    raw: Number(caixa.valor)
                },
                timeAgo: this.formatTimeAgo(caixa.data),
                date: caixa.data,
                entityType: 'caixa'
            })),
            ...recentDespesas.map(despesa => ({
                id: despesa.id,
                type: 'expense',
                title: `Despesa - ${despesa.loja?.nome || 'N/A'}`,
                description: despesa.descricao || 'Sem descrição',
                user: despesa.usuario?.username || 'Sistema',
                store: despesa.loja?.nome || 'N/A',
                amount: {
                    formatted: `-${centsToMoneyBRL(despesa.valor)}`,
                    raw: -Number(despesa.valor)
                },
                timeAgo: this.formatTimeAgo(despesa.data),
                date: despesa.data,
                entityType: 'despesa'
            }))
        ];

        // Sort by date and limit results
        return activities
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, limit);
    }

    /**
     * Get activities for specific user
     */
    static async getUserActivities(userId, limit = 10) {
        const [userCaixas, userDespesas] = await Promise.all([
            prisma.registro_Caixa.findMany({
                where: { user_id: userId },
                orderBy: { data: 'desc' },
                take: Math.ceil(limit * 0.6),
                include: {
                    loja: true,
                    tipoPagamento: true
                }
            }),
            prisma.registro_Despesa.findMany({
                where: { userId: userId },
                orderBy: { data: 'desc' },
                take: Math.ceil(limit * 0.4),
                include: {
                    loja: true,
                    tipoDespesa: true
                }
            })
        ]);

        const activities = [
            ...userCaixas.map(caixa => ({
                id: `caixa-${caixa.id}`,
                type: 'caixa',
                title: 'Registro de Caixa',
                description: caixa.descricao || 'Sem descrição',
                store: caixa.loja?.nome || 'Loja não especificada',
                payment: caixa.tipoPagamento?.nome || 'Não especificado',
                amount: centsToMoneyBRL(caixa.valor),
                raw_amount: caixa.valor,
                entity_id: caixa.id,
                date: caixa.data
            })),
            ...userDespesas.map(despesa => ({
                id: `despesa-${despesa.id}`,
                type: 'despesa',
                title: `Despesa: ${despesa.tipoDespesa?.nome || 'Geral'}`,
                description: despesa.descricao || 'Sem descrição',
                store: despesa.loja?.nome || 'Loja não especificada',
                amount: -centsToMoneyBRL(despesa.valor),
                raw_amount: -despesa.valor,
                entity_id: despesa.id,
                date: despesa.data
            }))
        ];

        return activities
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, limit);
    }

    /**
     * Get activity statistics for dashboard
     */
    static async getActivityStatistics(startDate, endDate, lojaId = null) {
        const caixaWhere = {
            data: { gte: startDate, lte: endDate }
        };
        
        const despesaWhere = {
            data: { gte: startDate, lte: endDate }
        };

        if (lojaId) {
            caixaWhere.loja_id = lojaId;
            despesaWhere.lojaId = lojaId;
        }

        const [caixaStats, despesaStats] = await Promise.all([
            prisma.registro_Caixa.aggregate({
                where: caixaWhere,
                _count: true,
                _avg: { valor: true },
                _max: { valor: true },
                _min: { valor: true }
            }),
            prisma.registro_Despesa.aggregate({
                where: despesaWhere,
                _count: true,
                _avg: { valor: true },
                _max: { valor: true },
                _min: { valor: true }
            })
        ]);

        return {
            caixa: {
                count: caixaStats._count || 0,
                average: {
                    total: Number(caixaStats._avg.valor || 0),
                    formatted: centsToMoneyBRL(Number(caixaStats._avg.valor || 0)),
                    raw: Number(caixaStats._avg.valor || 0) / 100
                },
                max: {
                    total: Number(caixaStats._max.valor || 0),
                    formatted: centsToMoneyBRL(Number(caixaStats._max.valor || 0)),
                    raw: Number(caixaStats._max.valor || 0) / 100
                },
                min: {
                    total: Number(caixaStats._min.valor || 0),
                    formatted: centsToMoneyBRL(Number(caixaStats._min.valor || 0)),
                    raw: Number(caixaStats._min.valor || 0) / 100
                }
            },
            despesa: {
                count: despesaStats._count || 0,
                average: {
                    total: Number(despesaStats._avg.valor || 0),
                    formatted: centsToMoneyBRL(Number(despesaStats._avg.valor || 0)),
                    raw: Number(despesaStats._avg.valor || 0) / 100
                },
                max: {
                    total: Number(despesaStats._max.valor || 0),
                    formatted: centsToMoneyBRL(Number(despesaStats._max.valor || 0)),
                    raw: Number(despesaStats._max.valor || 0) / 100
                },
                min: {
                    total: Number(despesaStats._min.valor || 0),
                    formatted: centsToMoneyBRL(Number(despesaStats._min.valor || 0)),
                    raw: Number(despesaStats._min.valor || 0) / 100
                }
            }
        };
    }
}
