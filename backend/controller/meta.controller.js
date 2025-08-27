import prisma from '../db/db.js';
import { centsToMoney, centsToMoneyBRL, stringToCentsBRL } from "../services/moneyToCents.service.js";
import { getAllUsersInternal } from './user.controller.js';

/**
 * Calculate store total revenue (receita + despesas) for a given period
 */
const calculateStoreRevenue = async (loja_id, data_inicial, data_final) => {
    try {
        const startDate = new Date(data_inicial);
        const endDate = new Date(data_final);
        
        // 1. Get total receitas from main store (registros_caixa)
        const totalReceitas = await prisma.registro_caixa.aggregate({
            where: {
                loja_id,
                data: {
                    gte: startDate,
                    lte: endDate
                }
            },
            _sum: {
                valor: true
            }
        });

        // 2. Get total despesas from main store (registros_despesa)
        const totalDespesas = await prisma.registro_despesa.aggregate({
            where: {
                loja_id,
                data: {
                    gte: startDate,
                    lte: endDate
                }
            },
            _sum: {
                valor: true
            }
        });

        // 3. Get receitas from pontos extras of this loja
        const totalReceitasPontosExtras = await prisma.registro_caixa_ponto_extra.aggregate({
            where: {
                loja_id,
                data: {
                    gte: startDate,
                    lte: endDate
                }
            },
            _sum: {
                valor: true
            }
        });

        // 4. Get despesas from pontos extras of this loja
        const totalDespesasPontosExtras = await prisma.registro_despesa_ponto_extra.aggregate({
            where: {
                loja_id,
                data: {
                    gte: startDate,
                    lte: endDate
                }
            },
            _sum: {
                valor: true
            }
        });

        // 5. Get receitas from vendas corporativas of this loja
        const totalReceitasVCG = await prisma.registro_caixa_venda_corporativa.aggregate({
            where: {
                loja_id,
                data: {
                    gte: startDate,
                    lte: endDate
                }
            },
            _sum: {
                valor: true
            }
        });

        // 6. Get despesas from vendas corporativas of this loja
        const totalDespesasVCG = await prisma.registro_despesa_venda_corporativa.aggregate({
            where: {
                loja_id,
                data: {
                    gte: startDate,
                    lte: endDate
                }
            },
            _sum: {
                valor: true
            }
        });

        // Calculate total revenue from all sources
        const receita = totalReceitas._sum.valor || 0;
        const despesas = totalDespesas._sum.valor || 0;
        const receitaPontosExtras = totalReceitasPontosExtras._sum.valor || 0;
        const despesasPontosExtras = totalDespesasPontosExtras._sum.valor || 0;
        const receitaVCG = totalReceitasVCG._sum.valor || 0;
        const despesasVCG = totalDespesasVCG._sum.valor || 0;
        
        const receitaTotal = receita + despesas + receitaPontosExtras + despesasPontosExtras + receitaVCG + despesasVCG;

        console.log('Calculated store revenue for period:', {
            loja_id,
            period: `${startDate.toISOString()} - ${endDate.toISOString()}`,
            breakdown: {
                loja_receita: receita,
                loja_despesas: despesas,
                pontos_extras_receita: receitaPontosExtras,
                pontos_extras_despesas: despesasPontosExtras,
                vcg_receita: receitaVCG,
                vcg_despesas: despesasVCG
            },
            receitaTotal
        });

        return receitaTotal;
    } catch (error) {
        console.error('Error calculating store revenue:', error);
        return 0;
    }
};

/**
 * Update all metas valor_realizado for a specific loja when financial records change
 * This function should be called whenever registros are created/updated/deleted
 */
export const updateMetasValorRealizadoForLoja = async (loja_id, operationDate = new Date()) => {
    try {
        console.log('Updating metas valor_realizado for loja:', loja_id);
        
        // Get all active metas for this loja that intersect with the operation date
        const metas = await prisma.meta.findMany({
            where: {
                ativo: true,
                loja_campanha: {
                    loja_id: loja_id
                },
                // Meta period intersects with operation date
                data_inicial: { lte: operationDate },
                data_final: { gte: operationDate }
            },
            include: {
                loja_campanha: {
                    include: {
                        loja: true
                    }
                }
            }
        });

        console.log(`Found ${metas.length} metas to update for loja ${loja_id}`);

        // Update each meta's valor_realizado
        for (const meta of metas) {
            const newValorRealizado = await calculateStoreRevenue(loja_id, meta.data_inicial, meta.data_final);
            
            await prisma.meta.update({
                where: { id: meta.id },
                data: { valor_realizado: newValorRealizado }
            });

            console.log(`Updated meta "${meta.nome}" valor_realizado: ${newValorRealizado / 100}`);
        }

        return metas.length; // Return count of updated metas
    } catch (error) {
        console.error('Error updating metas valor_realizado for loja:', error);
        throw error;
    }
};

