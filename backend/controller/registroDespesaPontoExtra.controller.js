import prisma from "../db/db.js";
import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { centsToMoney, stringToCentsBRL } from "../services/moneyToCents.service.js";
import { updateMetasValorRealizadoForLoja } from "./meta.controller.js";

// Helper functions for Cloudinary operations
export const uploadToCloudinary = async (file) => {
    try {
        const result = await cloudinary.uploader.upload(file.path, {
            folder: 'comprovantes',
            resource_type: 'image'
        });
        return result;
    } catch (error) {
        console.error('Error uploading to Cloudinary:', error);
        throw new Error('Failed to upload file to Cloudinary');
    }
};

export const deleteFromCloudinary = async (publicId) => {
    try {
        const result = await cloudinary.uploader.destroy(publicId);
        return result;
    } catch (error) {
        console.error('Error deleting from Cloudinary:', error);
        throw new Error('Failed to delete file from Cloudinary');
    }
};

// Configure multer for temporary storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const tempDir = path.join(process.cwd(), 'temp');
        if (!fs.existsSync(tempDir)) {
            fs.mkdirSync(tempDir, { recursive: true });
        }
        cb(null, tempDir);
    },
    filename: function (req, file, cb) {
        const uniqueFilename = `${uuidv4()}${path.extname(file.originalname)}`;
        cb(null, uniqueFilename);
    }
});

export const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (req, file, cb) => {
        // Accept only images
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed!'), false);
        }
    }
});

// Get a single registro despesa ponto extra
export const getRegistroDespesaPontoExtrabyId = async (req, res, next) => {
    try {
        const { id } = req.body;

        if (!id) {
            return res.status(400).json({ error: "ID is required" });
        }

        const registro = await prisma.registro_despesa_ponto_extra.findUnique({
            where: { id },
            include: {
                tipoDespesa: true,
                categoriaDespesa: true,
                loja: true,
                pontosExtras: true,
                usuario: {
                    omit: {
                        password: true
                    }
                }
            }
        });

        if (!registro) {
            return res.status(404).json({ error: "Registro not found" });
        }

        registro.valor = centsToMoney(registro.valor);

        return res.status(200).json(registro);
    } catch (error) {
        next(error);
    }
};

// Create registro despesa ponto extra with comprovante
export const createRegistroDespesaPontoExtra = async (req, res, next) => {
    try {
        const {
            descricao,
            data,
            tipo_despesa_id,
            categoria_despesa_id,
            loja_id,
            ponto_extra_id,
            userId: user_id
        } = req.body;

        // Validate required fields
        if (!tipo_despesa_id || !categoria_despesa_id || !loja_id || !ponto_extra_id || !user_id) {
            return res.status(400).json({
                error: "Missing required fields: tipo_despesa_id, categoria_despesa_id, loja_id, ponto_extra_id, and userId are required"
            });
        }

        let { valor } = req.body;

        if (!valor) {
            return res.status(400).json({ error: "Missing required field: valor" });
        }

        let comprovante = null;

        let dataRegistro = new Date(`${data}T00:00:00-03:00`);

        if (typeof valor !== "string") {
            valor = valor.toString();
        }

        if (typeof valor === "string") {
            valor = stringToCentsBRL(valor);
        }

        // Upload file to Cloudinary if provided
        if (req.file) {
            const cloudinaryResult = await uploadToCloudinary(req.file);
            comprovante = cloudinaryResult.public_id; // Store the public_id

            // Delete temp file
            fs.unlinkSync(req.file.path);
        }

        const newRegistro = await prisma.registro_despesa_ponto_extra.create({
            data: {
                descricao,
                valor: valor,
                data: dataRegistro,
                usuario: { connect: { id: user_id } },
                loja: { connect: { id: loja_id } },
                categoriaDespesa: { connect: { id: categoria_despesa_id } },
                tipoDespesa: { connect: { id: tipo_despesa_id } },
                pontosExtras: { connect: { id: ponto_extra_id } },
                comprovante
            }
        });

        // Update metas valor_realizado for affected loja
        await updateMetasValorRealizadoForLoja(loja_id, dataRegistro);

        return res.status(201).json(newRegistro);
    } catch (error) {
        next(error);
    }
};

