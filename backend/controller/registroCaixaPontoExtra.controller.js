import prisma from '../db/db.js';
import { centsToMoney, stringToCentsBRL } from '../services/moneytocents.service.js';

export const getRegistroCaixaPontoExtra = async (req, res, next) => {
    const { id } = req.body;
    try {
        const registroCaixaPontoExtra = await prisma.registro_Caixa_Ponto_Extra.findUnique({
            where: {
                id: id
            },
            relationLoadStrategy: "join",
            include: {
                pontoExtra: {
                    include: {
                        loja: true
                    }
                },
                categoriaPagamento: true,
                tipoPagamento: true,
                usuario: true,
            }
        });
        if (!registroCaixaPontoExtra) {
            return res.status(404).json({ error: "Registro Caixa Ponto Extra not found" });
        }
        registroCaixaPontoExtra.valor = centsToMoney(registroCaixaPontoExtra.valor);
        return res.status(200).json(registroCaixaPontoExtra);
    } catch (error) {
        next(error);
    }
};

export const createRegistroCaixaPontoExtra = async (req, res, next) => {
    try {
        const {
            ponto_extra_id,
            categoria_pagamento_id,
            tipo_pagamento_id,
            data,
            descricao,
            userId: user_id,
            sistema
        } = req.body;

        // Validate required fields
        if (!ponto_extra_id || !categoria_pagamento_id || !tipo_pagamento_id || !user_id) {
            return res.status(400).json({
                error: "Missing required fields: ponto_extra_id, categoria_pagamento_id, tipo_pagamento_id, and userId are required"
            });
        }

        let { valor } = req.body;

        if (!valor) {
            return res.status(400).json({ error: "Missing required field: valor" });
        }

        let dataRegistro = new Date(`${data}T00:00:00-03:00`);

        if (typeof valor !== "string") {
            valor = valor.toString();
        }

        if (typeof valor === "string") {
            valor = stringToCentsBRL(valor);
        }

        // Get loja_id from pontoExtra
        const pontoExtra = await prisma.ponto_Extra.findUnique({
            where: { id: ponto_extra_id },
            select: { loja_id: true }
        });

        if (!pontoExtra) {
            return res.status(404).json({ error: "Ponto Extra not found" });
        }

        const newRegister = await prisma.registro_Caixa_Ponto_Extra.create({
            data: {
                data: dataRegistro,
                descricao: descricao,
                valor: valor,
                sistema: sistema || false,
                loja_id: pontoExtra.loja_id,
                user_id: user_id,
                ponto_extra_id: ponto_extra_id,
                categoria_pagamento_id: categoria_pagamento_id,
                tipo_pagamento_id: tipo_pagamento_id
            }
        });
        return res.status(201).json(newRegister);
    } catch (error) {
        next(error);
    }
}

export const createManyRegistroCaixaPontoExtra = async (req, res, next) => {
    try {
        const { registros } = req.body;

        // Validate input
        if (!registros || !Array.isArray(registros) || registros.length === 0) {
            return res.status(400).json({ error: "Invalid input: registros must be a non-empty array" });
        }

        // Process each registro and prepare for batch creation
        const registrosData = [];

        for (const registro of registros) {
            const {
                ponto_extra_id,
                categoria_pagamento_id,
                tipo_pagamento_id,
                data,
                descricao,
                userId: user_id,
                sistema = false
            } = registro;

            // Validate required fields
            if (!ponto_extra_id || !categoria_pagamento_id || !tipo_pagamento_id || !user_id) {
                return res.status(400).json({
                    error: "Missing required fields in one of the records"
                });
            }

            let { valor } = registro;

            if (!valor) {
                return res.status(400).json({ error: "Missing valor in one of the records" });
            }

            // Format data
            let dataRegistro = new Date(`${data}T00:00:00-03:00`);

            // Format valor
            if (typeof valor !== "string") {
                valor = valor.toString();
            }

            if (typeof valor === "string") {
                valor = stringToCentsBRL(valor);
            }

            // Get loja_id from pontoExtra
            const pontoExtra = await prisma.ponto_Extra.findUnique({
                where: { id: ponto_extra_id },
                select: { loja_id: true }
            });

            if (!pontoExtra) {
                return res.status(404).json({ error: `Ponto Extra with id ${ponto_extra_id} not found` });
            }

            // Add to registros data
            registrosData.push({
                data: dataRegistro,
                descricao: descricao,
                valor: valor,
                sistema: sistema,
                loja_id: pontoExtra.loja_id,
                user_id: user_id,
                ponto_extra_id: ponto_extra_id,
                categoria_pagamento_id: categoria_pagamento_id,
                tipo_pagamento_id: tipo_pagamento_id
            });
        }

        // Use Prisma's transaction to insert multiple records
        const createdRegistros = await prisma.$transaction(
            registrosData.map(registroData =>
                prisma.registro_Caixa_Ponto_Extra.create({ data: registroData })
            )
        );

        return res.status(201).json(createdRegistros);
    } catch (error) {
        console.error("Error creating many registro caixa ponto extra:", error);
        next(error);
    }
};