/**
 * Verify meta valor_realizado against calculated store revenue
 * Endpoint: POST /api/meta/verify-valor-realizado/:metaId
 */
export const verifyMetaValorRealizado = async (req, res, next) => {
    try {
        const { metaId } = req.params;
        
        // Get the meta with loja info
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
            return res.status(404).json({ error: 'Meta not found' });
        }

        // Calculate actual store revenue for the meta period
        // Add 1 day buffer to handle timezone issues
        const startDate = new Date(meta.data_inicial);
        startDate.setDate(startDate.getDate() - 1); // Day before start
        
        const endDate = new Date(meta.data_final);
        endDate.setDate(endDate.getDate() + 1); // Day after end

        const calculatedValue = await calculateStoreRevenue(
            meta.loja_campanha.loja_id, 
            startDate, 
            endDate
        );

        const currentValue = Number(meta.valor_realizado) || 0;
        const hasDiscrepancy = Math.abs(calculatedValue - currentValue) > 100; // Tolerance of R$ 1.00

        return res.status(200).json({
            metaId: meta.id,
            metaName: meta.nome,
            lojaName: meta.loja_campanha.loja.nome,
            period: {
                start: meta.data_inicial,
                end: meta.data_final
            },
            currentValue,
            calculatedValue,
            hasDiscrepancy,
            difference: calculatedValue - currentValue
        });

    } catch (error) {
        console.error('Error verifying meta valor_realizado:', error);
        next(error);
    }
};

/**
 * Auto-adjust meta valor_realizado to calculated value
 * Endpoint: POST /api/meta/auto-adjust-valor-realizado/:metaId
 */
export const autoAdjustMetaValorRealizado = async (req, res, next) => {
    try {
        const { metaId } = req.params;
        const { valor_realizado } = req.body;
        
        const updatedMeta = await prisma.meta.update({
            where: { id: metaId },
            data: { valor_realizado: Number(valor_realizado) }
        });

        return res.status(200).json({
            success: true,
            message: 'Meta valor_realizado ajustado com sucesso',
            updatedValue: updatedMeta.valor_realizado
        });

    } catch (error) {
        console.error('Error auto-adjusting meta valor_realizado:', error);
        next(error);
    }
};

BigInt.prototype.toJSON = function () {
    const int = Number.parseInt(this.toString());
    return int ?? this.toString();
};

export const getMeta = async (req, res, next) => {
    const { id } = req.body;
    try {
        const meta = await prisma.meta.findUnique({
            where: {
                id: id
            },
            relationLoadStrategy: "join",
            include: {
                metasIndividuais: true,
                loja_campanha: {
                    include: {
                        campanha: true,
                        loja: true
                    }
                }
            }
        });


        if (!meta) {
            return res.status(404).json({ error: "Meta not found" });
        }
        meta.valor = centsToMoney(meta.valor);
        return res.status(200).json(meta);

    } catch (error) {
        next(error);
    }
};

export const createMetaOld = async (req, res, next) => {

    const { nome, descricao, loja_id } = req.body;

    let { data_inicial, data_final, valor } = req.body;

    const di = new Date(`${data_inicial}T00:00:00-03:00`);
    const df = new Date(`${data_final}T00:00:00-03:00`);

    let mes_inicial = di.getMonth() + 1;
    let mes_final = df.getMonth() + 1;
    let ano_inicial = di.getFullYear();
    let ano_final = df.getFullYear();


    if (typeof valor !== "string") {
        valor = valor.toString();
    }

    if (typeof valor === "string") {
        valor = stringToCentsBRL(valor);
    } else {
        return res.status(400).json({ error: "Invalid Valor data" });
    }

    try {
        //const valorBRL=centsToMoneyBRL(valor)

        const newRegister = await prisma.meta.create({
            data: {
                nome: nome,
                descricao: descricao,
                valor: valor,
                data_inicial: di,
                data_final: df,
                mes_inicial: mes_inicial,
                mes_final: mes_final,
                ano_inicial: ano_inicial,
                ano_final: ano_final,
                loja_campanha_id: { connect: { id: loja_id } },
            }
        });
        newRegister.valor = centsToMoney(newRegister.valor);

        return res.status(201).json(newRegister);
    } catch (error) {
        next(error);
    }
}

