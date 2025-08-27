import prisma from '../db/db.js';
import { centsToMoney, stringToCentsBRL } from "../services/moneyToCents.service.js";
import { updateMetasValorRealizadoForLoja } from "./meta.controller.js";

export const getRegistroCaixaPontoExtra = async (req, res, next) => {
    const { id } = req.body;
    try {
        const registroCaixaPontoExtra = await prisma.registro_caixa_ponto_extra.findUnique({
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
        const pontoExtra = await prisma.ponto_extra.findUnique({
            where: { id: ponto_extra_id },
            select: { loja_id: true }
        });

        if (!pontoExtra) {
            return res.status(404).json({ error: "Ponto Extra not found" });
        }

        const newRegister = await prisma.registro_caixa_ponto_extra.create({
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

        // Update metas valor_realizado for affected loja
        await updateMetasValorRealizadoForLoja(pontoExtra.loja_id, dataRegistro);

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
            const pontoExtra = await prisma.ponto_extra.findUnique({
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
                prisma.registro_caixa_ponto_extra.create({ data: registroData })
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

        const registroCaixaPontoExtra = await prisma.registro_caixa_ponto_extra.delete({
            where: {
                id: id
            }
        });
        if (!registroCaixaPontoExtra) {
            return res.status(404).json({ error: "Registro Caixa Ponto Extra not found" });
        }

        // Update metas valor_realizado for affected loja
        await updateMetasValorRealizadoForLoja(registroCaixaPontoExtra.loja_id, registroCaixaPontoExtra.data);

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
        const result = await prisma.registro_caixa_ponto_extra.deleteMany({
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
        let registroCaixaPontoExtra = await prisma.registro_caixa_ponto_extra.findUnique({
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
            const pontoExtra = await prisma.ponto_extra.findUnique({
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
        registroCaixaPontoExtra = await prisma.registro_caixa_ponto_extra.update({
            where: { id },
            data: updateData
        });

        // Update metas valor_realizado for affected loja  
        const finalLojaId = updateData.loja_id || registroCaixaPontoExtra.loja_id;
        const finalData = updateData.data || registroCaixaPontoExtra.data;
        await updateMetasValorRealizadoForLoja(finalLojaId, finalData);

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
            const existingRecord = await prisma.registro_caixa_ponto_extra.findUnique({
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
                const pontoExtra = await prisma.ponto_extra.findUnique({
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
            const updatedRecord = await prisma.registro_caixa_ponto_extra.update({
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

        const registroCaixaPontoExtra = await prisma.registro_caixa_ponto_extra.findMany({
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

        const registroCaixaPontoExtra = await prisma.registro_caixa_ponto_extra.findMany({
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

export const reconcileSystemRegistros = async (req, res, next) => {
    try {
        const {
            ponto_extra_id,
            loja_id,
            data_inicio,
            data_fim,
            force_comparison = false,
            all_pontos_extras = false  // Parameter to check all pontos extras
        } = req.body;

        // Validate required parameters
        if (!all_pontos_extras && !ponto_extra_id && !loja_id) {
            return res.status(400).json({
                error: "Missing required parameter: either ponto_extra_id or loja_id is required when not checking all pontos extras"
            });
        }

        // Build where clause for queries
        const systemWhereClause = {
            sistema: true
        };

        const userWhereClause = {
            sistema: false
        };

        // If loja_id is provided but no ponto_extra_id, we need to find all pontos extras for this loja
        if (loja_id && !ponto_extra_id && !all_pontos_extras) {
            // First, find all pontos extras for this loja
            const pontosExtras = await prisma.ponto_extra.findMany({
                where: { loja_id: loja_id },
                select: { id: true }
            });

            if (pontosExtras.length === 0) {
                return res.status(404).json({
                    error: "No pontos extras found for the specified loja"
                });
            }

            // Get the IDs of all pontos extras for this loja
            const pontoExtraIds = pontosExtras.map(pe => pe.id);

            // Add the pontos extras to the where clause
            systemWhereClause.ponto_extra_id = { in: pontoExtraIds };
            userWhereClause.ponto_extra_id = { in: pontoExtraIds };
        }
        // Add ponto_extra filter if specified directly
        else if (!all_pontos_extras && ponto_extra_id) {
            systemWhereClause.ponto_extra_id = ponto_extra_id;
            userWhereClause.ponto_extra_id = ponto_extra_id;
        }
        // If all_pontos_extras is true, we don't add any ponto_extra filter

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

        // Rest of the function remains the same...
        // 1. Get all system records for the specified criteria
        const systemRecords = await prisma.registro_caixa_ponto_extra.findMany({
            where: systemWhereClause,
            include: {
                pontoExtra: {
                    include: {
                        loja: true
                    }
                },
                categoriaPagamento: true,
                tipoPagamento: true,
                usuario: true
            }
        });

        // 2. Get all user records for the same period and ponto_extra
        const userRecords = await prisma.registro_caixa_ponto_extra.findMany({
            where: userWhereClause,
            include: {
                pontoExtra: {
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
                // Match by date, tipo_pagamento_id, ponto_extra_id, and similar valor
                const sameDate = new Date(sysRecord.data).toDateString() === new Date(userRecord.data).toDateString();
                const sameTipo = sysRecord.tipo_pagamento_id === userRecord.tipo_pagamento_id;
                const samePontoExtra = sysRecord.ponto_extra_id === userRecord.ponto_extra_id;

                // For valor comparison, parse the values to handle string/number differences
                const sysValor = typeof sysRecord.valor === 'string'
                    ? parseFloat(sysRecord.valor.replace(/\./g, '').replace(',', '.'))
                    : parseFloat(sysRecord.valor);

                const userValor = typeof userRecord.valor === 'string'
                    ? parseFloat(userRecord.valor.replace(/\./g, '').replace(',', '.'))
                    : parseFloat(userRecord.valor);

                // Allow for small rounding differences (0.01)
                const sameValor = Math.abs(sysValor - userValor) < 0.01;

                return sameDate && sameTipo && samePontoExtra && sameValor;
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
                // Match by date, tipo_pagamento_id, ponto_extra_id, and similar valor
                const sameDate = new Date(systemRecord.data).toDateString() === new Date(userRecord.data).toDateString();
                const sameTipo = systemRecord.tipo_pagamento_id === userRecord.tipo_pagamento_id;
                const samePontoExtra = systemRecord.ponto_extra_id === userRecord.ponto_extra_id;

                // For valor comparison, parse the values to handle string/number differences
                const sysValor = typeof systemRecord.valor === 'string'
                    ? parseFloat(systemRecord.valor.replace(/\./g, '').replace(',', '.'))
                    : parseFloat(systemRecord.valor);

                const userValor = typeof userRecord.valor === 'string'
                    ? parseFloat(userRecord.valor.replace(/\./g, '').replace(',', '.'))
                    : parseFloat(userRecord.valor);

                // Allow for small rounding differences (0.01)
                const sameValor = Math.abs(sysValor - userValor) < 0.01;

                return sameDate && sameTipo && samePontoExtra && sameValor;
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

        if (!resolutions || !Array.isArray(resolutions) || resolutions.length === 0) {
            return res.status(400).json({
                error: "Invalid or empty resolutions array"
            });
        }

        // Counters for operations performed
        const result = {
            created: 0,
            updated: 0,
            ignored: 0
        };

        // Process each resolution
        for (const resolution of resolutions) {
            const { id, resolution: action } = resolution;

            // Parse the ID to determine the type of discrepancy
            const [type, ...idParts] = id.split('_');
            
            if (type === 'system' && action === 'create_user') {
                // Create user record from system record
                const systemId = idParts.join('_');
                const systemRecord = await prisma.registro_caixa_ponto_extra.findUnique({
                    where: { id: systemId },
                    include: {
                        pontoExtra: true,
                        tipoPagamento: true,
                        categoriaPagamento: true
                    }
                });

                if (systemRecord) {
                    // Create a new user record based on the system record
                    await prisma.registro_caixa_ponto_extra.create({
                        data: {
                            ponto_extra_id: systemRecord.ponto_extra_id,
                            tipo_pagamento_id: systemRecord.tipo_pagamento_id,
                            categoria_pagamento_id: systemRecord.categoria_pagamento_id,
                            data: systemRecord.data,
                            descricao: systemRecord.descricao,
                            valor: systemRecord.valor,
                            user_id: req.userId, // Use the current user's ID
                            sistema: false // This is a user record
                        }
                    });

                    result.created++;
                }
            } else if (type === 'user' && action === 'create_system') {
                // Create system record from user record
                const userId = idParts.join('_');
                const userRecord = await prisma.registro_caixa_ponto_extra.findUnique({
                    where: { id: userId },
                    include: {
                        pontoExtra: true,
                        tipoPagamento: true,
                        categoriaPagamento: true
                    }
                });

                if (userRecord) {
                    // Create a new system record based on the user record
                    await prisma.registro_caixa_ponto_extra.create({
                        data: {
                            ponto_extra_id: userRecord.ponto_extra_id,
                            tipo_pagamento_id: userRecord.tipo_pagamento_id,
                            categoria_pagamento_id: userRecord.categoria_pagamento_id,
                            data: userRecord.data,
                            descricao: userRecord.descricao,
                            valor: userRecord.valor,
                            user_id: req.userId, // Use the current user's ID
                            sistema: true // This is a system record
                        }
                    });

                    result.created++;
                }
            } else if (type === 'diff' && (action === 'update_user' || action === 'update_system')) {
                // Handle value difference
                const [userRecordId, systemRecordId] = idParts;
                
                if (action === 'update_user') {
                    // Update user record to match system record
                    const systemRecord = await prisma.registro_caixa_ponto_extra.findUnique({
                        where: { id: systemRecordId }
                    });
                    
                    if (systemRecord) {
                        await prisma.registro_caixa_ponto_extra.update({
                            where: { id: userRecordId },
                            data: {
                                valor: systemRecord.valor,
                                descricao: systemRecord.descricao,
                                tipo_pagamento_id: systemRecord.tipo_pagamento_id,
                                categoria_pagamento_id: systemRecord.categoria_pagamento_id
                            }
                        });
                        
                        result.updated++;
                    }
                } else if (action === 'update_system') {
                    // Update system record to match user record
                    const userRecord = await prisma.registro_caixa_ponto_extra.findUnique({
                        where: { id: userRecordId }
                    });
                    
                    if (userRecord) {
                        await prisma.registro_caixa_ponto_extra.update({
                            where: { id: systemRecordId },
                            data: {
                                valor: userRecord.valor,
                                descricao: userRecord.descricao,
                                tipo_pagamento_id: userRecord.tipo_pagamento_id,
                                categoria_pagamento_id: userRecord.categoria_pagamento_id
                            }
                        });
                        
                        result.updated++;
                    }
                }
            } else if (action === 'ignore') {
                // Just count ignored resolutions
                result.ignored++;
            }
        }

        return res.status(200).json(result);
    } catch (error) {
        console.error('Error resolving discrepancies:', error);
        next(error);
    }
};




