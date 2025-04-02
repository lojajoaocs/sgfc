import prisma from '../db/db.js';
import { centsToMoney, stringToCentsBRL } from '../services/moneytocents.service.js';

export const getRegistroCaixa = async (req, res, next) => {
    const { id } = req.body;
    try {
        const registroCaixa = await prisma.registro_Caixa.findUnique({
            where: {
                id: id
            },
            relationLoadStrategy: "join",
            include: {
                loja: true,
                categoriaPagamento: true,
                tipoPagamento: true,
                usuario: true,
            }
        });
        if (!registroCaixa) {
            return res.status(404).json({ error: "Registro Caixa not found" });
        }
        registroCaixa.valor = centsToMoney(registroCaixa.valor); 
        return res.status(200).json(registroCaixa);
    } catch (error) {
        next(error);

    }
};

export const createRegistroCaixa = async (req, res, next) => {
    try {
        const { loja_id, categoria_pagamento_id, tipo_pagamento_id, data, descricao, userId:usuario_id } = req.body;
        let { valor } = req.body;
        let dataRegistro = new Date(`${data}T00:00:00-03:00`);

        if (typeof valor !== "string") {
            valor = valor.toString();
        }

        if (typeof valor === "string") {
            valor = stringToCentsBRL(valor);
        }

        const newRegister = await prisma.registro_Caixa.create({
            data: {
                data: dataRegistro,
                descricao: descricao,
                valor: valor,
                usuario: { connect: { id: usuario_id } },
                loja: { connect: { id: loja_id } },
                categoriaPagamento: { connect: { id: categoria_pagamento_id } },
                tipoPagamento: { connect: { id: tipo_pagamento_id} },
            }
        });
        return res.status(201).json(newRegister);
    } catch (error) {
        next(error);

    }
}

export const createManyRegistroCaixa = async (req, res, next) => {
    try {
        const { registros } = req.body;

        // Validate input
        if (!registros || !Array.isArray(registros) || registros.length === 0) {
            return res.status(400).json({ error: "Invalid input: registros must be a non-empty array" });
        }

        // Process each registro and prepare for batch creation
        const registrosToCreate = registros.map(registro => {
            const { loja_id, categoria_pagamento_id, tipo_pagamento_id, data, descricao, userId: usuario_id } = registro;
            let { valor } = registro;

            // Format data
            let dataRegistro = new Date(`${data}T00:00:00-03:00`);

            // Format valor
            if (typeof valor !== "string") {
                valor = valor.toString();
            }

            if (typeof valor === "string") {
                valor = stringToCentsBRL(valor);
            }

            // Return the data object for Prisma
            return {
                data: dataRegistro,
                descricao: descricao,
                valor: valor,
                usuario: { connect: { id: usuario_id } },
                loja: { connect: { id: loja_id } },
                categoriaPagamento: { connect: { id: categoria_pagamento_id } },
                tipoPagamento: { connect: { id: tipo_pagamento_id } },
            };
        });

        // Use Prisma's transaction to insert multiple records
        const createdRegistros = await prisma.$transaction(
            registrosToCreate.map(registroData =>
                prisma.registro_Caixa.create({ data: registroData })
            )
        );

        return res.status(201).json(createdRegistros);
    } catch (error) {
        console.error("Error creating many registro caixa:", error);
        next(error);
    }
};

export const deleteRegistroCaixa = async (req, res, next) => {
    try {
        const { id } = req.body;

        const registroCaixa = await prisma.registro_Caixa.delete({
            where: {
                id: id
            }
        });
        if (!registroCaixa) {
            return res.status(404).json({ error: "Registro Caixa not found" });
        }
        return res.status(200).json({ message: "Registro deletado" });

    } catch (error) {
        next(error);

    }
};

export const deleteManyRegistroCaixa = async (req, res, next) => {
    try {
        const { ids } = req.body;

        // Validate input
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ error: "Invalid input: ids must be a non-empty array" });
        }

        // Use Prisma's deleteMany to delete multiple records
        const result = await prisma.registro_Caixa.deleteMany({
            where: {
                id: { in: ids }
            }
        });

        return res.status(200).json({
            message: `${result.count} registros de caixa foram excluídos com sucesso`,
            count: result.count
        });
    } catch (error) {
        console.error("Error deleting many registro caixa:", error);
        next(error);
    }
};