export const createMeta = async (req, res, next) => {
    const { nome, descricao, loja_id, campanha_id, desafio_percentual, super_meta_percentual } = req.body;
    let { data_inicial, data_final, valor, valor_realizado } = req.body;

    try {
        // Validate required fields
        if (!nome || !loja_id || !campanha_id || !data_inicial || !data_final || !valor) {
            return res.status(400).json({ error: "Nome, loja_id, campanha_id, data_inicial, data_final, and valor are required" });
        }

        const di = new Date(`${data_inicial}T00:00:00-03:00`);
        const df = new Date(`${data_final}T00:00:00-03:00`);

        let mes_inicial = di.getMonth() + 1;
        let mes_final = df.getMonth() + 1;
        let ano_inicial = di.getFullYear();
        let ano_final = df.getFullYear();

        if (typeof valor !== "string") {
            valor = valor.toString();
        }

        if (typeof valor === "string") {
            valor = stringToCentsBRL(valor);
        } else {
            return res.status(400).json({ error: "Invalid Valor data" });
        }

        if (valor_realizado) {
            if (typeof valor_realizado !== "string") {
                valor_realizado = valor_realizado.toString();
            }

            if (typeof valor_realizado === "string") {
                valor_realizado = stringToCentsBRL(valor_realizado);
            } else {
                return res.status(400).json({ error: "Invalid Valor Realizado data" });
            }
        }

        // Start a transaction to handle both LojaCampanha and Meta creation
        const result = await prisma.$transaction(async (prisma) => {
            // 1. Find or create the LojaCampanha record
            let lojaCampanha = await prisma.loja_campanha.findFirst({
                where: {
                    loja_id: loja_id,
                    campanha_id: campanha_id
                }
            });
            
            if (!lojaCampanha) {
                lojaCampanha = await prisma.loja_campanha.create({
                    data: {
                        loja_id: loja_id,
                        campanha_id: campanha_id
                    }
                });
            }

            // 2. Calculate store revenue for the period
            const storeRevenue = await calculateStoreRevenue(loja_id, di, df);
            
            // 3. Create the Meta record
            const newMeta = await prisma.meta.create({
                data: {
                    nome: nome,
                    descricao: descricao,
                    valor: valor,
                    valor_realizado: storeRevenue, // Auto-calculated from store revenue
                    desafio_percentual: desafio_percentual || 30,
                    super_meta_percentual: super_meta_percentual || 50,
                    data_inicial: di,
                    data_final: df,
                    mes_inicial: mes_inicial,
                    mes_final: mes_final,
                    ano_inicial: ano_inicial,
                    ano_final: ano_final,
                    loja_campanha_id: lojaCampanha.id,
                },
                include: {
                    loja_campanha: {
                        include: {
                            loja: true,
                            campanha: true
                        }
                    },
                    metasIndividuais: true
                }
            });

            return newMeta;
        });

        result.valor = centsToMoney(result.valor);
        return res.status(201).json(result);
    } catch (error) {
        next(error);
    }
};

export const deleteMeta = async (req, res, next) => {
    try {
        const { id } = req.body;

        await prisma.meta.delete({
            where: {
                id: id
            },
        });
        return res.status(200).json({ message: "Registro deletado" });

    } catch (error) {
        next(error);
    }
};

