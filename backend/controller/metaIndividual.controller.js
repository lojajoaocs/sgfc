import prisma from '../db/db.js';
import { centsToMoneyBRL, stringToCentsBRL } from "../services/moneyToCents.service.js";
import { validateMetaIndividualSum } from "../services/metaUpdate.service.js";

BigInt.prototype.toJSON = function () {
    const int = Number.parseInt(this.toString());
    return int ?? this.toString();
};

export const getMetaIndividual = async (req, res, next) => {
    const { id } = req.body;
    try {
        const metaIndividual = await prisma.meta_individual.findUnique({
            where: {
                id: id
            },
            relationLoadStrategy: "join",
            include: {
                meta: true,
                colaborador: true,
            }
        });
        if (!metaIndividual) {
            return res.status(404).json([]);
        }
        metaIndividual.valor_realizado = centsToMoneyBRL(metaIndividual.valor_realizado);
        metaIndividual.valor_meta = centsToMoneyBRL(metaIndividual.valor_meta);
        return res.status(200).json(metaIndividual);
    } catch (error) {
        next(error);

    }
};

export const createMetaIndividual = async (req, res, next) => {
    try {
        const {
            meta,
            colaborador,
            data_inicial,
            data_final,
            desafio_percentual = 30,
            super_meta_percentual = 50
        } = req.body;

        let { valor_realizado = 0, valor_meta = 0 } = req.body;

        const di = new Date(data_inicial);
        const df = new Date(data_final);

        if (typeof valor_realizado === "string") {
            valor_realizado = stringToCentsBRL(valor_realizado);
        }

        if (typeof valor_meta === "string") {
            valor_meta = stringToCentsBRL(valor_meta);
        }

        // Validate that the new valor_realizado won't exceed store revenue
        if (valor_realizado > 0) {
            const validation = await validateMetaIndividualSum(meta, null, valor_realizado);
            if (!validation.isValid) {
                return res.status(400).json({
                    error: 'O valor realizado não pode exceder a receita real da loja no período. Vendedores não podem declarar vendas superiores ao faturamento real da loja.',
                    details: {
                        storeRevenue: validation.storeRevenue,
                        currentSum: validation.currentSum,
                        attemptedSum: validation.newSum,
                        lojaName: validation.lojaName,
                        period: validation.period
                    }
                });
            }
        }

        // Start a transaction
        const result = await prisma.$transaction(async (prisma) => {
            // Create the new meta individual
            const newRegister = await prisma.meta_individual.create({
                data: {
                    meta: { connect: { id: meta } },
                    colaborador: { connect: { id: colaborador } },
                    data_inicial: di,
                    data_final: df,
                    valor_realizado: valor_realizado,
                    valor_meta: valor_meta,
                    desafio_percentual: desafio_percentual,
                    super_meta_percentual: super_meta_percentual
                }
            });

            // Check for orphan sales in the period that could be linked
            const orphanSales = await prisma.meta_individual_venda.findMany({
                where: {
                    colaborador_id: colaborador,
                    meta_individual_id: null,
                    data_venda: {
                        gte: di,
                        lte: df
                    }
                }
            });

            // Store orphan sales info to return with the response
            newRegister.orphanSalesFound = orphanSales.length > 0;
            newRegister.orphanSalesCount = orphanSales.length;
            newRegister.orphanSalesTotalValue = orphanSales.reduce((sum, sale) => sum + sale.valor, 0);

            // If there's a valor_realizado, update the parent meta
            if (valor_realizado > 0) {
                // Get the parent meta
                const parentMeta = await prisma.meta.findUnique({
                    where: { id: meta }
                });

                if (parentMeta) {
                    // Calculate new meta_realizado for the parent meta
                    let currentMetaRealizado = 0;
                    if (typeof parentMeta.meta_realizado === 'string') {
                        currentMetaRealizado = stringToCentsBRL(parentMeta.meta_realizado);
                    } else {
                        currentMetaRealizado = parentMeta.meta_realizado || 0;
                    }

                    const newMetaRealizado = currentMetaRealizado + valor_realizado;

                    // Update the parent meta
                    await prisma.meta.update({
                        where: { id: meta },
                        data: {
                            meta_realizado: newMetaRealizado
                        }
                    });
                }
            }

            return newRegister;
        });

        return res.status(201).json(result);
    } catch (error) {
        console.log('Error in createMetaIndividual Controller', error);
        next(error);
    }
};

