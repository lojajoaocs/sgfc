import prisma from '../db/db.js';
import { centsToMoney, stringToCentsBRL } from '../services/moneytocents.service.js';

export const getRegistroCaixaVendaCorporativa = async (req, res, next) => {
    const { id } = req.body;
    try {
        const registroCaixaVendaCorporativa = await prisma.registro_Caixa_Venda_Corporativa.findUnique({
            where: {
                id: id
            },
            relationLoadStrategy: "join",
            include: {
                vendasCorporativas: {
                    include: {
                        loja: true
                    }
                },
                categoriaPagamento: true,
                tipoPagamento: true,
                usuario: true,
            }
        });
        if (!registroCaixaVendaCorporativa) {
            return res.status(404).json({ error: "Registro Caixa Venda Corporativa not found" });
        }
        registroCaixaVendaCorporativa.valor = centsToMoney(registroCaixaVendaCorporativa.valor);
        return res.status(200).json(registroCaixaVendaCorporativa);
    } catch (error) {
        next(error);
    }
};

export const createRegistroCaixaVendaCorporativa = async (req, res, next) => {
    try {
        const { 
            venda_corporativa_id,
            categoria_pagamento_id,
            tipo_pagamento_id,
            data, 
            descricao,
            userId: user_id,
            sistema 
        } = req.body;

        // Validate required fields
        if (!venda_corporativa_id || !categoria_pagamento_id || !tipo_pagamento_id || !user_id) {
            return res.status(400).json({ 
                error: "Missing required fields: venda_corporativa_id, categoria_pagamento_id, tipo_pagamento_id, and userId are required" 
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

        // Get loja_id from vendaCorporativa
        const vendaCorporativa = await prisma.venda_Corporativa.findUnique({
            where: { id: venda_corporativa_id },
            select: { loja_id: true }
        });

        if (!vendaCorporativa) {
            return res.status(404).json({ error: "Venda Corporativa not found" });
        }

        const newRegister = await prisma.registro_Caixa_Venda_Corporativa.create({
            data: {
                data: dataRegistro,
                descricao: descricao,
                valor: valor,
                sistema: sistema || false,
                loja_id: vendaCorporativa.loja_id,
                user_id: user_id,
                venda_corporativa_id: venda_corporativa_id,
                categoria_pagamento_id: categoria_pagamento_id,
                tipo_pagamento_id: tipo_pagamento_id
            }
        });
        return res.status(201).json(newRegister);
    } catch (error) {
        next(error);
    }
}

export const createManyRegistroCaixaVendaCorporativa = async (req, res, next) => {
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
                venda_corporativa_id,
                categoria_pagamento_id,
                tipo_pagamento_id,
                data,
                descricao,
                userId: user_id,
                sistema = false
            } = registro;

            // Validate required fields
            if (!venda_corporativa_id || !categoria_pagamento_id || !tipo_pagamento_id || !user_id) {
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

            // Get loja_id from vendaCorporativa
            const vendaCorporativa = await prisma.venda_Corporativa.findUnique({
                where: { id: venda_corporativa_id },
                select: { loja_id: true }
            });

            if (!vendaCorporativa) {
                return res.status(404).json({ error: `Venda Corporativa with id ${venda_corporativa_id} not found` });
            }

            // Add to registros data
            registrosData.push({
                data: dataRegistro,
                descricao: descricao,
                valor: valor,
                sistema: sistema,
                loja_id: vendaCorporativa.loja_id,
                user_id: user_id,
                venda_corporativa_id: venda_corporativa_id,
                categoria_pagamento_id: categoria_pagamento_id,
                tipo_pagamento_id: tipo_pagamento_id
            });
        }

        // Use Prisma's transaction to insert multiple records
        const createdRegistros = await prisma.$transaction(
            registrosData.map(registroData =>
                prisma.registro_Caixa_Venda_Corporativa.create({ data: registroData })
            )
        );

        return res.status(201).json(createdRegistros);
    } catch (error) {
        console.error("Error creating many registro caixa venda corporativa:", error);
        next(error);
    }
};

export const deleteRegistroCaixaVendaCorporativa = async (req, res, next) => {
    try {
        const { id } = req.body;

        if (!id) {
            return res.status(400).json({ error: "ID is required" });
        }

        const registroCaixaVendaCorporativa = await prisma.registro_Caixa_Venda_Corporativa.delete({
            where: {
                id: id
            }
        });
        if (!registroCaixaVendaCorporativa) {
            return res.status(404).json({ error: "Registro Caixa Venda Corporativa not found" });
        }
        return res.status(200).json({ message: "Registro deletado" });

    } catch (error) {
        next(error);
    }
};

export const deleteManyRegistroCaixaVendaCorporativa = async (req, res, next) => {
    try {
        const { ids } = req.body;

        // Validate input
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ error: "Invalid input: ids must be a non-empty array" });
        }

        // Use Prisma's deleteMany to delete multiple records
        const result = await prisma.registro_Caixa_Venda_Corporativa.deleteMany({
            where: {
                id: { in: ids }
            }
        });

        return res.status(200).json({
            message: `${result.count} registros de caixa de venda corporativa foram excluídos com sucesso`,
            count: result.count
        });
    } catch (error) {
        console.error("Error deleting many registro caixa venda corporativa:", error);
        next(error);
    }
};