// Update registro despesa ponto extra with comprovante
export const updateRegistroDespesaPontoExtra = async (req, res, next) => {
    try {
        const {
            id,
            descricao,
            data,
            tipo_despesa_id,
            categoria_despesa_id,
            loja_id,
            ponto_extra_id,
            userId: user_id
        } = req.body;

        if (!id) {
            return res.status(400).json({ error: "ID is required" });
        }

        let { valor } = req.body;

        let dataRegistro = data ? new Date(`${data}T00:00:00-03:00`) : undefined;
        let lojaUpdate = {}
        let categoriaDespesaUpdate = {}
        let tipoDespesaUpdate = {}
        let usuarioUpdate = {}
        let pontoExtraUpdate = {}

        if (loja_id) {
            lojaUpdate = { connect: { id: loja_id } }
        }

        if (categoria_despesa_id) {
            categoriaDespesaUpdate = { connect: { id: categoria_despesa_id } }
        }

        if (tipo_despesa_id) {
            tipoDespesaUpdate = { connect: { id: tipo_despesa_id } }
        }

        if (user_id) {
            usuarioUpdate = { connect: { id: user_id } }
        }

        if (ponto_extra_id) {
            pontoExtraUpdate = { connect: { id: ponto_extra_id } }
        }

        if (valor !== undefined) {
            if (typeof valor !== "string") {
                valor = valor.toString();
            }

            if (typeof valor === "string") {
                valor = stringToCentsBRL(valor);
            }
        }

        // Get existing record to check if we need to delete an old comprovante
        const existingRegistro = await prisma.registro_despesa_ponto_extra.findUnique({
            where: { id }
        });

        if (!existingRegistro) {
            return res.status(404).json({ error: "Registro not found" });
        }

        let comprovante = existingRegistro.comprovante;

        // If a new file is uploaded, delete the old one and upload the new one
        if (req.file) {
            // Delete old file if exists
            if (existingRegistro.comprovante) {
                await deleteFromCloudinary(existingRegistro.comprovante);
            }

            // Upload new file
            const cloudinaryResult = await uploadToCloudinary(req.file);
            comprovante = cloudinaryResult.public_id;

            // Delete temp file
            fs.unlinkSync(req.file.path);
        }

        const updatedRegistro = await prisma.registro_despesa_ponto_extra.update({
            where: { id },
            data: {
                data: dataRegistro || existingRegistro.data,
                descricao: descricao || existingRegistro.descricao,
                valor: valor || existingRegistro.valor,
                usuario: usuarioUpdate,
                loja: lojaUpdate,
                categoriaDespesa: categoriaDespesaUpdate,
                tipoDespesa: tipoDespesaUpdate,
                pontosExtras: pontoExtraUpdate,
                comprovante: comprovante || existingRegistro.comprovante
            }
        });

        // Update metas valor_realizado for affected loja  
        const finalLojaId = loja_id || existingRegistro.loja_id;
        const finalData = dataRegistro || existingRegistro.data;
        await updateMetasValorRealizadoForLoja(finalLojaId, finalData);

        updatedRegistro.valor = centsToMoney(updatedRegistro.valor);
        return res.status(200).json(updatedRegistro);
    } catch (error) {
        next(error);
    }
};

// Delete registro despesa ponto extra and its comprovante
export const deleteRegistroDespesaPontoExtra = async (req, res, next) => {
    try {
        const { id } = req.body;

        if (!id) {
            return res.status(400).json({ error: "ID is required" });
        }

        // Get existing record to check if we need to delete a comprovante
        const existingRegistro = await prisma.registro_despesa_ponto_extra.findUnique({
            where: { id }
        });

        if (!existingRegistro) {
            return res.status(404).json({ error: "Registro not found" });
        }

        // Delete file from Cloudinary if exists
        if (existingRegistro.comprovante) {
            await deleteFromCloudinary(existingRegistro.comprovante);
        }

        // Delete the record
        await prisma.registro_despesa_ponto_extra.delete({
            where: { id }
        });

        // Update metas valor_realizado for affected loja
        await updateMetasValorRealizadoForLoja(existingRegistro.loja_id, existingRegistro.data);

        return res.status(200).json({ message: "Registro deleted" });
    } catch (error) {
        next(error);
    }
};

// Get comprovante URL
export const getComprovantePontoExtraUrl = async (req, res, next) => {
    try {
        const { publicId } = req.body;

        if (!publicId) {
            return res.status(400).json({ error: "Public ID is required" });
        }

        // Generate a signed URL with Cloudinary
        const url = cloudinary.url(publicId, {
            secure: true,
            resource_type: 'image'
        });

        return res.status(200).json({ url });
    } catch (error) {
        next(error);
    }
};