export const deleteMetaIndividual = async (req, res, next) => {
    try {
        const { id } = req.body;

        // Find the meta individual to get its valor_realizado and meta_id
        const metaIndividual = await prisma.meta_individual.findUnique({
            where: { id }
        });

        if (!metaIndividual) {
            return res.status(404).json({ error: 'Meta individual not found' });
        }

        // Start a transaction
        await prisma.$transaction(async (prisma) => {
            // Delete the meta individual
            await prisma.meta_individual.delete({
                where: { id }
            });

            // If there was a valor_realizado, update the parent meta
            if (metaIndividual.valor_realizado > 0) {
                // Get the parent meta
                const parentMeta = await prisma.meta.findUnique({
                    where: { id: metaIndividual.meta_id }
                });

                if (parentMeta) {
                    // Calculate new meta_realizado for the parent meta
                    let currentMetaRealizado = 0;
                    if (typeof parentMeta.meta_realizado === 'string') {
                        currentMetaRealizado = stringToCentsBRL(parentMeta.meta_realizado);
                    } else {
                        currentMetaRealizado = parentMeta.meta_realizado || 0;
                    }

                    // Subtract the valor_realizado from the meta_realizado, ensuring we don't go below zero
                    let valorRealizadoToSubtract = 0;
                    if (typeof metaIndividual.valor_realizado === 'string') {
                        valorRealizadoToSubtract = stringToCentsBRL(metaIndividual.valor_realizado);
                    } else {
                        valorRealizadoToSubtract = metaIndividual.valor_realizado || 0;
                    }

                    const newMetaRealizado = Math.max(0, currentMetaRealizado - valorRealizadoToSubtract);

                    // Update the parent meta
                    await prisma.meta.update({
                        where: { id: metaIndividual.meta_id },
                        data: {
                            meta_realizado: newMetaRealizado
                        }
                    });
                }
            }
        });

        return res.status(200).json([]);
    } catch (error) {
        next(error);
    }
};

export const updateMetaIndividual = async (req, res, next) => {

    const { meta,
        colaborador,
        data_inicial,
        data_final,
        desafio_percentual,
        super_meta_percentual,
        ativo } = req.body;

    const { id } = req.body;

    let { valor_realizado, valor_meta } = req.body;

    let colaboradorUpdate = {}
    let metaUpdate = {}
    let di, df;

    if (data_inicial) {
        di = new Date(`${data_inicial}T00:00:00-03:00`);
    }

    if (data_final) {
        df = new Date(`${data_final}T00:00:00-03:00`);
    }

    try {

        let metaIndividual = await prisma.meta_individual.findUnique({
            where: {
                id: id
            },
        });

        if (typeof valor_realizado === "string" && !null) {
            valor_realizado = stringToCentsBRL(valor_realizado);
        }

        if (typeof valor_meta === "string" && !null) {
            valor_meta = stringToCentsBRL(valor_meta);
        }

        // Validate that the updated valor_realizado won't exceed store revenue
        if (valor_realizado > 0) {
            const metaIdToCheck = meta || metaIndividual.meta_id;
            const validation = await validateMetaIndividualSum(metaIdToCheck, id, valor_realizado);
            if (!validation.isValid) {
                return res.status(400).json({
                    error: 'O valor realizado não pode exceder a receita real da loja no período. Vendedores não podem declarar vendas superiores ao faturamento real da loja.',
                    details: {
                        storeRevenue: validation.storeRevenue,
                        currentSum: validation.currentSum,
                        attemptedSum: validation.newSum,
                        lojaName: validation.lojaName,
                        period: validation.period
                    }
                });
            }
        }

        if (colaborador) {
            colaboradorUpdate = { connect: { id: colaborador } }
        }

        if (meta) {
            metaUpdate = { connect: { id: meta } }
        }



        metaIndividual = await prisma.meta_individual.update({
            where: {
                id: id
            },
            data: {
                meta: metaUpdate,
                colaborador: colaboradorUpdate,
                data_inicial: di || metaIndividual.data_inicial,
                data_final: df || metaIndividual.data_final,
                valor_realizado: valor_realizado || metaIndividual.valor_realizado,
                valor_meta: valor_meta || metaIndividual.valor_meta,
                desafio_percentual: desafio_percentual,
                super_meta_percentual: super_meta_percentual,
                ativo: ativo === undefined ? meta.ativo : ativo,
            }
        });

        return res.status(201).json(metaIndividual);


    } catch (error) {
        next(error);

    }
}

