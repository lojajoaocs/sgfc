import prisma from '../db/db.js';
import { centsToMoneyBRL } from "../services/moneyToCents.service.js";

BigInt.prototype.toJSON = function () {
    const int = Number.parseInt(this.toString());
    return int ?? this.toString();
};

/**
 * Get orphan sales for a specific colaborador in a date range
 * Orphan sales are meta_individual_venda records with null meta_individual_id
 */
export const getOrphanSalesByColaboradorAndDateRange = async (req, res, next) => {
    try {
        const { colaboradorId, dataInicial, dataFinal } = req.body;

        if (!colaboradorId || !dataInicial || !dataFinal) {
            return res.status(400).json({
                error: 'colaboradorId, dataInicial e dataFinal são obrigatórios'
            });
        }

        const startDate = new Date(dataInicial);
        const endDate = new Date(dataFinal);

        // Get orphan sales for the colaborador in the date range
        const orphanSales = await prisma.meta_individual_venda.findMany({
            where: {
                colaborador_id: colaboradorId,
                meta_individual_id: null, // This makes them orphan sales
                data_venda: {
                    gte: startDate,
                    lte: endDate
                }
            },
            include: {
                colaborador: {
                    select: {
                        id: true,
                        username: true,
                        fullName: true,
                        email: true
                    }
                }
            },
            orderBy: {
                data_venda: 'desc'
            }
        });

        // Format the response
        const formattedSales = orphanSales.map(sale => ({
            ...sale,
            valor: centsToMoneyBRL(sale.valor),
            valor_cents: sale.valor // Keep original value for calculations
        }));

        // Calculate total value
        const totalValue = orphanSales.reduce((sum, sale) => sum + sale.valor, 0);

        return res.status(200).json({
            sales: formattedSales,
            totalValue: centsToMoneyBRL(totalValue),
            totalValueCents: totalValue,
            count: orphanSales.length
        });

    } catch (error) {
        console.error('Error in getOrphanSalesByColaboradorAndDateRange:', error);
        next(error);
    }
};

/**
 * Link orphan sales to a meta individual
 * This function handles the case where multiple metas might overlap in period
 */
export const linkOrphanSalesToMeta = async (req, res, next) => {
    try {
        const { 
            colaboradorId, 
            metaIndividualId, 
            salesIds, // Array of orphan sale IDs to link
            dataInicial,
            dataFinal 
        } = req.body;

        if (!colaboradorId || !metaIndividualId || !Array.isArray(salesIds) || salesIds.length === 0) {
            return res.status(400).json({
                error: 'colaboradorId, metaIndividualId e salesIds são obrigatórios'
            });
        }

        // Verify the meta individual exists and belongs to the colaborador
        const metaIndividual = await prisma.meta_individual.findUnique({
            where: { id: metaIndividualId },
            include: {
                meta: true
            }
        });

        if (!metaIndividual) {
            return res.status(404).json({
                error: 'Meta individual não encontrada'
            });
        }

        if (metaIndividual.colaborador_id !== colaboradorId) {
            return res.status(400).json({
                error: 'Meta individual não pertence ao colaborador especificado'
            });
        }

        // Verify all sales exist and are orphans
        const salesToLink = await prisma.meta_individual_venda.findMany({
            where: {
                id: { in: salesIds },
                colaborador_id: colaboradorId,
                meta_individual_id: null // Must be orphan sales
            }
        });

        if (salesToLink.length !== salesIds.length) {
            return res.status(400).json({
                error: 'Algumas vendas não foram encontradas ou já estão vinculadas a uma meta'
            });
        }

        // Check if sales dates are within the meta period
        const metaStartDate = new Date(metaIndividual.data_inicial);
        const metaEndDate = new Date(metaIndividual.data_final);

        const invalidSales = salesToLink.filter(sale => {
            const saleDate = new Date(sale.data_venda);
            return saleDate < metaStartDate || saleDate > metaEndDate;
        });

        if (invalidSales.length > 0) {
            return res.status(400).json({
                error: 'Algumas vendas estão fora do período da meta individual',
                invalidSales: invalidSales.map(sale => ({
                    id: sale.id,
                    data_venda: sale.data_venda,
                    valor: centsToMoneyBRL(sale.valor)
                }))
            });
        }

        // Calculate total value to be added
        const totalValue = salesToLink.reduce((sum, sale) => sum + sale.valor, 0);

        // Start transaction to link sales and update meta
        const result = await prisma.$transaction(async (prisma) => {
            // Link all sales to the meta individual
            const linkedSales = await prisma.meta_individual_venda.updateMany({
                where: {
                    id: { in: salesIds }
                },
                data: {
                    meta_individual_id: metaIndividualId
                }
            });

            // Update the meta individual's valor_realizado
            const updatedMetaIndividual = await prisma.meta_individual.update({
                where: { id: metaIndividualId },
                data: {
                    valor_realizado: {
                        increment: totalValue
                    }
                }
            });

            // Update the parent meta's valor_realizado
            await prisma.meta.update({
                where: { id: metaIndividual.meta_id },
                data: {
                    valor_realizado: {
                        increment: totalValue
                    }
                }
            });

            return {
                linkedSales,
                updatedMetaIndividual,
                totalLinkedValue: totalValue
            };
        });

        return res.status(200).json({
            message: 'Vendas órfãs vinculadas com sucesso',
            linkedSalesCount: result.linkedSales.count,
            totalLinkedValue: centsToMoneyBRL(result.totalLinkedValue),
            totalLinkedValueCents: result.totalLinkedValue,
            metaIndividual: {
                ...result.updatedMetaIndividual,
                valor_realizado: centsToMoneyBRL(result.updatedMetaIndividual.valor_realizado),
                valor_meta: centsToMoneyBRL(result.updatedMetaIndividual.valor_meta)
            }
        });

    } catch (error) {
        console.error('Error in linkOrphanSalesToMeta:', error);
        next(error);
    }
};

