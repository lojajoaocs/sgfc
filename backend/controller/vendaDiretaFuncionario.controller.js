import prisma from "../db/db.js";

/**
 * Get a specific VendaDiretaFuncionario by ID
 */
export const getVendaDiretaFuncionario = async (req, res, next) => {
    const { id } = req.body;
    try {
        const vendaDiretaFuncionario = await prisma.vendaDiretaFuncionario.findUnique({
            where: {
                id: id
            },
            include: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        fullName: true,
                        email: true,
                        display_name: true,
                        profile_img: true,
                        ativo: true
                    }
                },
                vendaDireta: true,
                funcao: true
            }
        });
        
        if (!vendaDiretaFuncionario) {
            return res.status(404).json({ error: "VendaDiretaFuncionario not found" });
        }
        
        res.status(200).json(vendaDiretaFuncionario);
    } catch (error) {
        next(error);
    }
};

/**
 * Create a new VendaDiretaFuncionario (associate a user with a venda direta and function)
 */
export const createVendaDiretaFuncionario = async (req, res, next) => {
    try {
        const { user_id, venda_direta_id, funcao_id } = req.body;
        
        // Create the new association
        const newVendaDiretaFuncionario = await prisma.vendaDiretaFuncionario.create({
            data: {
                user_id: user_id,
                venda_direta_id: venda_direta_id,
                funcao_id: funcao_id
            },
            include: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        fullName: true,
                        email: true,
                        display_name: true,
                        profile_img: true,
                        ativo: true
                    }
                },
                vendaDireta: true,
                funcao: true
            }
        });

        return res.status(201).json(newVendaDiretaFuncionario);
    } catch (error) {
        next(error);
    }
};

/**
 * Delete a VendaDiretaFuncionario by ID
 */
export const deleteVendaDiretaFuncionario = async (req, res, next) => {
    try {
        const { id } = req.body;
        
        const vendaDiretaFuncionario = await prisma.vendaDiretaFuncionario.delete({
            where: {
                id: id
            }
        });
        
        if (!vendaDiretaFuncionario) {
            return res.status(404).json({ error: "VendaDiretaFuncionario not found" });
        }

        return res.status(200).json({ message: "Association deleted successfully" });
    } catch (error) {
        next(error);
    }
};

/**
 * Update a VendaDiretaFuncionario (change function)
 */
export const updateVendaDiretaFuncionario = async (req, res, next) => {
    try {
        const { id, funcao_id } = req.body;
        
        // Find the VendaDiretaFuncionario to ensure it exists
        const existingVendaDiretaFuncionario = await prisma.vendaDiretaFuncionario.findUnique({
            where: {
                id: id
            }
        });
        
        if (!existingVendaDiretaFuncionario) {
            return res.status(404).json({ error: "VendaDiretaFuncionario not found" });
        }
        
        // Update the VendaDiretaFuncionario
        const updatedVendaDiretaFuncionario = await prisma.vendaDiretaFuncionario.update({
            where: {
                id: id
            },
            data: {
                funcao_id: funcao_id
            },
            include: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        fullName: true,
                        email: true,
                        display_name: true,
                        profile_img: true,
                        ativo: true
                    }
                },
                vendaDireta: true,
                funcao: true
            }
        });
        
        return res.status(200).json(updatedVendaDiretaFuncionario);
    } catch (error) {
        next(error);
    }
};

/**
 * Get all VendaDiretaFuncionario records
 */
export const getAllVendaDiretaFuncionario = async (req, res, next) => {
    try {
        const vendaDiretaFuncionarios = await prisma.vendaDiretaFuncionario.findMany({
            include: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        fullName: true,
                        email: true,
                        display_name: true,
                        profile_img: true,
                        ativo: true
                    }
                },
                vendaDireta: true,
                funcao: true
            }
        });
        
        if (vendaDiretaFuncionarios.length === 0) {
            return res.status(200).json([]);
        }
        
        res.status(200).json(vendaDiretaFuncionarios);
    } catch (error) {
        next(error);
    }
};

/**
 * Get all VendaDiretaFuncionario records for a specific user
 */
export const getVendaDiretaFuncionariosByUser = async (req, res, next) => {
    try {
        const { user_id } = req.body;
        
        const vendaDiretaFuncionarios = await prisma.vendaDiretaFuncionario.findMany({
            where: {
                user_id: user_id
            },
            include: {
                vendaDireta: true,
                funcao: true
            }
        });
        
        res.status(200).json(vendaDiretaFuncionarios);
    } catch (error) {
        next(error);
    }
};

/**
 * Get all VendaDiretaFuncionario records for a specific venda direta
 */
export const getVendaDiretaFuncionariosByVendaDireta = async (req, res, next) => {
    try {
        const { venda_direta_id } = req.body;
        
        const vendaDiretaFuncionarios = await prisma.vendaDiretaFuncionario.findMany({
            where: {
                venda_direta_id: venda_direta_id
            },
            include: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        fullName: true,
                        email: true,
                        display_name: true,
                        profile_img: true,
                        ativo: true
                    }
                },
                funcao: true
            }
        });
        
        res.status(200).json(vendaDiretaFuncionarios);
    } catch (error) {
        next(error);
    }
};

/**
 * Delete all VendaDiretaFuncionario records for a specific venda direta
 */
export const deleteAllVendaDiretaFuncionariosByVendaDireta = async (req, res, next) => {
    try {
        const { venda_direta_id } = req.body;
        
        const deletedCount = await prisma.vendaDiretaFuncionario.deleteMany({
            where: {
                venda_direta_id: venda_direta_id
            }
        });
        
        return res.status(200).json({ 
            message: `Deleted ${deletedCount.count} associations for venda direta ${venda_direta_id}` 
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Delete a specific VendaDiretaFuncionario by user_id and venda_direta_id
 */
export const deleteVendaDiretaFuncionarioByIds = async (req, res, next) => {
    try {
        const { user_id, venda_direta_id } = req.body;
        
        const vendaDiretaFuncionario = await prisma.vendaDiretaFuncionario.findFirst({
            where: {
                user_id: user_id,
                venda_direta_id: venda_direta_id
            }
        });
        
        if (!vendaDiretaFuncionario) {
            return res.status(404).json({ error: "Association not found" });
        }
        
        await prisma.vendaDiretaFuncionario.delete({
            where: {
                id: vendaDiretaFuncionario.id
            }
        });
        
        return res.status(200).json({ message: "Association deleted successfully" });
    } catch (error) {
        next(error);
    }
};