// Create multiple registros despesa ponto extra
export const createManyRegistroDespesaPontoExtra = async (req, res, next) => {
    try {
        const registros = req.body;

        if (!registros || !Array.isArray(registros) || registros.length === 0) {
            return res.status(400).json({ error: "Invalid input: registros must be a non-empty array" });
        }

        const registrosToCreate = registros.map(registro => {
            const {
                loja_id,
                categoria_despesa_id,
                tipo_despesa_id,
                ponto_extra_id,
                data,
                descricao,
                userId: user_id
            } = registro;

            // Validate required fields
            if (!tipo_despesa_id || !categoria_despesa_id || !loja_id || !ponto_extra_id || !user_id) {
                throw new Error("Missing required fields in one of the records");
            }

            let { valor } = registro;

            if (!valor) {
                throw new Error("Missing valor in one of the records");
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

            // Return the data object for Prisma
            return {
                data: dataRegistro,
                descricao: descricao,
                valor: valor,
                usuario: { connect: { id: user_id } },
                loja: { connect: { id: loja_id } },
                categoriaDespesa: { connect: { id: categoria_despesa_id } },
                tipoDespesa: { connect: { id: tipo_despesa_id } },
                pontosExtras: { connect: { id: ponto_extra_id } }
            };
        });

        // Use Prisma's transaction to insert multiple records
        const createdRegistros = await prisma.$transaction(
            registrosToCreate.map(registroData =>
                prisma.registro_despesa_ponto_extra.create({ data: registroData })
            )
        );

        return res.status(201).json(createdRegistros);
    } catch (error) {
        console.error("Error creating many registro despesa ponto extra:", error);
        next(error);
    }
};

// Update multiple registros despesa ponto extra
export const updateManyRegistroDespesaPontoExtra = async (req, res, next) => {
    try {
        const registros = req.body;

        if (!registros || !Array.isArray(registros) || registros.length === 0) {
            return res.status(400).json({ error: "Invalid input: registros must be a non-empty array" });
        }

        const updatedRegistros = await prisma.$transaction(
            registros.map(registro => {
                const {
                    id,
                    loja_id,
                    categoria_despesa_id,
                    tipo_despesa_id,
                    ponto_extra_id,
                    data,
                    descricao,
                    userId: user_id
                } = registro;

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

                // Prepare update data
                const updateData = {
                    ...(dataRegistro && { data: dataRegistro }),
                    ...(descricao !== undefined && { descricao }),
                    ...(valor !== undefined && { valor }),
                };

                // Add relation connects only if they exist
                if (loja_id) updateData.loja = { connect: { id: loja_id } };
                if (categoria_despesa_id) updateData.categoriaDespesa = { connect: { id: categoria_despesa_id } };
                if (tipo_despesa_id) updateData.tipoDespesa = { connect: { id: tipo_despesa_id } };
                if (ponto_extra_id) updateData.pontosExtras = { connect: { id: ponto_extra_id } };
                if (user_id) updateData.usuario = { connect: { id: user_id } };

                // Return the Prisma update operation
                return prisma.registro_despesa_ponto_extra.update({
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
        console.error("Error updating many registro despesa ponto extra:", error);
        next(error);
    }
};

// Delete multiple registros despesa ponto extra
export const deleteManyRegistroDespesaPontoExtra = async (req, res, next) => {
    try {
        const { ids } = req.body;

        if (!Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ error: "Invalid or empty ids array" });
        }

        // First, get all registros to check for comprovantes
        const registros = await prisma.registro_despesa_ponto_extra.findMany({
            where: {
                id: { in: ids }
            },
            select: {
                id: true,
                comprovante: true
            }
        });

        // Delete comprovantes from Cloudinary if they exist
        for (const registro of registros) {
            if (registro.comprovante) {
                await deleteFromCloudinary(registro.comprovante);
            }
        }

        // Delete all registros
        const deletedCount = await prisma.registro_despesa_ponto_extra.deleteMany({
            where: {
                id: { in: ids }
            }
        });

        return res.status(200).json({
            message: `${deletedCount.count} registros deleted`,
            count: deletedCount.count
        });
    } catch (error) {
        console.error("Error deleting many registro despesa ponto extra:", error);
        next(error);
    }
};

// Get all registros despesa ponto extra with filters
export const getAllRegistroDespesaPontoExtra = async (req, res, next) => {
    try {
        // Get filter parameters from request body
        const {
            ponto_extra_id,
            loja_id,
            data_inicio,
            data_fim,
            tipo_despesa_id,
            categoria_despesa_id,
            user_id
        } = req.body || {};

        // Build where clause
        const whereClause = {};

        // Filter by ponto_extra if specified
        if (ponto_extra_id) {
            whereClause.ponto_extra_id = ponto_extra_id;
        }

        // Filter by loja if specified
        if (loja_id) {
            whereClause.loja_id = loja_id;
        }

        // Filter by tipo_despesa if specified
        if (tipo_despesa_id) {
            whereClause.tipo_despesa_id = tipo_despesa_id;
        }

        // Filter by categoria_despesa if specified
        if (categoria_despesa_id) {
            whereClause.categoria_despesa_id = categoria_despesa_id;
        }

        // Filter by user if specified
        if (user_id) {
            whereClause.user_id = user_id;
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

        const registros = await prisma.registro_despesa_ponto_extra.findMany({
            where: whereClause,
            include: {
                tipoDespesa: true,
                categoriaDespesa: true,
                loja: true,
                pontosExtras: true,
                usuario: {
                   omit:{
                    password: true,
                   }
                }
            },
            orderBy: {
                data: 'desc' // Most recent first
            }
        });

        if (!registros || registros.length === 0) {
            return res.status(200).json([]);
        }

        registros.forEach(registro => {
            registro.valor = centsToMoney(registro.valor);
        });

        return res.status(200).json(registros);
    } catch (error) {
        next(error);
    }
};

// Get registros despesa ponto extra by ponto extra
export const getRegistroDespesaPontoExtraByPontoExtra = async (req, res, next) => {
    try {
        const { ponto_extra_id } = req.body;

        if (!ponto_extra_id) {
            return res.status(400).json({ error: "ponto_extra_id is required" });
        }

        const registros = await prisma.registro_despesa_ponto_extra.findMany({
            where: {
                ponto_extra_id: ponto_extra_id
            },
            include: {
                tipoDespesa: true,
                categoriaDespesa: true,
                loja: true,
                pontosExtras: true,
                usuario: {
                   omit:{
                    password: true,
                   }
                }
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

// Get registros despesa ponto extra by loja
export const getRegistroDespesaPontoExtraByLoja = async (req, res, next) => {
    try {
        const { loja_id } = req.body;

        if (!loja_id) {
            return res.status(400).json({ error: "loja_id is required" });
        }

        const registros = await prisma.registro_despesa_ponto_extra.findMany({
            where: {
                loja_id: loja_id
            },
            include: {
                tipoDespesa: true,
                categoriaDespesa: true,
                loja: true,
                pontosExtras: true,
                usuario: {
                   omit:{
                    password: true,
                   }
                }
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

// Get registros despesa ponto extra by user
export const getRegistroDespesaPontoExtraByUser = async (req, res, next) => {
    try {
        const { user_id } = req.body;

        if (!user_id) {
            return res.status(400).json({ error: "user_id is required" });
        }

        const registros = await prisma.registro_despesa_ponto_extra.findMany({
            where: {
                user_id: user_id
            },
            include: {
                tipoDespesa: true,
                categoriaDespesa: true,
                loja: true,
                pontosExtras: true,
                usuario: {
                   omit:{
                    password: true,
                   }
                }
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

// Get total despesas by ponto extra
export const getTotalDespesasByPontoExtra = async (req, res, next) => {
    try {
        const { ponto_extra_id } = req.body;

        if (!ponto_extra_id) {
            return res.status(400).json({ error: "ponto_extra_id is required" });
        }

        const result = await prisma.registro_despesa_ponto_extra.aggregate({
            where: {
                ponto_extra_id: ponto_extra_id
            },
            _sum: {
                valor: true
            }
        });

        const totalDespesas = result._sum.valor || 0;

        return res.status(200).json({
            ponto_extra_id,
            totalDespesas: centsToMoney(totalDespesas)
        });
    } catch (error) {
        next(error);
    }
};

// Get despesas summary by ponto extra (grouped by categoria)
export const getDespesasSummaryByPontoExtra = async (req, res, next) => {
    try {
        const { ponto_extra_id } = req.body;

        if (!ponto_extra_id) {
            return res.status(400).json({ error: "ponto_extra_id is required" });
        }

        // Get all despesas for this ponto extra
        const despesas = await prisma.registro_despesa_ponto_extra.findMany({
            where: {
                ponto_extra_id: ponto_extra_id
            },
            include: {
                categoriaDespesa: true
            }
        });

        // Group by categoria and sum valores
        const summary = {};

        despesas.forEach(despesa => {
            const categoriaId = despesa.categoria_despesa_id;
            const categoriaNome = despesa.categoriaDespesa.nome;

            if (!summary[categoriaId]) {
                summary[categoriaId] = {
                    id: categoriaId,
                    nome: categoriaNome,
                    total: 0
                };
            }

            summary[categoriaId].total += despesa.valor;
        });

        // Convert to array and format values
        const result = Object.values(summary).map(item => ({
            ...item,
            total: centsToMoney(item.total)
        }));

        return res.status(200).json({
            ponto_extra_id,
            summary: result
        });
    } catch (error) {
        next(error);
    }
};