/**
 * Check for orphan sales when a new meta individual is created or period is updated
 * This function finds overlapping orphan sales and returns them for potential linking
 */
export const checkForOrphanSalesInPeriod = async (req, res, next) => {
    try {
        const { colaboradorId, dataInicial, dataFinal, excludeMetaIndividualId } = req.body;

        if (!colaboradorId || !dataInicial || !dataFinal) {
            return res.status(400).json({
                error: 'colaboradorId, dataInicial e dataFinal são obrigatórios'
            });
        }

        const startDate = new Date(dataInicial);
        const endDate = new Date(dataFinal);

        // Find orphan sales in the period
        const orphanSales = await prisma.meta_individual_venda.findMany({
            where: {
                colaborador_id: colaboradorId,
                meta_individual_id: null,
                data_venda: {
                    gte: startDate,
                    lte: endDate
                }
            },
            orderBy: {
                data_venda: 'desc'
            }
        });

        if (orphanSales.length === 0) {
            return res.status(200).json({
                hasOrphanSales: false,
                orphanSales: [],
                totalValue: 0,
                count: 0
            });
        }

        // Also check for overlapping metas in the same period
        const whereClause = {
            colaborador_id: colaboradorId,
            ativo: true,
            OR: [
                {
                    data_inicial: {
                        lte: endDate
                    },
                    data_final: {
                        gte: startDate
                    }
                }
            ]
        };

        // Exclude current meta individual if updating
        if (excludeMetaIndividualId) {
            whereClause.id = { not: excludeMetaIndividualId };
        }

        const overlappingMetas = await prisma.meta_individual.findMany({
            where: whereClause,
            include: {
                meta: {
                    select: {
                        id: true,
                        nome: true
                    }
                }
            },
            orderBy: {
                data_inicial: 'desc'
            }
        });

        // Format response
        const formattedSales = orphanSales.map(sale => ({
            ...sale,
            valor: centsToMoneyBRL(sale.valor),
            valor_cents: sale.valor
        }));

        const totalValue = orphanSales.reduce((sum, sale) => sum + sale.valor, 0);

        return res.status(200).json({
            hasOrphanSales: true,
            orphanSales: formattedSales,
            totalValue: centsToMoneyBRL(totalValue),
            totalValueCents: totalValue,
            count: orphanSales.length,
            overlappingMetas: overlappingMetas.map(meta => ({
                id: meta.id,
                metaName: meta.meta.nome,
                dataInicial: meta.data_inicial,
                dataFinal: meta.data_final,
                valorMeta: centsToMoneyBRL(meta.valor_meta),
                valorRealizado: centsToMoneyBRL(meta.valor_realizado)
            }))
        });

    } catch (error) {
        console.error('Error in checkForOrphanSalesInPeriod:', error);
        next(error);
    }
};