export const deleteRegistroCaixaPontoExtra = async (req, res, next) => {
    try {
        const { id } = req.body;

        if (!id) {
            return res.status(400).json({ error: "ID is required" });
        }

        const registroCaixaPontoExtra = await prisma.registro_Caixa_Ponto_Extra.delete({
            where: {
                id: id
            }
        });
        if (!registroCaixaPontoExtra) {
            return res.status(404).json({ error: "Registro Caixa Ponto Extra not found" });
        }
        return res.status(200).json({ message: "Registro deletado" });

    } catch (error) {
        next(error);
    }
};

export const deleteManyRegistroCaixaPontoExtra = async (req, res, next) => {
    try {
        const { ids } = req.body;

        // Validate input
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ error: "Invalid input: ids must be a non-empty array" });
        }

        // Use Prisma's deleteMany to delete multiple records
        const result = await prisma.registro_Caixa_Ponto_Extra.deleteMany({
            where: {
                id: { in: ids }
            }
        });

        return res.status(200).json({
            message: `${result.count} registros de caixa de ponto extra foram excluídos com sucesso`,
            count: result.count
        });
    } catch (error) {
        console.error("Error deleting many registro caixa ponto extra:", error);
        next(error);
    }
};

export const updateRegistroCaixaPontoExtra = async (req, res, next) => {
    try {
        const {
            id,
            ponto_extra_id,
            categoria_pagamento_id,
            tipo_pagamento_id,
            data,
            descricao,
            userId: user_id,
            sistema
        } = req.body;

        let { valor } = req.body;

        if (!id) {
            return res.status(400).json({ error: "ID is required" });
        }

        // Find the existing record
        let registroCaixaPontoExtra = await prisma.registro_Caixa_Ponto_Extra.findUnique({
            where: { id }
        });

        if (!registroCaixaPontoExtra) {
            return res.status(404).json({ error: "Registro Caixa Ponto Extra not found" });
        }

        // Format data if provided
        let dataRegistro = data ? new Date(`${data}T00:00:00-03:00`) : undefined;

        // Format valor if provided
        let formattedValor = registroCaixaPontoExtra.valor;
        if (valor !== undefined) {
            if (typeof valor !== "string") {
                valor = valor.toString();
            }
            formattedValor = stringToCentsBRL(valor);
        }

        // Prepare update data
        const updateData = {
            ...(dataRegistro && { data: dataRegistro }),
            ...(descricao !== undefined && { descricao }),
            ...(formattedValor !== undefined && { valor: formattedValor }),
            ...(sistema !== undefined && { sistema }),
            ...(user_id && { user_id }),
            ...(tipo_pagamento_id && { tipo_pagamento_id }),
            ...(categoria_pagamento_id && { categoria_pagamento_id })
        };

        // Update loja_id if ponto_extra_id changes
        if (ponto_extra_id && ponto_extra_id !== registroCaixaPontoExtra.ponto_extra_id) {
            const pontoExtra = await prisma.ponto_Extra.findUnique({
                where: { id: ponto_extra_id },
                select: { loja_id: true }
            });

            if (!pontoExtra) {
                return res.status(404).json({ error: "Ponto Extra not found" });
            }

            updateData.ponto_extra_id = ponto_extra_id;
            updateData.loja_id = pontoExtra.loja_id;
        }

        // Update the record
        registroCaixaPontoExtra = await prisma.registro_Caixa_Ponto_Extra.update({
            where: { id },
            data: updateData
        });

        registroCaixaPontoExtra.valor = centsToMoney(registroCaixaPontoExtra.valor);

        return res.status(200).json(registroCaixaPontoExtra);
    } catch (error) {
        next(error);
    }
};