export const getAllMetaIndividual = async (req, res, next) => {
    try {
        const metaIndividual = await prisma.meta_individual.findMany({
            relationLoadStrategy: "join",
            include: {
                meta: {
                    include: {
                        loja_campanha: {
                            include: {
                                campanha: true,
                                loja: true
                            }
                        }
                    }
                },
                colaborador: true,
            }
        });

        if (metaIndividual.length === 0) {
            return res.status(200).json([]);
        }
        metaIndividual.forEach(metaIndividual => {
            metaIndividual.valor_meta = centsToMoneyBRL(metaIndividual.valor_meta);
            metaIndividual.valor_realizado = centsToMoneyBRL(metaIndividual.valor_realizado);
        });
        return res.status(200).json(metaIndividual);

    } catch (error) {
        next(error);

    }
};

export const getAllMetaIndividualByUser = async (req, res, next) => {

    const { user_id: id } = req.body;

    try {
        const metaIndividual = await prisma.meta_individual.findMany({
            where: {
                colaborador: {
                    id: id
                }
            },
            relationLoadStrategy: "join",
            include: {
                meta: {
                    include: {
                        loja_campanha: {
                            include: {
                                campanha: true,
                                loja: true
                            }
                        }
                    }
                },
                colaborador: true,
            }
        });

        if (metaIndividual.length === 0) {
            return res.status(200).json([]);
        }
        return res.status(200).json(metaIndividual);

    } catch (error) {
        next(error);

    }
};

