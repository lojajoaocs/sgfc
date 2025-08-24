import prisma from '../db/db.js';
import { centsToMoney, centsToMoneyBRL, stringToCentsBRL } from "../services/moneyToCents.service.js";
import { getAllUsersInternal } from './user.controller.js';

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

            // 2. Create the Meta record
            const newMeta = await prisma.meta.create({
                data: {
                    nome: nome,
                    descricao: descricao,
                    valor: valor,
                    valor_realizado: valor_realizado || 0,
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

            // 2. Update the Meta record
            const updatedMeta = await prisma.meta.update({
                where: {
                    id: id
                },
                data: {
                    nome: nome || meta.nome,
                    descricao: descricao || meta.descricao,
                    valor: valor || meta.valor,
                    valor_realizado: valor_realizado !== undefined ? valor_realizado : meta.valor_realizado,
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