export const updateManyRegistroCaixaPontoExtra = async (req, res, next) => {
    try {
        const { registros } = req.body;

        // Validate input
        if (!registros || !Array.isArray(registros) || registros.length === 0) {
            return res.status(400).json({ error: "Invalid input: registros must be a non-empty array" });
        }

        const updatedRegistros = [];

        // Process each registro update in a transaction
        for (const registro of registros) {
            const {
                id,
                ponto_extra_id,
                categoria_pagamento_id,
                tipo_pagamento_id,
                data,
                descricao,
                userId: user_id,
                sistema
            } = registro;

            let { valor } = registro;

            // Validate ID
            if (!id) {
                return res.status(400).json({ error: "Each registro must have an id for updating" });
            }

            // Find the existing record
            const existingRecord = await prisma.registro_Caixa_Ponto_Extra.findUnique({
                where: { id }
            });

            if (!existingRecord) {
                return res.status(404).json({ error: `Registro with id ${id} not found` });
            }

            // Format data if provided
            let dataRegistro = data ? new Date(`${data}T00:00:00-03:00`) : undefined;

            // Format valor if provided
            let formattedValor = existingRecord.valor;
            if (valor !== undefined) {
                if (typeof valor !== "string") {
                    valor = valor.toString();
                }
                formattedValor = stringToCentsBRL(valor);
            }

            // Prepare update data
            const updateData = {
                ...(dataRegistro && { data: dataRegistro }),
                ...(descricao !== undefined && { descricao }),
                ...(formattedValor !== undefined && { valor: formattedValor }),
                ...(sistema !== undefined && { sistema }),
                ...(user_id && { user_id }),
                ...(tipo_pagamento_id && { tipo_pagamento_id }),
                ...(categoria_pagamento_id && { categoria_pagamento_id })
            };

            // Update loja_id if ponto_extra_id changes
            if (ponto_extra_id && ponto_extra_id !== existingRecord.ponto_extra_id) {
                const pontoExtra = await prisma.ponto_Extra.findUnique({
                    where: { id: ponto_extra_id },
                    select: { loja_id: true }
                });

                if (!pontoExtra) {
                    return res.status(404).json({ error: `Ponto Extra with id ${ponto_extra_id} not found` });
                }

                updateData.ponto_extra_id = ponto_extra_id;
                updateData.loja_id = pontoExtra.loja_id;
            }

            // Update the record
            const updatedRecord = await prisma.registro_Caixa_Ponto_Extra.update({
                where: { id },
                data: updateData
            });

            updatedRecord.valor = centsToMoney(updatedRecord.valor);
            updatedRegistros.push(updatedRecord);
        }

        return res.status(200).json(updatedRegistros);
    } catch (error) {
        console.error("Error updating many registro caixa ponto extra:", error);
        next(error);
    }
};