export const updateRegistroCaixaVendaCorporativa = async (req, res, next) => {
    try {
        const { 
            id,
            venda_corporativa_id,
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
        let registroCaixaVendaCorporativa = await prisma.registro_Caixa_Venda_Corporativa.findUnique({
            where: { id }
        });

        if (!registroCaixaVendaCorporativa) {
            return res.status(404).json({ error: "Registro Caixa Venda Corporativa not found" });
        }

        // Format data if provided
        let dataRegistro = data ? new Date(`${data}T00:00:00-03:00`) : undefined;

        // Format valor if provided
        let formattedValor = registroCaixaVendaCorporativa.valor;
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

        // Update loja_id if venda_corporativa_id changes
        if (venda_corporativa_id && venda_corporativa_id !== registroCaixaVendaCorporativa.venda_corporativa_id) {
            const vendaCorporativa = await prisma.venda_Corporativa.findUnique({
                where: { id: venda_corporativa_id },
                select: { loja_id: true }
            });

            if (!vendaCorporativa) {
                return res.status(404).json({ error: "Venda Corporativa not found" });
            }

            updateData.venda_corporativa_id = venda_corporativa_id;
            updateData.loja_id = vendaCorporativa.loja_id;
        }

        // Update the record
        registroCaixaVendaCorporativa = await prisma.registro_Caixa_Venda_Corporativa.update({
            where: { id },
            data: updateData
        });
        
        registroCaixaVendaCorporativa.valor = centsToMoney(registroCaixaVendaCorporativa.valor);

        return res.status(200).json(registroCaixaVendaCorporativa);
    } catch (error) {
        next(error);
    }
};

export const updateManyRegistroCaixaVendaCorporativa = async (req, res, next) => {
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
                venda_corporativa_id, 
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
            const existingRecord = await prisma.registro_Caixa_Venda_Corporativa.findUnique({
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

            // Update loja_id if venda_corporativa_id changes
            if (venda_corporativa_id && venda_corporativa_id !== existingRecord.venda_corporativa_id) {
                const vendaCorporativa = await prisma.venda_Corporativa.findUnique({
                    where: { id: venda_corporativa_id },
                    select: { loja_id: true }
                });

                if (!vendaCorporativa) {
                    return res.status(404).json({ error: `Venda Corporativa with id ${venda_corporativa_id} not found` });
                }

                updateData.venda_corporativa_id = venda_corporativa_id;
                updateData.loja_id = vendaCorporativa.loja_id;
            }

            // Update the record
            const updatedRecord = await prisma.registro_Caixa_Venda_Corporativa.update({
                where: { id },
                data: updateData
            });
            
            updatedRecord.valor = centsToMoney(updatedRecord.valor);
            updatedRegistros.push(updatedRecord);
        }

        return res.status(200).json(updatedRegistros);
    } catch (error) {
        console.error("Error updating many registro caixa venda corporativa:", error);
        next(error);
    }
};

export const getAllRegistroCaixaVendaCorporativa = async (req, res, next) => {
    try {
        // Get filter parameters from request body
        const { 
            sistema,
            venda_corporativa_id,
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

        // Filter by venda_corporativa if specified
        if (venda_corporativa_id) {
            whereClause.venda_corporativa_id = venda_corporativa_id;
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

        const registroCaixaVendaCorporativa = await prisma.registro_Caixa_Venda_Corporativa.findMany({
            where: whereClause,
            relationLoadStrategy: "join",
            include: {
                vendasCorporativas: {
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

        if (registroCaixaVendaCorporativa.length === 0) {
            return res.status(200).json([]);
        }

        registroCaixaVendaCorporativa.forEach(registro => {
            registro.valor = centsToMoney(registro.valor);
        });

        return res.status(200).json(registroCaixaVendaCorporativa);
    } catch (error) {
        next(error);
    }
};

export const getSystemRegistroCaixaVendaCorporativa = async (req, res, next) => {
    try {
        // Get filter parameters from request body
        const { 
            venda_corporativa_id,
            data_inicio,
            data_fim,
            tipo_pagamento_id,
            categoria_pagamento_id 
        } = req.body || {};

        // Build where clause - always filter for sistema=true
        const whereClause = {
            sistema: true
        };

        // Filter by venda_corporativa if specified
        if (venda_corporativa_id) {
            whereClause.venda_corporativa_id = venda_corporativa_id;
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

        const registroCaixaVendaCorporativa = await prisma.registro_Caixa_Venda_Corporativa.findMany({
            where: whereClause,
            relationLoadStrategy: "join",
            include: {
                vendasCorporativas: {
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

        if (registroCaixaVendaCorporativa.length === 0) {
            return res.status(200).json([]);
        }

        registroCaixaVendaCorporativa.forEach(registro => {
            registro.valor = centsToMoney(registro.valor);
        });

        return res.status(200).json(registroCaixaVendaCorporativa);
    } catch (error) {
        next(error);
    }
};

export const getRegistroCaixaVendaCorporativaByVendaCorporativa = async (req, res, next) => {
    try {
        const { venda_corporativa_id } = req.body;
        
        if (!venda_corporativa_id) {
            return res.status(400).json({ error: "venda_corporativa_id is required" });
        }
        
        const registros = await prisma.registro_Caixa_Venda_Corporativa.findMany({
            where: {
                venda_corporativa_id: venda_corporativa_id
            },
            relationLoadStrategy: "join",
            include: {
                vendasCorporativas: true,
                categoriaPagamento: true,
                tipoPagamento: true,
                usuario: true,
            },
            orderBy: {
                data: 'desc'
            }
        });
        
        registros.forEach(registro => {
            registro.valor = centsToMoney(registro.valor);
        });
        
        return res.status(200).json(registros);
    } catch (error) {
        next(error);
    }
};

export const getRegistroCaixaVendaCorporativaByLoja = async (req, res, next) => {
    try {
        const { loja_id } = req.body;
        
        if (!loja_id) {
            return res.status(400).json({ error: "loja_id is required" });
        }
        
        const registros = await prisma.registro_Caixa_Venda_Corporativa.findMany({
            where: {
                loja_id: loja_id
            },
            relationLoadStrategy: "join",
            include: {
                vendasCorporativas: true,
                categoriaPagamento: true,
                tipoPagamento: true,
                usuario: true,
            },
            orderBy: {
                data: 'desc'
            }
        });
        
        registros.forEach(registro => {
            registro.valor = centsToMoney(registro.valor);
        });
        
        return res.status(200).json(registros);
    } catch (error) {
        next(error);
    }
};

export const getRegistroCaixaVendaCorporativaByUser = async (req, res, next) => {
    try {
        const { user_id } = req.body;
        
        if (!user_id) {
            return res.status(400).json({ error: "user_id is required" });
        }
        
        const registros = await prisma.registro_Caixa_Venda_Corporativa.findMany({
            where: {
                user_id: user_id
            },
            relationLoadStrategy: "join",
            include: {
                vendasCorporativas: true,
                categoriaPagamento: true,
                tipoPagamento: true,
                usuario: true,
            },
            orderBy: {
                data: 'desc'
            }
        });
        
        registros.forEach(registro => {
            registro.valor = centsToMoney(registro.valor);
        });
        
        return res.status(200).json(registros);
    } catch (error) {
        next(error);
    }
};

