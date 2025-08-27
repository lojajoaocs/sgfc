import prisma from '../db/db.js';
import { centsToMoney, stringToCentsBRL } from "../services/moneyToCents.service.js";
import { updateMetasValorRealizadoForLoja } from "./meta.controller.js";

export const getRegistroCaixaVendaCorporativa = async (req, res, next) => {
    const { id } = req.body;
    try {
        const registroCaixaVendaCorporativa = await prisma.registro_caixa_venda_corporativa.findUnique({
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
        const vendaCorporativa = await prisma.venda_corporativa.findUnique({
            where: { id: venda_corporativa_id },
            select: { loja_id: true }
        });

        if (!vendaCorporativa) {
            return res.status(404).json({ error: "Venda Corporativa not found" });
        }

        const newRegister = await prisma.registro_caixa_venda_corporativa.create({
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

        // Update metas valor_realizado for affected loja
        await updateMetasValorRealizadoForLoja(vendaCorporativa.loja_id, dataRegistro);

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
            const vendaCorporativa = await prisma.venda_corporativa.findUnique({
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
                prisma.registro_caixa_venda_corporativa.create({ data: registroData })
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

        const registroCaixaVendaCorporativa = await prisma.registro_caixa_venda_corporativa.delete({
            where: {
                id: id
            }
        });
        if (!registroCaixaVendaCorporativa) {
            return res.status(404).json({ error: "Registro Caixa Venda Corporativa not found" });
        }

        // Update metas valor_realizado for affected loja
        await updateMetasValorRealizadoForLoja(registroCaixaVendaCorporativa.loja_id, registroCaixaVendaCorporativa.data);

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
        const result = await prisma.registro_caixa_venda_corporativa.deleteMany({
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
        let registroCaixaVendaCorporativa = await prisma.registro_caixa_venda_corporativa.findUnique({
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
            const vendaCorporativa = await prisma.venda_corporativa.findUnique({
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
        registroCaixaVendaCorporativa = await prisma.registro_caixa_venda_corporativa.update({
            where: { id },
            data: updateData
        });

        // Update metas valor_realizado for affected loja  
        const finalLojaId = updateData.loja_id || registroCaixaVendaCorporativa.loja_id;
        const finalData = updateData.data || registroCaixaVendaCorporativa.data;
        await updateMetasValorRealizadoForLoja(finalLojaId, finalData);
        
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
            const existingRecord = await prisma.registro_caixa_venda_corporativa.findUnique({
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
                const vendaCorporativa = await prisma.venda_corporativa.findUnique({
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
            const updatedRecord = await prisma.registro_caixa_venda_corporativa.update({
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

        const registroCaixaVendaCorporativa = await prisma.registro_caixa_venda_corporativa.findMany({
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

        const registroCaixaVendaCorporativa = await prisma.registro_caixa_venda_corporativa.findMany({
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
        
        const registros = await prisma.registro_caixa_venda_corporativa.findMany({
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
        
        const registros = await prisma.registro_caixa_venda_corporativa.findMany({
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
        
        const registros = await prisma.registro_caixa_venda_corporativa.findMany({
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

export const reconcileSystemRegistros = async (req, res, next) => {
    try {
        const {
            venda_corporativa_id,
            data_inicio,
            data_fim,
            force_comparison = false,
            all_vendas_corporativas = false  // Parameter to check all vendas corporativas
        } = req.body;

        // Validate required parameters - only if not checking all vendas corporativas
        if (!all_vendas_corporativas && !venda_corporativa_id) {
            return res.status(400).json({
                error: "Missing required parameter: venda_corporativa_id is required when not checking all vendas corporativas"
            });
        }

        // Build where clause for queries
        const systemWhereClause = {
            sistema: true
        };

        const userWhereClause = {
            sistema: false
        };

        // Add venda_corporativa filter if not checking all vendas corporativas
        if (!all_vendas_corporativas && venda_corporativa_id) {
            systemWhereClause.venda_corporativa_id = venda_corporativa_id;
            userWhereClause.venda_corporativa_id = venda_corporativa_id;
        }

        // Add date filters if provided
        if (data_inicio || data_fim) {
            systemWhereClause.data = {};
            userWhereClause.data = {};

            if (data_inicio) {
                const startDate = new Date(`${data_inicio}T00:00:00-03:00`);
                systemWhereClause.data.gte = startDate;
                userWhereClause.data.gte = startDate;
            }

            if (data_fim) {
                const endDate = new Date(`${data_fim}T23:59:59-03:00`);
                systemWhereClause.data.lte = endDate;
                userWhereClause.data.lte = endDate;
            }
        }

        // 1. Get all system records for the specified criteria
        const systemRecords = await prisma.registro_caixa_venda_corporativa.findMany({
            where: systemWhereClause,
            include: {
                vendasCorporativas: {
                    include: {
                        loja: true
                    }
                },
                categoriaPagamento: true,
                tipoPagamento: true,
                usuario: true
            }
        });

        // 2. Get all user records for the same period and venda_corporativa
        const userRecords = await prisma.registro_caixa_venda_corporativa.findMany({
            where: userWhereClause,
            include: {
                vendasCorporativas: {
                    include: {
                        loja: true
                    }
                },
                categoriaPagamento: true,
                tipoPagamento: true,
                usuario: true
            }
        });

        // Format currency values
        systemRecords.forEach(record => {
            record.valor = centsToMoney(record.valor);
        });

        userRecords.forEach(record => {
            record.valor = centsToMoney(record.valor);
        });

        // 3. Find discrepancies between the two sets
        const discrepancies = [];

        // Check for user records without matching system records
        for (const userRecord of userRecords) {
            // Try to find a matching system record
            const matchingSystemRecord = systemRecords.find(sysRecord => {
                // Match by date, tipo_pagamento_id, venda_corporativa_id, and similar valor
                const sameDate = new Date(sysRecord.data).toDateString() === new Date(userRecord.data).toDateString();
                const sameTipo = sysRecord.tipo_pagamento_id === userRecord.tipo_pagamento_id;
                const sameVendaCorporativa = sysRecord.venda_corporativa_id === userRecord.venda_corporativa_id;

                // For valor comparison, parse the values to handle string/number differences
                const sysValor = typeof sysRecord.valor === 'string'
                    ? parseFloat(sysRecord.valor.replace(/\./g, '').replace(',', '.'))
                    : parseFloat(sysRecord.valor);

                const userValor = typeof userRecord.valor === 'string'
                    ? parseFloat(userRecord.valor.replace(/\./g, '').replace(',', '.'))
                    : parseFloat(userRecord.valor);

                // Allow for small rounding differences (0.01)
                const sameValor = Math.abs(sysValor - userValor) < 0.01;

                return sameDate && sameTipo && sameVendaCorporativa && sameValor;
            });

            if (!matchingSystemRecord) {
                // User record has no matching system record
                discrepancies.push({
                    id: `user_${userRecord.id}`,
                    type: 'extra_user',
                    userRecord,
                    systemRecord: null
                });
            } else if (force_comparison) {
                // If force_comparison is true, check for value differences even if we found a match
                const sysValor = typeof matchingSystemRecord.valor === 'string'
                    ? parseFloat(matchingSystemRecord.valor.replace(/\./g, '').replace(',', '.'))
                    : parseFloat(matchingSystemRecord.valor);

                const userValor = typeof userRecord.valor === 'string'
                    ? parseFloat(userRecord.valor.replace(/\./g, '').replace(',', '.'))
                    : parseFloat(userRecord.valor);

                if (Math.abs(sysValor - userValor) >= 0.01) {
                    discrepancies.push({
                        id: `diff_${userRecord.id}_${matchingSystemRecord.id}`,
                        type: 'value_difference',
                        userRecord,
                        systemRecord: matchingSystemRecord
                    });
                }
            }
        }

        // Check for system records without matching user records
        for (const systemRecord of systemRecords) {
            // Try to find a matching user record
            const matchingUserRecord = userRecords.find(userRecord => {
                // Match by date, tipo_pagamento_id, venda_corporativa_id, and similar valor
                const sameDate = new Date(systemRecord.data).toDateString() === new Date(userRecord.data).toDateString();
                const sameTipo = systemRecord.tipo_pagamento_id === userRecord.tipo_pagamento_id;
                const sameVendaCorporativa = systemRecord.venda_corporativa_id === userRecord.venda_corporativa_id;

                // For valor comparison, parse the values to handle string/number differences
                const sysValor = typeof systemRecord.valor === 'string'
                    ? parseFloat(systemRecord.valor.replace(/\./g, '').replace(',', '.'))
                    : parseFloat(systemRecord.valor);

                const userValor = typeof userRecord.valor === 'string'
                    ? parseFloat(userRecord.valor.replace(/\./g, '').replace(',', '.'))
                    : parseFloat(userRecord.valor);

                // Allow for small rounding differences (0.01)
                const sameValor = Math.abs(sysValor - userValor) < 0.01;

                return sameDate && sameTipo && sameVendaCorporativa && sameValor;
            });

            if (!matchingUserRecord) {
                // System record has no matching user record
                discrepancies.push({
                    id: `system_${systemRecord.id}`,
                    type: 'missing_user',
                    userRecord: null,
                    systemRecord
                });
            }
        }

        return res.status(200).json({
            systemRecords: systemRecords.length,
            userRecords: userRecords.length,
            discrepancies
        });
    } catch (error) {
        console.error('Error reconciling system registros:', error);
        next(error);
    }
};

export const resolveDiscrepancies = async (req, res, next) => {
    try {
        const { resolutions } = req.body;

        if (!resolutions || !Array.isArray(resolutions)) {
            return res.status(400).json({ error: "Invalid input: resolutions must be an array" });
        }

        const results = {
            created: 0,
            updated: 0,
            ignored: 0,
            errors: []
        };

        // Process each resolution
        for (const resolution of resolutions) {
            const { id, action, systemRecord, userRecord } = resolution;

            try {
                if (action === 'ignore') {
                    // Skip this discrepancy
                    results.ignored++;
                    continue;
                }

                if (action === 'create_user') {
                    // Create a user record based on system record
                    if (!systemRecord) {
                        results.errors.push(`Cannot create user record for ${id}: system record is missing`);
                        continue;
                    }

                    // Get loja_id from vendaCorporativa
                    const vendaCorporativa = await prisma.venda_corporativa.findUnique({
                        where: { id: systemRecord.venda_corporativa_id },
                        select: { loja_id: true }
                    });

                    if (!vendaCorporativa) {
                        results.errors.push(`Cannot create user record for ${id}: venda corporativa not found`);
                        continue;
                    }

                    // Format the data for creation
                    const dataToCreate = {
                        data: new Date(systemRecord.data),
                        descricao: systemRecord.descricao,
                        valor: stringToCentsBRL(systemRecord.valor.toString()),
                        sistema: false, // This is a user record
                        loja_id: vendaCorporativa.loja_id,
                        user_id: userRecord.user_id || (userRecord.usuario && userRecord.usuario.id),
                        venda_corporativa_id: systemRecord.venda_corporativa_id,
                        categoria_pagamento_id: systemRecord.categoria_pagamento_id,
                        tipo_pagamento_id: systemRecord.tipo_pagamento_id
                    };

                    await prisma.registro_caixa_venda_corporativa.create({ data: dataToCreate });
                    results.created++;
                }
                else if (action === 'update_user') {
                    // Update user record to match system record
                    if (!systemRecord || !userRecord) {
                        results.errors.push(`Cannot update user record for ${id}: missing required records`);
                        continue;
                    }

                    // Format the data for update
                    const dataToUpdate = {
                        data: new Date(systemRecord.data),
                        descricao: systemRecord.descricao,
                        valor: stringToCentsBRL(systemRecord.valor.toString()),
                        tipo_pagamento_id: systemRecord.tipo_pagamento_id,
                        categoria_pagamento_id: systemRecord.categoria_pagamento_id
                    };

                    await prisma.registro_caixa_venda_corporativa.update({
                        where: { id: userRecord.id },
                        data: dataToUpdate
                    });
                    results.updated++;
                }
                else if (action === 'update_system') {
                    // Update system record to match user record
                    if (!systemRecord || !userRecord) {
                        results.errors.push(`Cannot update system record for ${id}: missing required records`);
                        continue;
                    }

                    // Format the data for update
                    const dataToUpdate = {
                        data: new Date(userRecord.data),
                        descricao: userRecord.descricao,
                        valor: stringToCentsBRL(userRecord.valor.toString()),
                        tipo_pagamento_id: userRecord.tipo_pagamento_id,
                        categoria_pagamento_id: userRecord.categoria_pagamento_id
                    };

                    await prisma.registro_caixa_venda_corporativa.update({
                        where: { id: systemRecord.id },
                        data: dataToUpdate
                    });
                    results.updated++;
                }
                else if (action === 'create_system') {
                    // Create a system record based on user record
                    if (!userRecord) {
                        results.errors.push(`Cannot create system record for ${id}: user record is missing`);
                        continue;
                    }

                    // Get loja_id from vendaCorporativa
                    const vendaCorporativa = await prisma.venda_corporativa.findUnique({
                        where: { id: userRecord.venda_corporativa_id },
                        select: { loja_id: true }
                    });

                    if (!vendaCorporativa) {
                        results.errors.push(`Cannot create system record for ${id}: venda corporativa not found`);
                        continue;
                    }

                    // Format the data for creation
                    const dataToCreate = {
                        data: new Date(userRecord.data),
                        descricao: userRecord.descricao,
                        valor: stringToCentsBRL(userRecord.valor.toString()),
                        sistema: true, // This is a system record
                        loja_id: vendaCorporativa.loja_id,
                        user_id: userRecord.user_id || (userRecord.usuario && userRecord.usuario.id),
                        venda_corporativa_id: userRecord.venda_corporativa_id,
                        categoria_pagamento_id: userRecord.categoria_pagamento_id,
                        tipo_pagamento_id: userRecord.tipo_pagamento_id
                    };

                    await prisma.registro_caixa_venda_corporativa.create({ data: dataToCreate });
                    results.created++;
                }
            } catch (error) {
                console.error(`Error processing resolution for ${id}:`, error);
                results.errors.push(`Error processing ${id}: ${error.message}`);
            }
        }

        return res.status(200).json(results);
    } catch (error) {
        console.error("Error resolving discrepancies:", error);
        next(error);
    }
};

