import prisma from '../db/db.js';
import { centsToMoneyBRL, stringToCentsBRL } from "../services/moneyToCents.service.js";
import { validateMetaIndividualSum } from "../services/metaUpdate.service.js";

BigInt.prototype.toJSON = function () {
    const int = Number.parseInt(this.toString());
    return int ?? this.toString();
};

/**
 * Get all sales for a meta individual
 */
export const getMetaIndividualVendas = async (req, res, next) => {
    try {
        const { metaIndividualId } = req.params;
        
        const vendas = await prisma.meta_individual_venda.findMany({
            where: {
                meta_individual_id: metaIndividualId
            },
            orderBy: {
                data_venda: 'desc'
            }
        });

        // Convert from cents to BRL for display
        const vendasFormatted = vendas.map(venda => ({
            ...venda,
            valor: centsToMoneyBRL(venda.valor)
        }));

        return res.status(200).json(vendasFormatted);
    } catch (error) {
        console.error('Error getting meta individual vendas:', error);
        next(error);
    }
};

/**
 * Get all sales from all meta individuais
 */
export const getAllVendasIndividuais = async (req, res, next) => {
    try {
        const vendas = await prisma.meta_individual_venda.findMany({
            include: {
                // Include loja directly from the sale
                loja: {
                    select: {
                        id: true,
                        nome: true
                    }
                },
                // Include colaborador directly for orphan sales
                colaborador: {
                    select: {
                        id: true,
                        username: true,
                        email: true
                    }
                },
                meta_individual: {
                    include: {
                        colaborador: {
                            select: {
                                id: true,
                                username: true,
                                email: true
                            }
                        },
                        meta: {
                            include: {
                                loja_campanha: {
                                    include: {
                                        loja: {
                                            select: {
                                                id: true,
                                                nome: true
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            },
            orderBy: {
                data_venda: 'desc'
            }
        });

        // Convert from cents to BRL for display
        const vendasFormatted = vendas.map(venda => ({
            ...venda,
            valor: centsToMoneyBRL(venda.valor),
            meta_individual: venda.meta_individual ? {
                ...venda.meta_individual,
                valor_meta: centsToMoneyBRL(venda.meta_individual.valor_meta),
                valor_realizado: centsToMoneyBRL(venda.meta_individual.valor_realizado)
            } : null
        }));

        return res.status(200).json(vendasFormatted);
    } catch (error) {
        console.error('Error getting all vendas individuais:', error);
        next(error);
    }
};

/**
 * Create a new sale to meta individual
 */
export const createMetaIndividualVenda = async (req, res, next) => {
    try {
        console.log('🔥 FUNÇÃO createMetaIndividualVenda EXECUTANDO!!! 🔥');
        console.log('🎯 Body recebido:', req.body);
        const { meta_individual_id, colaborador_id, loja_id, data_venda, valor, descricao } = req.body;
        let dataRegistro = new Date(`${data_venda}T00:00:00-03:00`);
        // Convert valor to cents
        const valorCents = typeof valor === 'string' ? stringToCentsBRL(valor) : valor;

        // Validação para vendas órfãs (sem meta_individual_id)
        if (!meta_individual_id) {
            // Criar venda órfã diretamente
            const novaVenda = await prisma.meta_individual_venda.create({
                data: {
                    colaborador_id,
                    meta_individual_id: null,
                    loja_id,
                    data_venda: dataRegistro,
                    valor: valorCents,
                    descricao
                }
            });

            return res.status(201).json({
                message: 'Venda órfã criada com sucesso',
                venda: {
                    ...novaVenda,
                    valor: centsToMoneyBRL(novaVenda.valor)
                }
            });
        }

        // Get the meta individual to validate (para vendas com meta)
        const metaIndividual = await prisma.meta_individual.findUnique({
            where: { id: meta_individual_id },
            include: { vendas: true }
        });

        if (!metaIndividual) {
            return res.status(404).json({ error: 'Meta individual not found' });
        }

        // Calculate new total if this sale is added
        const currentVendasSum = metaIndividual.vendas.reduce((sum, venda) => sum + Number(venda.valor), 0);
        const newTotal = currentVendasSum + valorCents;

        // Validate against store revenue
        const validation = await validateMetaIndividualSum(metaIndividual.meta_id, null, newTotal);
        if (!validation.isValid) {
            return res.status(400).json({
                error: 'Adicionar esta venda excederia a receita total da loja no período.',
                details: validation
            });
        }

        // Start transaction
        const result = await prisma.$transaction(async (prisma) => {
            // Add the new sale
            const newVenda = await prisma.meta_individual_venda.create({
                data: {
                    colaborador_id,
                    meta_individual_id: meta_individual_id,
                    loja_id,
                    data_venda: new Date(data_venda),
                    valor: valorCents,
                    descricao: descricao
                }
            });

            // Update meta individual valor_realizado with new total
            await prisma.meta_individual.update({
                where: { id: meta_individual_id },
                data: { valor_realizado: newTotal }
            });

            return newVenda;
        });

        // Format for response
        result.valor = centsToMoneyBRL(result.valor);

        return res.status(201).json(result);
    } catch (error) {
        console.error('Error in createMetaIndividualVenda:', error);
        next(error);
    }
};

// Alias para compatibilidade
export const addMetaIndividualVenda = createMetaIndividualVenda;

/**
 * Update a sale
 */
export const updateMetaIndividualVenda = async (req, res, next) => {
    try {
        const { vendaId } = req.params;
        const { data_venda, valor, descricao, loja_id } = req.body;

        // Get the current sale and meta individual
        const currentVenda = await prisma.meta_individual_venda.findUnique({
            where: { id: vendaId },
            include: {
                meta_individual: {
                    include: { vendas: true }
                }
            }
        });

        if (!currentVenda) {
            return res.status(404).json({ error: 'Venda not found' });
        }

        const valorCents = typeof valor === 'string' ? stringToCentsBRL(valor) : valor;

        // Calculate new total (excluding current sale, adding new value) - only for non-orphan sales
        let newTotal = 0;
        if (currentVenda.meta_individual) {
            const otherVendasSum = currentVenda.meta_individual.vendas
                .filter(v => v.id !== vendaId)
                .reduce((sum, venda) => sum + Number(venda.valor), 0);
            newTotal = otherVendasSum + valorCents;

            // Validate against store revenue (only for non-orphan sales)
            const validation = await validateMetaIndividualSum(currentVenda.meta_individual.meta_id, null, newTotal);
            if (!validation.isValid) {
                return res.status(400).json({
                    error: 'Atualizar esta venda excederia a receita total da loja no período.',
                    details: validation
                });
            }
        }

        // Start transaction
        const result = await prisma.$transaction(async (prisma) => {
            // Update the sale
            const updatedVenda = await prisma.meta_individual_venda.update({
                where: { id: vendaId },
                data: {
                    data_venda: new Date(data_venda),
                    valor: valorCents,
                    descricao: descricao,
                    ...(loja_id && { loja_id })
                }
            });

            // Update meta individual valor_realizado with new total (only if not orphan)
            if (currentVenda.meta_individual_id) {
                await prisma.meta_individual.update({
                    where: { id: currentVenda.meta_individual_id },
                    data: { valor_realizado: newTotal }
                });
            }

            return updatedVenda;
        });

        // Format for response
        result.valor = centsToMoneyBRL(result.valor);

        return res.status(200).json(result);
    } catch (error) {
        console.error('Error updating meta individual venda:', error);
        next(error);
    }
};

/**
 * Delete a sale
 */
export const deleteMetaIndividualVenda = async (req, res, next) => {
    try {
        const { vendaId } = req.params;

        // Get the sale and meta individual
        const venda = await prisma.meta_individual_venda.findUnique({
            where: { id: vendaId },
            include: {
                meta_individual: {
                    include: { vendas: true }
                }
            }
        });

        if (!venda) {
            return res.status(404).json({ error: 'Venda not found' });
        }

        // Calculate new total (excluding this sale) - only if not orphan
        let newTotal = 0;
        if (venda.meta_individual) {
            newTotal = venda.meta_individual.vendas
                .filter(v => v.id !== vendaId)
                .reduce((sum, vendaItem) => sum + Number(vendaItem.valor), 0);
        }

        // Start transaction
        await prisma.$transaction(async (prisma) => {
            // Delete the sale
            await prisma.meta_individual_venda.delete({
                where: { id: vendaId }
            });

            // Update meta individual valor_realizado (only if not orphan)
            if (venda.meta_individual_id) {
                await prisma.meta_individual.update({
                    where: { id: venda.meta_individual_id },
                    data: { valor_realizado: newTotal }
                });
            }
        });

        return res.status(200).json({ message: 'Venda removida com sucesso' });
    } catch (error) {
        console.error('Error deleting meta individual venda:', error);
        next(error);
    }
};
