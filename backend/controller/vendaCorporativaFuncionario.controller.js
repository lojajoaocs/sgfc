import prisma from "../db/db.js";

/**
 * Get a specific VendaCorporativaFuncionario by ID
 */
export const getVendaCorporativaFuncionario = async (req, res, next) => {
    const { id } = req.body;
    try {
        const vendaCorporativaFuncionario = await prisma.vendaCorporativaFuncionario.findUnique({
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
                vendaCorporativa: true,
                funcao: true
            }
        });
        
        if (!vendaCorporativaFuncionario) {
            return res.status(404).json({ error: "VendaCorporativaFuncionario not found" });
        }
        
        res.status(200).json(vendaCorporativaFuncionario);
    } catch (error) {
        next(error);
    }
};

/**
 * Create a new VendaCorporativaFuncionario (associate a user with a venda direta and function)
 */
export const createVendaCorporativaFuncionario = async (req, res, next) => {
    try {
        const { user_id, venda_direta_id, funcao_id } = req.body;
        
        // Create the new association
        const newVendaCorporativaFuncionario = await prisma.vendaCorporativaFuncionario.create({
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
                vendaCorporativa: true,
                funcao: true
            }
        });

        return res.status(201).json(newVendaCorporativaFuncionario);
    } catch (error) {
        next(error);
    }
};

/**
 * Delete a VendaCorporativaFuncionario by ID
 */
export const deleteVendaCorporativaFuncionario = async (req, res, next) => {
    try {
        const { id } = req.body;
        
        const vendaCorporativaFuncionario = await prisma.vendaCorporativaFuncionario.delete({
            where: {
                id: id
            }
        });
        
        if (!vendaCorporativaFuncionario) {
            return res.status(404).json({ error: "VendaCorporativaFuncionario not found" });
        }

        return res.status(200).json({ message: "Association deleted successfully" });
    } catch (error) {
        next(error);
    }
};

/**
 * Update a VendaCorporativaFuncionario (change function)
 */
export const updateVendaCorporativaFuncionario = async (req, res, next) => {
    try {
        const { id, funcao_id } = req.body;
        
        // Find the VendaCorporativaFuncionario to ensure it exists
        const existingVendaCorporativaFuncionario = await prisma.vendaCorporativaFuncionario.findUnique({
            where: {
                id: id
            }
        });
        
        if (!existingVendaCorporativaFuncionario) {
            return res.status(404).json({ error: "VendaCorporativaFuncionario not found" });
        }
        
        // Update the VendaCorporativaFuncionario
        const updatedVendaCorporativaFuncionario = await prisma.vendaCorporativaFuncionario.update({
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
                vendaCorporativa: true,
                funcao: true
            }
        });
        
        return res.status(200).json(updatedVendaCorporativaFuncionario);
    } catch (error) {
        next(error);
    }
};

/**
 * Get all VendaCorporativaFuncionario records
 */
export const getAllVendaCorporativaFuncionario = async (req, res, next) => {
    try {
        const vendaCorporativaFuncionarios = await prisma.vendaCorporativaFuncionario.findMany({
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
                vendaCorporativa: true,
                funcao: true
            }
        });
        
        if (vendaCorporativaFuncionarios.length === 0) {
            return res.status(200).json([]);
        }
        
        res.status(200).json(vendaCorporativaFuncionarios);
    } catch (error) {
        next(error);
    }
};

/**
 * Get all VendaCorporativaFuncionario records for a specific user
 */
export const getVendaCorporativaFuncionariosByUser = async (req, res, next) => {
    try {
        const { user_id } = req.body;
        
        const vendaCorporativaFuncionarios = await prisma.vendaCorporativaFuncionario.findMany({
            where: {
                user_id: user_id
            },
            include: {
                vendaCorporativa: true,
                funcao: true
            }
        });
        
        res.status(200).json(vendaCorporativaFuncionarios);
    } catch (error) {
        next(error);
    }
};

/**
 * Get all VendaCorporativaFuncionario records for a specific venda direta
 */
export const getVendaCorporativaFuncionariosByVendaCorporativa = async (req, res, next) => {
    try {
        const { venda_direta_id } = req.body;
        
        const vendaCorporativaFuncionarios = await prisma.vendaCorporativaFuncionario.findMany({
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
        
        res.status(200).json(vendaCorporativaFuncionarios);
    } catch (error) {
        next(error);
    }
};

/**
 * Delete all VendaCorporativaFuncionario records for a specific venda direta
 */
export const deleteAllVendaCorporativaFuncionariosByVendaCorporativa = async (req, res, next) => {
    try {
        const { venda_direta_id } = req.body;
        
        const deletedCount = await prisma.vendaCorporativaFuncionario.deleteMany({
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
 * Delete a specific VendaCorporativaFuncionario by user_id and venda_direta_id
 */
export const deleteVendaCorporativaFuncionarioByIds = async (req, res, next) => {
    try {
        const { user_id, venda_direta_id } = req.body;
        
        const vendaCorporativaFuncionario = await prisma.vendaCorporativaFuncionario.findFirst({
            where: {
                user_id: user_id,
                venda_direta_id: venda_direta_id
            }
        });
        
        if (!vendaCorporativaFuncionario) {
            return res.status(404).json({ error: "Association not found" });
        }
        
        await prisma.vendaCorporativaFuncionario.delete({
            where: {
                id: vendaCorporativaFuncionario.id
            }
        });
        
        return res.status(200).json({ message: "Association deleted successfully" });
    } catch (error) {
        next(error);
    }
};