export const updateRegistroCaixa = async (req, res, next) => {
    const { loja, categoriaPagamento, tipoPagamento, data, descricao, usuario } = req.body;
    let { valor } = req.body;
    const { id } = req.body;
    let dataRegistro = new Date(`${data}T00:00:00-03:00`);
    let lojaUpdate = {}
    let categoriaPagamentoUpdate = {}
    let tipoPagamentoUpdate = {}
    let usuarioUpdate = {}

    if (loja) {
        lojaUpdate = { connect: { id: loja } }
    }
    if (categoriaPagamento) {
        categoriaPagamentoUpdate = { connect: { id: categoriaPagamento } }
    }
    if (tipoPagamento) {
        tipoPagamentoUpdate = { connect: { id: tipoPagamento } }
    }
    if (usuario) {
        usuarioUpdate = { connect: { id: usuario } }
    }

    try {
        let registroCaixa = await prisma.registro_Caixa.findUnique({
            where: {
                id: id
            }
        });

        if (!registroCaixa) {
            return res.status(404).json({ error: "Registro Caixa not found" });
        }
        if (typeof valor !== "string") {
            valor = valor.toString();
        }

        if (typeof valor === "string") {
            valor = stringToCentsBRL(valor);
        }

        registroCaixa = await prisma.registro_Caixa.update({
            where: {
                id: id
            },
            data: {
                data: dataRegistro || registroCaixa.data,
                descricao: descricao || registroCaixa.descricao,
                valor: valor || registroCaixa.valor,
                usuario: usuarioUpdate,
                loja: lojaUpdate,
                categoriaPagamento: categoriaPagamentoUpdate,
                tipoPagamento: tipoPagamentoUpdate,
            }
        });
        if (!registroCaixa) {
            return res.status(404).json({ error: "Registro Caixa not found" });
        }
        registroCaixa.valor = centsToMoney(registroCaixa.valor);

        return res.status(200).json(registroCaixa);

    } catch (error) {
        next(error);

    }
};

export const updateManyRegistroCaixa = async (req, res, next) => {
    try {
        const { registros } = req.body;

        // Validate input
        if (!registros || !Array.isArray(registros) || registros.length === 0) {
            return res.status(400).json({ error: "Invalid input: registros must be a non-empty array" });
        }

        // Process each registro update in a transaction
        const updatedRegistros = await prisma.$transaction(
            registros.map(registro => {
                const { id, loja_id, categoria_pagamento_id, tipo_pagamento_id, data, descricao, userId: usuario_id } = registro;
                let { valor } = registro;

                // Validate ID
                if (!id) {
                    throw new Error("Each registro must have an id for updating");
                }

                // Format data
                let dataRegistro = data ? new Date(data) : undefined;

                // Format valor
                if (valor !== undefined) {
                    if (typeof valor !== "string") {
                        valor = valor.toString();
                    }

                    if (typeof valor === "string") {
                        valor = stringToCentsBRL(valor);
                    }
                }

                // Prepare connect objects for relations
                const updateData = {
                    ...(dataRegistro && { data: dataRegistro }),
                    ...(descricao !== undefined && { descricao }),
                    ...(valor !== undefined && { valor }),
                };

                // Add relation connects only if they exist
                if (loja_id) updateData.loja = { connect: { id: loja_id } };
                if (categoria_pagamento_id) updateData.categoriaPagamento = { connect: { id: categoria_pagamento_id } };
                if (tipo_pagamento_id) updateData.tipoPagamento = { connect: { id: tipo_pagamento_id } };
                if (usuario_id) updateData.usuario = { connect: { id: usuario_id } };

                // Return the Prisma update operation
                return prisma.registro_Caixa.update({
                    where: { id },
                    data: updateData
                });
            })
        );
         updatedRegistros.forEach(registro => {
                    registro.valor = centsToMoney(registro.valor);            
                });

        return res.status(200).json(updatedRegistros);
    } catch (error) {
        console.error("Error updating many registro caixa:", error);
        next(error);
    }
};

export const getAllRegistroCaixa = async (req, res, next) => {
    try {
        const registroCaixa = await prisma.registro_Caixa.findMany({
            relationLoadStrategy: "join",
            include: {
                loja: true,
                categoriaPagamento: true,
                tipoPagamento: true,
                usuario: true,
            }
        });
        if (registroCaixa.length === 0) {
            return res.status(200).json([]);
        }
        registroCaixa.forEach(registro => {
                        registro.valor = centsToMoney(registro.valor);            
                    });
        return res.status(200).json(registroCaixa);

    } catch (error) {
        next(error);
    }
};
