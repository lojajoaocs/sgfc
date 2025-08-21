import prisma from "../db/db.js";

/**
 * Get a specific LojaFuncionario by ID
 */
export const getLojaFuncionario = async (req, res, next) => {
    const { id } = req.body;
    try {
        const lojaFuncionario = await prisma.lojaFuncionario.findUnique({
            where: {
                id: id
            },
            include: {
                usuario: {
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
                loja: true,
                funcao: true
            }
        });
        
        if (!lojaFuncionario) {
            return res.status(404).json({ error: "LojaFuncionario not found" });
        }
        
        res.status(200).json(lojaFuncionario);
    } catch (error) {
        next(error);
    }
};

/**
 * Create a new LojaFuncionario (associate a user with a loja and function)
 */
export const createLojaFuncionario = async (req, res, next) => {
    try {
        const { user_id, loja_id, funcao_id } = req.body;
        
        // Check if the association already exists
        const existingAssociation = await prisma.lojaFuncionario.findFirst({
            where: {
                user_id: user_id,
                loja_id: loja_id
            }
        });
        
        if (existingAssociation) {
            return res.status(409).json({ 
                error: "This user is already associated with this loja",
                lojaFuncionario: existingAssociation
            });
        }
        
        // Create the new association
        const newLojaFuncionario = await prisma.lojaFuncionario.create({
            data: {
                user_id: user_id,
                loja_id: loja_id,
                funcao_id: funcao_id
            },
            include: {
                usuario: {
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
                loja: true,
                funcao: true
            }
        });

        return res.status(201).json(newLojaFuncionario);
    } catch (error) {
        next(error);
    }
};

/**
 * Delete a LojaFuncionario by ID
 */
export const deleteLojaFuncionario = async (req, res, next) => {
    try {
        const { id } = req.body;
        
        const lojaFuncionario = await prisma.lojaFuncionario.delete({
            where: {
                id: id
            }
        });
        
        if (!lojaFuncionario) {
            return res.status(404).json({ error: "LojaFuncionario not found" });
        }

        return res.status(200).json({ message: "Association deleted successfully" });
    } catch (error) {
        next(error);
    }
};

/**
 * Update a LojaFuncionario (change function)
 */
export const updateLojaFuncionario = async (req, res, next) => {
    try {
        const { id, funcao_id } = req.body;
        
        // Find the LojaFuncionario to ensure it exists
        const existingLojaFuncionario = await prisma.lojaFuncionario.findUnique({
            where: {
                id: id
            }
        });
        
        if (!existingLojaFuncionario) {
            return res.status(404).json({ error: "LojaFuncionario not found" });
        }
        
        // Update the LojaFuncionario
        const updatedLojaFuncionario = await prisma.lojaFuncionario.update({
            where: {
                id: id
            },
            data: {
                funcao_id: funcao_id
            },
            include: {
                usuario: {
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
                loja: true,
                funcao: true
            }
        });
        
        return res.status(200).json(updatedLojaFuncionario);
    } catch (error) {
        next(error);
    }
};

/**
 * Get all LojaFuncionario records
 */
export const getAllLojaFuncionario = async (req, res, next) => {
    try {
        const lojaFuncionarios = await prisma.lojaFuncionario.findMany({
            include: {
                usuario: {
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
                loja: true,
                funcao: true
            }
        });
        
        if (lojaFuncionarios.length === 0) {
            return res.status(200).json([]);
        }
        
        res.status(200).json(lojaFuncionarios);
    } catch (error) {
        next(error);
    }
};

/**
 * Get all LojaFuncionario records for a specific user
 */
export const getLojaFuncionariosByUser = async (req, res, next) => {
    try {
        const { user_id } = req.body;
        
        const lojaFuncionarios = await prisma.lojaFuncionario.findMany({
            where: {
                user_id: user_id
            },
            include: {
                loja: true,
                funcao: true
            }
        });
        
        res.status(200).json(lojaFuncionarios);
    } catch (error) {
        next(error);
    }
};

/**
 * Get all LojaFuncionario records for a specific loja
 */
export const getLojaFuncionariosByLoja = async (req, res, next) => {
    try {
        const { loja_id } = req.body;
        
        const lojaFuncionarios = await prisma.lojaFuncionario.findMany({
            where: {
                loja_id: loja_id
            },
            include: {
                usuario: {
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
        
        res.status(200).json(lojaFuncionarios);
    } catch (error) {
        next(error);
    }
};

/**
 * Delete a specific LojaFuncionario by user_id and loja_id
 */
export const deleteLojaFuncionarioByIds = async (req, res, next) => {
    try {
        const { user_id, loja_id } = req.body;
        
        const lojaFuncionario = await prisma.lojaFuncionario.findFirst({
            where: {
                user_id: user_id,
                loja_id: loja_id
            }
        });
        
        if (!lojaFuncionario) {
            return res.status(404).json({ error: "Association not found" });
        }
        
        await prisma.lojaFuncionario.delete({
            where: {
                id: lojaFuncionario.id
            }
        });
        
        return res.status(200).json({ message: "Association deleted successfully" });
    } catch (error) {
        next(error);
    }
};
