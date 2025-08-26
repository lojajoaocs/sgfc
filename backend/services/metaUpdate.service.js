import prisma from '../db/db.js';

/**
 * Update meta valor_realizado when caixa records are created/edited
 * Finds metas that match the date and loja of the caixa record
 */

/**
 * Find active metas for a specific loja and date
 * @param {string} lojaId - ID of the loja
 * @param {Date} dataRegistro - Date of the caixa record
 * @returns {Array} Array of metas that should be updated
 */
const findMetasForUpdate = async (lojaId, dataRegistro) => {
    try {
        const metas = await prisma.meta.findMany({
            where: {
                loja_campanha: {
                    loja_id: lojaId
                },
                data_inicial: {
                    lte: dataRegistro
                },
                data_final: {
                    gte: dataRegistro
                }
            },
            select: {
                id: true,
                nome: true,
                valor_realizado: true,
                data_inicial: true,
                data_final: true,
                loja_campanha: {
                    select: {
                        loja_id: true,
                        loja: {
                            select: {
                                nome: true
                            }
                        }
                    }
                }
            }
        });

        return metas;
    } catch (error) {
        console.error('Error finding metas for update:', error);
        return [];
    }
};

/**
 * Calculate total revenue (caixa + despesa) for a meta period
 * @param {string} lojaId - ID of the loja
 * @param {Date} dataInicial - Start date of the period
 * @param {Date} dataFinal - End date of the period
 * @returns {number} Total revenue in reais (not cents)
 */
const calculateTotalRevenueForPeriod = async (lojaId, dataInicial, dataFinal) => {
    try {
        const [caixaRecords, despesaRecords] = await Promise.all([
            // Regular caixa records
            prisma.registro_caixa.findMany({
                where: {
                    loja_id: lojaId,
                    data: {
                        gte: dataInicial,
                        lte: dataFinal
                    }
                },
                select: { valor: true }
            }),
            // Regular despesa records
            prisma.registro_despesa.findMany({
                where: {
                    loja_id: lojaId,
                    data: {
                        gte: dataInicial,
                        lte: dataFinal
                    }
                },
                select: { valor: true }
            })
        ]);

        // Also get ponto extra and venda corporativa records for the loja
        const [caixaPE, caixaVC, despesaPE, despesaVC] = await Promise.all([
            prisma.registro_caixa_ponto_extra.findMany({
                where: {
                    loja_id: lojaId,
                    data: {
                        gte: dataInicial,
                        lte: dataFinal
                    }
                },
                select: { valor: true }
            }),
            prisma.registro_caixa_venda_corporativa.findMany({
                where: {
                    loja_id: lojaId,
                    data: {
                        gte: dataInicial,
                        lte: dataFinal
                    }
                },
                select: { valor: true }
            }),
            prisma.registro_despesa_ponto_extra.findMany({
                where: {
                    loja_id: lojaId,
                    data: {
                        gte: dataInicial,
                        lte: dataFinal
                    }
                },
                select: { valor: true }
            }),
            prisma.registro_despesa_venda_corporativa.findMany({
                where: {
                    loja_id: lojaId,
                    data: {
                        gte: dataInicial,
                        lte: dataFinal
                    }
                },
                select: { valor: true }
            })
        ]);

        // Sum all values (convert from cents to reais)
        const totalCaixa = caixaRecords.reduce((sum, record) => sum + (Number(record.valor) || 0), 0) / 100;
        const totalDespesa = despesaRecords.reduce((sum, record) => sum + (Number(record.valor) || 0), 0) / 100;
        const totalCaixaPE = caixaPE.reduce((sum, record) => sum + (Number(record.valor) || 0), 0) / 100;
        const totalCaixaVC = caixaVC.reduce((sum, record) => sum + (Number(record.valor) || 0), 0) / 100;
        const totalDespesaPE = despesaPE.reduce((sum, record) => sum + (Number(record.valor) || 0), 0) / 100;
        const totalDespesaVC = despesaVC.reduce((sum, record) => sum + (Number(record.valor) || 0), 0) / 100;

        // Total revenue = all incomes and expenses
        const totalRevenue = totalCaixa + totalDespesa + totalCaixaPE + totalCaixaVC + totalDespesaPE + totalDespesaVC;

        return totalRevenue;
    } catch (error) {
        console.error('Error calculating total revenue:', error);
        return 0;
    }
};

