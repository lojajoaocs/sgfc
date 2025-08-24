import prisma from '../db/db.js';
import { centsToMoney, stringToCentsBRL } from "../services/moneyToCents.service.js";
import { updateMetasRealizadoForCaixa } from "../services/metaUpdate.service.js";

export const getRegistroCaixa = async (req, res, next) => {
    const { id } = req.body;
    try {
        const registroCaixa = await prisma.registro_caixa.findUnique({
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
        const { loja_id,
            categoria_pagamento_id,
            tipo_pagamento_id,
            data, descricao,
            userId: usuario_id,
            sistema } = req.body;

        let { valor } = req.body;

        let dataRegistro = new Date(`${data}T00:00:00-03:00`);

        /* if (sistema && !req.user.permissions.includes('EDIT_SISTEMA_CAIXA') && !req.user.permissions.includes('ADMIN')) {
            return res.status(403).json({ error: "You don't have permission to create system records" });
        } */

        if (typeof valor !== "string") {
            valor = valor.toString();
        }

        if (typeof valor === "string") {
            valor = stringToCentsBRL(valor);
        }

        const newRegister = await prisma.registro_caixa.create({
            data: {
                data: dataRegistro,
                descricao: descricao,
                valor: valor,
                sistema: sistema,
                usuario: { connect: { id: usuario_id } },
                loja: { connect: { id: loja_id } },
                categoriaPagamento: { connect: { id: categoria_pagamento_id } },
                tipoPagamento: { connect: { id: tipo_pagamento_id } },
            }
        });

        // Update meta valor_realizado if applicable
        await updateMetasRealizadoForCaixa(loja_id, dataRegistro);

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

        /* const hasSistemaRecords = registros.some(registro => registro.sistema === true);
        if (hasSistemaRecords && !req.user.permissions.includes('EDIT_SISTEMA_CAIXA') && !req.user.permissions.includes('ADMIN')) {
            return res.status(403).json({ error: "You don't have permission to create system records" });
        } */

        // Process each registro and prepare for batch creation
        const registrosToCreate = registros.map(registro => {
            const { loja_id,
                categoria_pagamento_id,
                tipo_pagamento_id,
                data,
                descricao,
                userId: usuario_id,
                sistema = false
            } = registro;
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
                sistema: sistema,
                usuario: { connect: { id: usuario_id } },
                loja: { connect: { id: loja_id } },
                categoriaPagamento: { connect: { id: categoria_pagamento_id } },
                tipoPagamento: { connect: { id: tipo_pagamento_id } },
            };
        });

        // Use Prisma's transaction to insert multiple records
        const createdRegistros = await prisma.$transaction(
            registrosToCreate.map(registroData =>
                prisma.registro_caixa.create({ data: registroData })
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

        const registroCaixa = await prisma.registro_caixa.delete({
            where: {
                id: id
            }
        });
        if (!registroCaixa) {
            return res.status(404).json({ error: "Registro Caixa not found" });
        }

        // Update meta valor_realizado after deletion
        await updateMetasRealizadoForCaixa(registroCaixa.loja_id, registroCaixa.data);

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

        /* const existingRecords = await prisma.registro_caixa.findMany({
            where: {
                id: { in: ids }
            },
            select: {
                id: true,
                sistema: true
            }
        });

        const hasSistemaRecords = existingRecords.some(record => record.sistema === true);
        
        // Check if user has permission to delete system records
        if (hasSistemaRecords && !req.user.permissions.includes('EDIT_SISTEMA_CAIXA') && !req.user.permissions.includes('ADMIN')) {
            return res.status(403).json({ error: "You don't have permission to delete system records" });
        }
 */
        // Use Prisma's deleteMany to delete multiple records
        const result = await prisma.registro_caixa.deleteMany({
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
    const { loja,
        categoriaPagamento,
        tipoPagamento,
        data,
        descricao,
        usuario,
        sistema } = req.body;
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
        let registroCaixa = await prisma.registro_caixa.findUnique({
            where: {
                id: id
            }
        });

        if (!registroCaixa) {
            return res.status(404).json({ error: "Registro Caixa not found" });
        }
        /*   // Check if user has permission to update system records
          if ((registroCaixa.sistema || sistema === true) && 
          !req.user.permissions.includes('EDIT_SISTEMA_CAIXA') && 
          !req.user.permissions.includes('ADMIN')) {
          return res.status(403).json({ error: "You don't have permission to update system records" });
         } */
        if (typeof valor !== "string") {
            valor = valor.toString();
        }

        if (typeof valor === "string") {
            valor = stringToCentsBRL(valor);
        }

        registroCaixa = await prisma.registro_caixa.update({
            where: {
                id: id
            },
            data: {
                data: dataRegistro || registroCaixa.data,
                descricao: descricao || registroCaixa.descricao,
                valor: valor || registroCaixa.valor,
                sistema: sistema !== undefined ? sistema : registroCaixa.sistema,
                usuario: usuarioUpdate,
                loja: lojaUpdate,
                categoriaPagamento: categoriaPagamentoUpdate,
                tipoPagamento: tipoPagamentoUpdate,
            }
        });
        if (!registroCaixa) {
            return res.status(404).json({ error: "Registro Caixa not found" });
        }
        // Update meta valor_realizado for the affected loja and period
        const finalLojaId = loja || registroCaixa.loja_id;
        const finalData = dataRegistro || registroCaixa.data;
        await updateMetasRealizadoForCaixa(finalLojaId, finalData);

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
        // Get all existing records to check sistema status
        const recordIds = registros.map(r => r.id).filter(Boolean);
        /* const existingRecords = await prisma.registro_caixa.findMany({
            where: {
                id: { in: recordIds }
            },
            select: {
                id: true,
                sistema: true
            }
        });
 
        // Check if any existing records are system records or if any updates set sistema to true
        const hasSistemaRecords = existingRecords.some(record => record.sistema === true) ||
                                 registros.some(registro => registro.sistema === true);
        
        // Check if user has permission to update system records
        if (hasSistemaRecords && !req.user.permissions.includes('EDIT_SISTEMA_CAIXA') && !req.user.permissions.includes('ADMIN')) {
            return res.status(403).json({ error: "You don't have permission to update system records" });
        }*/

        // Process each registro update in a transaction
        const updatedRegistros = await prisma.$transaction(
            registros.map(registro => {
                const { id, loja_id, categoria_pagamento_id, tipo_pagamento_id, data, descricao, userId: usuario_id, sistema } = registro;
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
                    ...(sistema !== undefined && { sistema }),
                };

                // Add relation connects only if they exist
                if (loja_id) updateData.loja = { connect: { id: loja_id } };
                if (categoria_pagamento_id) updateData.categoriaPagamento = { connect: { id: categoria_pagamento_id } };
                if (tipo_pagamento_id) updateData.tipoPagamento = { connect: { id: tipo_pagamento_id } };
                if (usuario_id) updateData.usuario = { connect: { id: usuario_id } };

                // Return the Prisma update operation
                return prisma.registro_caixa.update({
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

/* export const getAllRegistroCaixa = async (req, res, next) => {
    try {
        const registroCaixa = await prisma.registro_caixa.findMany({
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
}; */

export const getAllRegistroCaixa = async (req, res, next) => {
    try {
        // Get filter parameters from request body
        const { sistema,
            loja_id,
            data_inicio,
            data_fim,
            tipo_pagamento_id,
            categoria_pagamento_id } = req.body || {};

        // Build where clause
        const whereClause = {};

        // Filter by sistema if specified
        if (sistema !== undefined) {
            whereClause.sistema = sistema === true;
        }else{
            whereClause.sistema = sistema === false;
        }

        // Filter by loja if specified
        if (loja_id) {
            whereClause.loja_id = loja_id;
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

        const registroCaixa = await prisma.registro_caixa.findMany({
            where: whereClause,
            relationLoadStrategy: "join",
            include: {
                loja: true,
                categoriaPagamento: true,
                tipoPagamento: true,
                usuario: true,
            },
            orderBy: {
                data: 'desc' // Most recent first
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

export const getSystemRegistroCaixa = async (req, res, next) => {
    try {
        // Get filter parameters from request body
        const { loja_id,
            data_inicio,
            data_fim,
            tipo_pagamento_id,
            categoria_pagamento_id } = req.body || {};

        // Build where clause - always filter for sistema=true
        const whereClause = {
            sistema: true
        };

        // Filter by loja if specified
        if (loja_id) {
            whereClause.loja_id = loja_id;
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

        const registroCaixa = await prisma.registro_caixa.findMany({
            where: whereClause,
            relationLoadStrategy: "join",
            include: {
                loja: true,
                categoriaPagamento: true,
                tipoPagamento: true,
                usuario: true,
            },
            orderBy: {
                data: 'desc' // Most recent first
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

/* export const reconcileSystemRegistros = async (req, res, next) => {
    try {
        const {
            loja_id,
            data_inicio,
            data_fim,
            force_comparison = false,
            all_lojas = false  // New parameter to check all lojas
        } = req.body;

        // Validate required parameters - only if not checking all lojas
        if (!all_lojas && !loja_id) {
            return res.status(400).json({
                error: "Missing required parameter: loja_id is required when not checking all lojas"
            });
        }

        // Build where clause for queries
        const systemWhereClause = {
            sistema: true
        };

        const userWhereClause = {
            sistema: false
        };

        // Add loja filter if not checking all lojas
        if (!all_lojas && loja_id) {
            systemWhereClause.loja_id = loja_id;
            userWhereClause.loja_id = loja_id;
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
        const systemRecords = await prisma.registro_caixa.findMany({
            where: systemWhereClause,
            include: {
                loja: true,
                categoriaPagamento: true,
                tipoPagamento: true,
                usuario: true
            }
        });
        console.log('Sistema', systemRecords);

        // 2. Get all user records for the same period and loja
        const userRecords = await prisma.registro_caixa.findMany({
            where: userWhereClause,
            include: {
                loja: true,
                categoriaPagamento: true,
                tipoPagamento: true,
                usuario: true
            }
        });
        console.log('Usuario', userRecords);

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
                // Match by date, tipo_pagamento_id, loja_id, and similar valor
                const sameDate = new Date(sysRecord.data).toDateString() === new Date(userRecord.data).toDateString();
                const sameTipo = sysRecord.tipo_pagamento_id === userRecord.tipo_pagamento_id;
                const sameLoja = sysRecord.loja_id === userRecord.loja_id;

                // For valor comparison, parse the values to handle string/number differences
                const sysValor = typeof sysRecord.valor === 'string'
                    ? parseFloat(sysRecord.valor.replace(/\./g, '').replace(',', '.'))
                    : parseFloat(sysRecord.valor);

                const userValor = typeof userRecord.valor === 'string'
                    ? parseFloat(userRecord.valor.replace(/\./g, '').replace(',', '.'))
                    : parseFloat(userRecord.valor);

                // Allow for small rounding differences (0.01)
                const sameValor = Math.abs(sysValor - userValor) < 0.01;

                return sameDate && sameTipo && sameLoja && sameValor;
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
                // Match by date, tipo_pagamento_id, loja_id, and similar valor
                const sameDate = new Date(systemRecord.data).toDateString() === new Date(userRecord.data).toDateString();
                const sameTipo = systemRecord.tipo_pagamento_id === userRecord.tipo_pagamento_id;
                const sameLoja = systemRecord.loja_id === userRecord.loja_id;

                // For valor comparison, parse the values to handle string/number differences
                const sysValor = typeof systemRecord.valor === 'string'
                    ? parseFloat(systemRecord.valor.replace(/\./g, '').replace(',', '.'))
                    : parseFloat(systemRecord.valor);

                const userValor = typeof userRecord.valor === 'string'
                    ? parseFloat(userRecord.valor.replace(/\./g, '').replace(',', '.'))
                    : parseFloat(userRecord.valor);

                // Allow for small rounding differences (0.01)
                const sameValor = Math.abs(sysValor - userValor) < 0.01;

                return sameDate && sameTipo && sameLoja && sameValor;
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
}; */

export const reconcileSystemRegistros = async (req, res, next) => {
    try {
        const {
            loja_id,
            data_inicio,
            data_fim,
            force_comparison = false,
            all_stores = false  // Parameter to check all stores
        } = req.body;

        // Validate required parameters
        if (!all_stores && !loja_id) {
            return res.status(400).json({
                error: "Missing required parameter: loja_id is required when not checking all stores"
            });
        }

        // Build where clause for queries
        const systemWhereClause = {
            sistema: true
        };

        const userWhereClause = {
            sistema: false
        };

        // Add loja filter if specified and not checking all stores
        if (!all_stores && loja_id) {
            systemWhereClause.loja_id = loja_id;
            userWhereClause.loja_id = loja_id;
        }
        // If all_stores is true, we don't add any loja filter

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
        const systemRecords = await prisma.registro_caixa.findMany({
            where: systemWhereClause,
            include: {
                loja: true,
                categoriaPagamento: true,
                tipoPagamento: true,
                usuario: true
            }
        });

        // 2. Get all user records for the same period and loja(s)
        const userRecords = await prisma.registro_caixa.findMany({
            where: userWhereClause,
            include: {
                loja: true,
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
                // Match by date, tipo_pagamento_id, loja_id, and similar valor
                const sameDate = new Date(sysRecord.data).toDateString() === new Date(userRecord.data).toDateString();
                const sameTipo = sysRecord.tipo_pagamento_id === userRecord.tipo_pagamento_id;
                const sameLoja = sysRecord.loja_id === userRecord.loja_id;

                // For valor comparison, parse the values to handle string/number differences
                const sysValor = typeof sysRecord.valor === 'string'
                    ? parseFloat(sysRecord.valor.replace(/\./g, '').replace(',', '.'))
                    : parseFloat(sysRecord.valor);

                const userValor = typeof userRecord.valor === 'string'
                    ? parseFloat(userRecord.valor.replace(/\./g, '').replace(',', '.'))
                    : parseFloat(userRecord.valor);

                // Allow for small rounding differences (0.01)
                const sameValor = Math.abs(sysValor - userValor) < 0.01;

                return sameDate && sameTipo && sameLoja && sameValor;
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
                // Match by date, tipo_pagamento_id, loja_id, and similar valor
                const sameDate = new Date(systemRecord.data).toDateString() === new Date(userRecord.data).toDateString();
                const sameTipo = systemRecord.tipo_pagamento_id === userRecord.tipo_pagamento_id;
                const sameLoja = systemRecord.loja_id === userRecord.loja_id;

                // For valor comparison, parse the values to handle string/number differences
                const sysValor = typeof systemRecord.valor === 'string'
                    ? parseFloat(systemRecord.valor.replace(/\./g, '').replace(',', '.'))
                    : parseFloat(systemRecord.valor);

                const userValor = typeof userRecord.valor === 'string'
                    ? parseFloat(userRecord.valor.replace(/\./g, '').replace(',', '.'))
                    : parseFloat(userRecord.valor);

                // Allow for small rounding differences (0.01)
                const sameValor = Math.abs(sysValor - userValor) < 0.01;

                return sameDate && sameTipo && sameLoja && sameValor;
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

                    // Format the data for creation
                    const dataToCreate = {
                        data: new Date(systemRecord.data),
                        valor: stringToCentsBRL(systemRecord.valor.toString()),
                        sistema: false, // This is a user record
                        loja: { connect: { id: systemRecord.loja_id } },
                        tipoPagamento: { connect: { id: systemRecord.tipo_pagamento_id } },
                        categoriaPagamento: { connect: { id: systemRecord.categoria_pagamento_id } },
                        usuario: { connect: { id: userRecord.user_id || (userRecord.usuario && userRecord.usuario.id) } }
                    };

                    await prisma.registro_caixa.create({ data: dataToCreate });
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

                    await prisma.registro_caixa.update({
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

                    await prisma.registro_caixa.update({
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

                    // Format the data for creation
                    const dataToCreate = {
                        data: new Date(userRecord.data),
                        descricao: userRecord.descricao,
                        valor: stringToCentsBRL(userRecord.valor.toString()),
                        sistema: true, // This is a system record
                        loja: { connect: { id: userRecord.loja_id } },
                        tipoPagamento: { connect: { id: userRecord.tipo_pagamento_id } },
                        categoriaPagamento: { connect: { id: userRecord.categoria_pagamento_id } },
                        usuario: { connect: { id: userRecord.user_id || (userRecord.usuario && userRecord.usuario.id) } }
                    };

                    await prisma.registro_caixa.create({ data: dataToCreate });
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
