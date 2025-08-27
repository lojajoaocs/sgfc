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

// Create registro despesa with comprovante
export const createRegistroDespesa = async (req, res, next) => {
    try {
        const { descricao, data, tipo_despesa_id, categoria_despesa_id, loja_id, userId:usuario_id } = req.body;

        let { valor } = req.body;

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

        const newRegistro = await prisma.registro_despesa.create({
            data: {
                descricao,
                valor: valor,
                data: dataRegistro,
                usuario: { connect: { id: usuario_id } },
                loja: { connect: { id: loja_id } },
                categoriaDespesa: { connect: { id: categoria_despesa_id } },
                tipoDespesa: { connect: { id: tipo_despesa_id } },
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

// Update registro despesa with comprovante
export const updateRegistroDespesa = async (req, res, next) => {
    try {
        const { id, descricao, data, tipo_despesa_id, categoria_despesa_id, loja_id, userId:usuario_id } = req.body;

        let { valor } = req.body;

        let dataRegistro = new Date(`${data}T00:00:00-03:00`);
        let lojaUpdate = {}
        let categoriaDespesaUpdate = {}
        let tipoDespesaUpdate = {}
        let usuarioUpdate = {}

        if (loja_id) {
            lojaUpdate = { connect: { id: loja_id } }
        }

        if (categoria_despesa_id) {
            categoriaDespesaUpdate = { connect: { id: categoria_despesa_id } }
        }

        if (tipo_despesa_id) {
            tipoDespesaUpdate = { connect: { id: tipo_despesa_id } }
        }

        if (usuario_id) {
            usuarioUpdate = { connect: { id: usuario_id } }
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
        const existingRegistro = await prisma.registro_despesa.findUnique({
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

        const updatedRegistro = await prisma.registro_despesa.update({
            where: { id },
            data: {
                data: dataRegistro || existingRegistro.data,
                descricao: descricao || existingRegistro.descricao,
                valor: valor || existingRegistro.valor,
                usuario: usuarioUpdate,
                loja: lojaUpdate,
                categoriaDespesa: categoriaDespesaUpdate,
                tipoDespesa: tipoDespesaUpdate,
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

// Delete registro despesa and its comprovante
export const deleteRegistroDespesa = async (req, res, next) => {
    try {
        const { id } = req.body;

        // Get existing record to check if we need to delete a comprovante
        const existingRegistro = await prisma.registro_despesa.findUnique({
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
        await prisma.registro_despesa.delete({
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
export const getComprovanteUrl = async (req, res, next) => {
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

// Create multiple registros despesa
export const createManyRegistroDespesa = async (req, res, next) => {
    try {
        const registros = req.body;

        if (!registros || !Array.isArray(registros) || registros.length === 0) {
            return res.status(400).json({ error: "Invalid input: registros must be a non-empty array" });
        }

        const registrosToCreate = registros.map(registro => {
            const { loja_id, categoria_despesa_id, tipo_despesa_id, data, descricao, userId: usuario_id } = registro;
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
                categoriaDespesa: { connect: { id: categoria_despesa_id } },
                tipoDespesa: { connect: { id: tipo_despesa_id } },
            };
        });

        // Use Prisma's createMany to insert multiple records
        const createdRegistros = await prisma.$transaction(
            registrosToCreate.map(registroData =>
                prisma.registro_despesa.create({ data: registroData })
            )
        );

        return res.status(201).json(createdRegistros);
    } catch (error) {
        next(error);
    }
};

// Update multiple registros despesa
export const updateManyRegistroDespesa = async (req, res, next) => {
    try {
        const registros = req.body;

        if (!registros || !Array.isArray(registros) || registros.length === 0) {
            return res.status(400).json({ error: "Invalid input: registros must be a non-empty array" });
        } 
        
        const updatedRegistros = await prisma.$transaction(
            registros.map(registro => {
                const { id, loja_id, categoria_despesa_id, tipo_despesa_id, data, descricao, userId: usuario_id } = registro;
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
                if (categoria_despesa_id) updateData.categoriaDespesa = { connect: { id: categoria_despesa_id } };
                if (tipo_despesa_id) updateData.tipoDespesa = { connect: { id: tipo_despesa_id } };
                if (usuario_id) updateData.usuario = { connect: { id: usuario_id } };

                // Return the Prisma update operation
                return prisma.registro_despesa.update({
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
        next(error);
    }
};

// Delete multiple registros despesa
export const deleteManyRegistroDespesa = async (req, res, next) => {
    try {
        const { ids } = req.body;

        if (!Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ error: "Invalid or empty ids array" });
        }

        // First, get all registros to check for comprovantes
        const registros = await prisma.registro_despesa.findMany({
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
        const deletedCount = await prisma.registro_despesa.deleteMany({
            where: {
                id: { in: ids }
            }
        });

        return res.status(200).json({
            message: `${deletedCount.count} registros deleted`,
            count: deletedCount.count
        });
    } catch (error) {
        next(error);
    }
};

// Get a single registro despesa
export const getRegistroDespesa = async (req, res, next) => {
    try {
        const { id } = req.body;

        const registro = await prisma.registro_despesa.findUnique({
            where: { id },
            include: {
                tipoDespesa: true,
                categoriaDespesa: true,
                loja: true,
                usuario: {
                    select: {
                        id: true,
                        username: true,
                        email: true,
                        fullName: true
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

// Get all registros despesa
export const getAllRegistroDespesa = async (req, res, next) => {
    try {
        const registros = await prisma.registro_despesa.findMany({
            include: {
                tipoDespesa: true,
                categoriaDespesa: true,
                loja: true,
                usuario: {
                    select: {
                        id: true,
                        username: true,
                        email: true,
                        fullName: true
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