export const updateMetaOld = async (req, res, next) => {
    const { nome, descricao, loja_id, ativo } = req.body;
    let { id } = req.body;
    let { valor, data_inicial, data_final, mes_inicial, mes_final, ano_inicial, ano_final } = req.body;
    let lojaUpdate = {}

    try {

        if (loja_id) {
            lojaUpdate.connect = { id: loja_id }
        }

        let meta = await prisma.meta.findUnique({
            where: {
                id: id
            },
        });

        if (data_inicial) {
            data_inicial = new Date(`${data_inicial}T00:00:00-03:00`);
            mes_inicial = data_inicial.getMonth() + 1;
            ano_inicial = data_inicial.getFullYear();
        }

        if (data_final) {
            data_final = new Date(`${data_final}T00:00:00-03:00`);
            mes_final = data_inicial.getMonth() + 1;
            ano_final = data_inicial.getFullYear();
        }

        if (typeof valor !== "string" && (valor == !null || valor == !undefined)) {
            valor = valor.toString();
        }

        if (valor) {
            if (typeof valor === "string" && !null) {
                valor = stringToCentsBRL(valor);
            } else {
                return res.status(400).json({ error: "Invalid Valor data" });
            }
        }

        meta = await prisma.meta.update({
            where: {
                id: id
            },
            data: {
                nome: nome || meta.nome,
                descricao: descricao || meta.descricao,
                valor: valor || meta.valor,
                data_inicial: data_inicial || meta.data_inicial,
                data_final: data_final || meta.data_final,
                mes_inicial: mes_inicial || meta.mes_inicial,
                mes_final: mes_final || meta.mes_final,
                ano_inicial: ano_inicial || meta.ano_inicial,
                ano_final: ano_final || meta.ano_final,
                ativo: ativo === undefined ? meta.ativo : ativo,
                loja_campanha_id: lojaUpdate
            }
        });

        meta.valor = centsToMoney(meta.valor);
        return res.status(200).json(meta);

    } catch (error) {
        next(error);
    }
};