/**
 * Validate that individual metas valor_realizado sum doesn't exceed store total revenue for the period
 * Note: meta values can exceed revenue, but valor_realizado (actual sales) cannot
 * @param {string} metaId - ID of the parent meta
 * @param {string} excludeMetaIndividualId - ID of meta individual to exclude from calculation (for updates)
 * @param {number} newValorRealizado - New valor_realizado to be added/updated
 * @returns {Object} { isValid: boolean, storeRevenue: number, currentSum: number, newSum: number }
 */
export const validateMetaIndividualSum = async (metaId, excludeMetaIndividualId = null, newValorRealizado = 0) => {
    try {
        // Get the parent meta to find the loja and period
        const meta = await prisma.meta.findUnique({
            where: { id: metaId },
            include: {
                loja_campanha: {
                    include: {
                        loja: true
                    }
                }
            }
        });

        if (!meta) {
            return { isValid: false, error: 'Meta not found' };
        }

        const lojaId = meta.loja_campanha.loja_id;
        const dataInicial = meta.data_inicial;
        const dataFinal = meta.data_final;

        // Calculate total store revenue for the period
        const storeRevenue = await calculateTotalRevenueForPeriod(lojaId, dataInicial, dataFinal);

        // Get ALL meta individuais for this meta to calculate current sum
        const allMetasIndividuais = await prisma.meta_individual.findMany({
            where: {
                meta_id: metaId
            },
            select: { valor_realizado: true, id: true }
        });
        
        console.log('Meta ID being checked:', metaId);
        console.log('Exclude meta individual ID:', excludeMetaIndividualId);

        // Calculate current sum excluding the one being updated
        const currentSum = allMetasIndividuais.reduce((sum, meta) => {
            // Skip the meta being updated in the sum
            if (excludeMetaIndividualId && meta.id === excludeMetaIndividualId) {
                console.log('Skipping meta being updated:', meta.id, 'valor:', meta.valor_realizado);
                return sum;
            }
            const valor = Number(meta.valor_realizado) || 0;
            console.log('Including meta individual valor_realizado:', valor, 'converted:', valor / 100);
            return sum + (valor / 100); // Convert from cents to reais
        }, 0);
        
        console.log('Total metas individuais count:', allMetasIndividuais.length);
        console.log('Current sum (excluding updated):', currentSum);
        console.log('Store revenue:', storeRevenue);

        // Convert new valor from cents to reais if it's a number > 1000 (assuming it's in cents)
        const newValorReais = newValorRealizado > 1000 ? newValorRealizado / 100 : newValorRealizado;
        const newSum = currentSum + newValorReais;

        const isValid = newSum <= storeRevenue;

        return {
            isValid,
            storeRevenue,
            currentSum,
            newSum,
            lojaName: meta.loja_campanha.loja.nome,
            metaName: meta.nome,
            period: `${dataInicial.toLocaleDateString('pt-BR')} - ${dataFinal.toLocaleDateString('pt-BR')}`
        };
    } catch (error) {
        console.error('Error validating meta individual sum:', error);
        return { isValid: false, error: error.message };
    }
};

/**
 * Update metas valor_realizado for affected metas
 * @param {string} lojaId - ID of the loja
 * @param {Date} dataRegistro - Date of the caixa record
 */
export const updateMetasRealizadoForCaixa = async (lojaId, dataRegistro) => {
    try {
        console.log('Updating metas for loja:', lojaId, 'date:', dataRegistro);
        
        // Find metas that need updating
        const metasToUpdate = await findMetasForUpdate(lojaId, dataRegistro);
        
        if (metasToUpdate.length === 0) {
            console.log('No metas found for this loja and date');
            return;
        }

        // Update each meta
        for (const meta of metasToUpdate) {
            const totalRevenue = await calculateTotalRevenueForPeriod(
                lojaId, 
                meta.data_inicial, 
                meta.data_final
            );

            // Convert to cents for database storage
            const valorRealizadoCents = Math.round(totalRevenue * 100);

            await prisma.meta.update({
                where: { id: meta.id },
                data: { valor_realizado: valorRealizadoCents }
            });

            console.log(`Updated meta "${meta.nome}" with valor_realizado: R$ ${totalRevenue.toFixed(2)}`);
        }

    } catch (error) {
        console.error('Error updating metas valor_realizado:', error);
    }
};

export { findMetasForUpdate, calculateTotalRevenueForPeriod };