export const getAllRegistroCaixaPontoExtra = async (req, res, next) => {
    try {
        // Get filter parameters from request body
        const {
            sistema,
            ponto_extra_id,
            data_inicio,
            data_fim,
            tipo_pagamento_id,
            categoria_pagamento_id
        } = req.body || {};

        // Build where clause
        const whereClause = {};

        // Filter by sistema if specified
        if (sistema !== undefined) {
            whereClause.sistema = sistema === true;
        } else {
            whereClause.sistema = sistema === false;
        }

        // Filter by ponto_extra if specified
        if (ponto_extra_id) {
            whereClause.ponto_extra_id = ponto_extra_id;
        }

        // Filter by tipo_pagamento if specified
        if (tipo_pagamento_id) {
            whereClause.tipo_pagamento_id = tipo_pagamento_id;
        }

        // Filter by categoria_pagamento if specified
        if (categoria_pagamento_id) {
            whereClause.categoria_pagamento_id = categoria_pagamento_id;
        }

        // Filter by date range if specified
        if (data_inicio || data_fim) {
            whereClause.data = {};

            if (data_inicio) {
                whereClause.data.gte = new Date(`${data_inicio}T00:00:00-03:00`);
            }

            if (data_fim) {
                whereClause.data.lte = new Date(`${data_fim}T23:59:59-03:00`);
            }
        }

        const registroCaixaPontoExtra = await prisma.registro_Caixa_Ponto_Extra.findMany({
            where: whereClause,
            relationLoadStrategy: "join",
            include: {
                pontoExtra: {
                    include: {
                        loja: true
                    }
                },
                categoriaPagamento: true,
                tipoPagamento: true,
                usuario: true,
            },
            orderBy: {
                data: 'desc' // Most recent first
            }
        });

        if (registroCaixaPontoExtra.length === 0) {
            return res.status(200).json([]);
        }

        registroCaixaPontoExtra.forEach(registro => {
            registro.valor = centsToMoney(registro.valor);
        });

        return res.status(200).json(registroCaixaPontoExtra);
    } catch (error) {
        next(error);
    }
};

export const getSystemRegistroCaixaPontoExtra = async (req, res, next) => {
    try {
        // Get filter parameters from request body
        const {
            ponto_extra_id,
            data_inicio,
            data_fim,
            tipo_pagamento_id,
            categoria_pagamento_id
        } = req.body || {};

        // Build where clause - always filter for sistema=true
        const whereClause = {
            sistema: true
        };

        // Filter by ponto_extra if specified
        if (ponto_extra_id) {
            whereClause.ponto_extra_id = ponto_extra_id;
        }

        // Filter by tipo_pagamento if specified
        if (tipo_pagamento_id) {
            whereClause.tipo_pagamento_id = tipo_pagamento_id;
        }

        // Filter by categoria_pagamento if specified
        if (categoria_pagamento_id) {
            whereClause.categoria_pagamento_id = categoria_pagamento_id;
        }

        // Filter by date range if specified
        if (data_inicio || data_fim) {
            whereClause.data = {};

            if (data_inicio) {
                whereClause.data.gte = new Date(`${data_inicio}T00:00:00-03:00`);
            }

            if (data_fim) {
                whereClause.data.lte = new Date(`${data_fim}T23:59:59-03:00`);
            }
        }

        // Check if user has permission to view system records
        /*  if (!req.user.permissions.includes('VIEW_SISTEMA_CAIXA') &&
             !req.user.permissions.includes('EDIT_SISTEMA_CAIXA') &&
             !req.user.permissions.includes('ADMIN')) {
             return res.status(403).json({ error: "You don't have permission to view system records" });
         } */

        const registroCaixaPontoExtra = await prisma.registro_Caixa_Ponto_Extra.findMany({
            where: whereClause,
            relationLoadStrategy: "join",
            include: {
                pontoExtra: {
                    include: {
                        loja: true
                    }
                },
                categoriaPagamento: true,
                tipoPagamento: true,
                usuario: true,
            },
            orderBy: {
                data: 'desc' // Most recent first
            }
        });

        if (registroCaixaPontoExtra.length === 0) {
            return res.status(200).json([]);
        }

        registroCaixaPontoExtra.forEach(registro => {
            registro.valor = centsToMoney(registro.valor);
        });

        return res.status(200).json(registroCaixaPontoExtra);
    } catch (error) {
        next(error);
    }
};