export const updateMeta = async (req, res, next) => {
    const { nome, descricao, loja_id, campanha_id, ativo, desafio_percentual, super_meta_percentual } = req.body;
    let { id } = req.body;
    let { valor, valor_realizado, data_inicial, data_final, mes_inicial, mes_final, ano_inicial, ano_final } = req.body;

    try {
        // Find the meta to ensure it exists
        let meta = await prisma.meta.findUnique({
            where: {
                id: id
            },
            include: {
                loja_campanha: true
            }
        });

        if (!meta) {
            return res.status(404).json({ error: "Meta not found" });
        }

        // Process date and value fields
        if (data_inicial) {
            data_inicial = new Date(`${data_inicial}T00:00:00-03:00`);
            mes_inicial = data_inicial.getMonth() + 1;
            ano_inicial = data_inicial.getFullYear();
        }

        if (data_final) {
            data_final = new Date(`${data_final}T00:00:00-03:00`);
            mes_final = data_final.getMonth() + 1;
            ano_final = data_final.getFullYear();
        }

        if (valor !== undefined && valor !== null) {
            if (typeof valor !== "string") {
                valor = valor.toString();
            }

            if (typeof valor === "string") {
                valor = stringToCentsBRL(valor);
            } else {
                return res.status(400).json({ error: "Invalid Valor data" });
            }
        }

        // Process valor_realizado
        if (valor_realizado !== undefined && valor_realizado !== null) {
            if (typeof valor_realizado !== "string") {
                valor_realizado = valor_realizado.toString();
            }

            if (typeof valor_realizado === "string") {
                valor_realizado = stringToCentsBRL(valor_realizado);
            } else {
                return res.status(400).json({ error: "Invalid Valor Realizado data" });
            }
        }

        // Start a transaction to handle both LojaCampanha and Meta updates
        const result = await prisma.$transaction(async (prisma) => {
            // 1. Handle LojaCampanha update if loja_id or campanha_id changed
            let lojaCampanhaId = meta.loja_campanha_id;
            
            if (loja_id && campanha_id) {
                // Check if we need a new LojaCampanha record
                const needsNewLojaCampanha = 
                    !meta.lojaCampanha || 
                    meta.lojaCampanha.loja_id !== loja_id || 
                    meta.lojaCampanha.campanha_id !== campanha_id;
                    
                if (needsNewLojaCampanha) {
                    // Check if the association already exists
                    let lojaCampanha = await prisma.loja_campanha.findFirst({
                        where: {
                            loja_id: loja_id,
                            campanha_id: campanha_id
                        }
                    });
                    
                    // If not, create a new LojaCampanha record
                    if (!lojaCampanha) {
                        lojaCampanha = await prisma.loja_campanha.create({
                            data: {
                                loja_id: loja_id,
                                campanha_id: campanha_id
                            }
                        });
                    }
                    
                    lojaCampanhaId = lojaCampanha.id;
                }
            }

            // 2. Calculate store revenue if needed
            let finalValorRealizado = valor_realizado;
            
            // Auto-calculate valor_realizado if not provided explicitly
            if (valor_realizado === undefined) {
                const finalLojaId = loja_id || meta.loja_campanha?.loja_id;
                const finalDataInicial = data_inicial || meta.data_inicial;
                const finalDataFinal = data_final || meta.data_final;
                
                if (finalLojaId && finalDataInicial && finalDataFinal) {
                    const calculatedRevenue = await calculateStoreRevenue(finalLojaId, finalDataInicial, finalDataFinal);
                    finalValorRealizado = calculatedRevenue;
                    console.log('Auto-calculated valor_realizado for meta update:', calculatedRevenue);
                } else {
                    console.log('Cannot auto-calculate: missing loja_id, data_inicial, or data_final');
                }
            } else {
                console.log('Using provided valor_realizado:', valor_realizado);
            }

            // 3. Update the Meta record
            const updatedMeta = await prisma.meta.update({
                where: {
                    id: id
                },
                data: {
                    nome: nome || meta.nome,
                    descricao: descricao || meta.descricao,
                    valor: valor || meta.valor,
                    valor_realizado: finalValorRealizado !== undefined ? finalValorRealizado : meta.valor_realizado,
                    desafio_percentual: desafio_percentual !== undefined ? desafio_percentual : meta.desafio_percentual,
                    super_meta_percentual: super_meta_percentual !== undefined ? super_meta_percentual : meta.super_meta_percentual,
                    data_inicial: data_inicial || meta.data_inicial,
                    data_final: data_final || meta.data_final,
                    mes_inicial: mes_inicial || meta.mes_inicial,
                    mes_final: mes_final || meta.mes_final,
                    ano_inicial: ano_inicial || meta.ano_inicial,
                    ano_final: ano_final || meta.ano_final,
                    ativo: ativo === undefined ? meta.ativo : ativo,
                    loja_campanha_id: lojaCampanhaId
                },
                include: {
                    loja_campanha: {
                        include: {
                            loja: true,
                            campanha: true
                        }
                    },
                    metasIndividuais: true
                }
            });

            return updatedMeta;
        });

        result.valor = centsToMoney(result.valor);
        result.valor_realizado = centsToMoney(result.valor_realizado);
        return res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};


export const getAllMeta = async (req, res, next) => {
    try {
        const meta = await prisma.meta.findMany({
            orderBy: {
                nome: 'asc'
            },
            relationLoadStrategy: "join",
            include: {
                metasIndividuais: true,
                loja_campanha: {
                    include: {
                        campanha: true,
                        loja: true
                    }
                }
            }
        });

        if (meta.length === 0) {
            return res.status(200).json([]);
        }
        meta.forEach(meta => {
            meta.valor = centsToMoneyBRL(meta.valor);
            meta.valor_realizado = centsToMoneyBRL(meta.valor_realizado);

        });
        //console.log(meta);
        return res.status(200).json(meta);

    } catch (error) {
        next(error);
    }
};

export const getAllMetaActive = async (req, res, next) => {
    try {
        const meta = await prisma.meta.findMany({
            orderBy: {
                nome: 'asc'
            },
            where: {
                ativo: true
            },
            relationLoadStrategy: "join",
            include: {
                metasIndividuais: true,
                loja_campanha: {
                    include: {
                        campanha: true,
                        loja: true
                    }
                }
            }
        });

        if (meta.length === 0) {
            return res.status(200).json([]);
        }
        meta.forEach(meta => {
            meta.valor = centsToMoneyBRL(meta.valor);
            meta.valor_realizado = centsToMoneyBRL(meta.valor_realizado);

        });
        //console.log(meta);
        return res.status(200).json(meta);

    } catch (error) {
        next(error);
    }
};

export const getMetaIndividualAvailableUser = async (req, res, next) => {

    const id = req.body.meta_id;
    const user_id = req.body.user_id;

    let allUsers = await getAllUsersInternal();

    try {
        const meta = await prisma.meta.findUnique({
            where: {
                id: id
            },
            relationLoadStrategy: "join",
            include: {
                metasIndividuais: {
                    include: {
                        colaborador: true,
                    }
                }
            }
        });

        if (meta.length === 0) {
            return res.status(200).json([]);
        }

        let arrayUsersMeta = [];
        if (!meta.metasIndividuais.length === 0) {
            meta.forEach(meta => {
                arrayUsersmeta.push(meta.metasIndividuais.colaborador.id);
            });
        }

        if (!arrayUsersMeta.length === 0 && allUsers.length === 0) {
            allUsers.forEach((user, index) => {
                if ((user.id).includes(arrayUsersMeta)) {
                    allUsers.splice(index, 1);
                }

            });
            return res.status(200).json(allUsers);
        }
        return res.status(200).json(allUsers);

    } catch (error) {
        next(error);

    }
};