export const updateMetaIndividualWithParentUpdate = async (req, res, next) => {
    try {
        const { id, meta, colaborador, data_inicial, data_final, desafio_percentual, super_meta_percentual, ativo } = req.body;

        let { valor_realizado, valor_meta } = req.body;

        // Find the current meta individual to get the old valor_realizado
        const currentMetaIndividual = await prisma.meta_individual.findUnique({
            where: { id }
        });

        if (!currentMetaIndividual) {
            return res.status(404).json({ error: 'Meta individual not found' });
        }

        // Convert string values to numbers for calculation
        let oldValorRealizado = 0;
        if (typeof currentMetaIndividual.valor_realizado === 'string') {
            oldValorRealizado = stringToCentsBRL(currentMetaIndividual.valor_realizado);
        } else {
            oldValorRealizado = currentMetaIndividual.valor_realizado || 0;
        }

        let newValorRealizado = 0;
        if (typeof valor_realizado === 'string') {
            newValorRealizado = stringToCentsBRL(valor_realizado);
        } else {
            newValorRealizado = valor_realizado || 0;
        }

        // Calculate the difference
        const difference = newValorRealizado - oldValorRealizado;
        console.log('Old valor_realizado:', oldValorRealizado);
        console.log('New valor_realizado:', newValorRealizado);
        console.log('Difference:', difference);

        // Format dates
        let di, df;
        if (data_inicial) {
            di = new Date(`${data_inicial}T00:00:00-03:00`);
        }

        if (data_final) {
            df = new Date(`${data_final}T00:00:00-03:00`);
        }

        // Convert valor_meta if it's a string
        if (typeof valor_meta === 'string' && valor_meta) {
            valor_meta = stringToCentsBRL(valor_meta);
        }

        // Validate that the updated valor_realizado won't exceed store revenue
        if (newValorRealizado > 0) {
            const metaIdToCheck = meta || currentMetaIndividual.meta_id;
            const validation = await validateMetaIndividualSum(metaIdToCheck, id, newValorRealizado);
            if (!validation.isValid) {
                return res.status(400).json({
                    error: 'O valor realizado não pode exceder a receita real da loja no período. Vendedores não podem declarar vendas superiores ao faturamento real da loja.',
                    details: {
                        storeRevenue: validation.storeRevenue,
                        currentSum: validation.currentSum,
                        attemptedSum: validation.newSum,
                        lojaName: validation.lojaName,
                        period: validation.period
                    }
                });
            }
        }

        // Prepare update data for meta individual
        let colaboradorUpdate = {}
        let metaUpdate = {}

        if (colaborador) {
            colaboradorUpdate = { connect: { id: colaborador } }
        }

        if (meta) {
            metaUpdate = { connect: { id: meta } }
        }

        // First update the meta individual without a transaction
        const updatedMetaIndividual = await prisma.meta_individual.update({
            where: { id },
            data: {
                meta: metaUpdate,
                colaborador: colaboradorUpdate,
                data_inicial: di || currentMetaIndividual.data_inicial,
                data_final: df || currentMetaIndividual.data_final,
                valor_realizado: newValorRealizado,
                valor_meta: valor_meta || currentMetaIndividual.valor_meta,
                desafio_percentual,
                super_meta_percentual,
                ativo: ativo === undefined ? currentMetaIndividual.ativo : ativo,
            }
        });

        // If there's a change in valor_realizado, update the parent meta
        if (difference !== 0) {
            // Get the parent meta ID (either the new one or the existing one)
            const parentMetaId = meta || currentMetaIndividual.meta_id;

            // Get the parent meta
            const parentMeta = await prisma.meta.findUnique({
                where: { id: parentMetaId }
            });

            if (parentMeta) {
                // Calculate new valor_realizado for the parent meta
                let currentValorRealizado = 0;
                if (typeof parentMeta.valor_realizado === 'string') {
                    currentValorRealizado = stringToCentsBRL(parentMeta.valor_realizado);
                } else {
                    currentValorRealizado = parentMeta.valor_realizado || 0;
                }

                console.log('Current parent valor_realizado:', currentValorRealizado);

                // Ensure we don't go below zero
                const newValorRealizado = Math.max(0, currentValorRealizado + difference);
                console.log('New parent valor_realizado:', newValorRealizado);

                // Update the parent meta with the correct field name
                await prisma.meta.update({
                    where: { id: parentMetaId },
                    data: {
                        valor_realizado: newValorRealizado
                    }
                });
            }
        }

        // Format the result for response
        updatedMetaIndividual.valor_realizado = centsToMoneyBRL(updatedMetaIndividual.valor_realizado);
        updatedMetaIndividual.valor_meta = centsToMoneyBRL(updatedMetaIndividual.valor_meta);
        console.log('Updated meta individual:', updatedMetaIndividual);

        return res.status(200).json(updatedMetaIndividual);
    } catch (error) {
        console.error('Error in updateMetaIndividualWithParentUpdate:', error);
        next(error);
    }
};

export const getAvailableRevenueForMeta = async (req, res, next) => {
    try {
        const { metaId, excludeMetaIndividualId } = req.query;
        
        if (!metaId) {
            return res.status(400).json({ error: 'Meta ID is required' });
        }

        const validation = await validateMetaIndividualSum(metaId, excludeMetaIndividualId, 0);
        
        if (validation.error) {
            return res.status(400).json({ error: validation.error });
        }

        // Also get total distributed (without excluding any meta individual)
        const totalValidation = await validateMetaIndividualSum(metaId, null, 0);
        
        return res.status(200).json({
            storeRevenue: validation.storeRevenue,
            currentSum: validation.currentSum, // Excluding current meta (for validation)
            totalDistributed: totalValidation.currentSum, // Total distributed (for display)
            availableRevenue: validation.storeRevenue - totalValidation.currentSum, // Available = Revenue - Total Distributed
            lojaName: validation.lojaName,
            metaName: validation.metaName,
            period: validation.period
        });
    } catch (error) {
        console.error('Error getting available revenue:', error);
        next(error);
    }
};


