import prisma from "../db/db.js";

/**
 * Get a specific PontoExtraFuncionario by ID
 */
export const getPontoExtraFuncionario = async (req, res, next) => {
    const { id } = req.body;
    try {
        const pontoExtraFuncionario = await prisma.pontoExtraFuncionario.findUnique({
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
                pontoExtra: true,
                funcao: true
            }
        });
        
        if (!pontoExtraFuncionario) {
            return res.status(404).json({ error: "PontoExtraFuncionario not found" });
        }
        
        res.status(200).json(pontoExtraFuncionario);
    } catch (error) {
        next(error);
    }
};

/**
 * Create a new PontoExtraFuncionario (associate a user with a ponto extra and function)
 */
export const createPontoExtraFuncionario = async (req, res, next) => {
    try {
        const { user_id, ponto_extra_id, funcao_id } = req.body;
        
        // Create the new association
        const newPontoExtraFuncionario = await prisma.pontoExtraFuncionario.create({
            data: {
                user_id: user_id,
                ponto_extra_id: ponto_extra_id,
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
                pontoExtra: true,
                funcao: true
            }
        });

        return res.status(201).json(newPontoExtraFuncionario);
    } catch (error) {
        next(error);
    }
};

/**
 * Delete a PontoExtraFuncionario by ID
 */
export const deletePontoExtraFuncionario = async (req, res, next) => {
    try {
        const { id } = req.body;
        
        const pontoExtraFuncionario = await prisma.pontoExtraFuncionario.delete({
            where: {
                id: id
            }
        });
        
        if (!pontoExtraFuncionario) {
            return res.status(404).json({ error: "PontoExtraFuncionario not found" });
        }

        return res.status(200).json({ message: "Association deleted successfully" });
    } catch (error) {
        next(error);
    }
};

/**
 * Update a PontoExtraFuncionario (change function)
 */
export const updatePontoExtraFuncionario = async (req, res, next) => {
    try {
        const { id, funcao_id } = req.body;
        
        // Find the PontoExtraFuncionario to ensure it exists
        const existingPontoExtraFuncionario = await prisma.pontoExtraFuncionario.findUnique({
            where: {
                id: id
            }
        });
        
        if (!existingPontoExtraFuncionario) {
            return res.status(404).json({ error: "PontoExtraFuncionario not found" });
        }
        
        // Update the PontoExtraFuncionario
        const updatedPontoExtraFuncionario = await prisma.pontoExtraFuncionario.update({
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
                pontoExtra: true,
                funcao: true
            }
        });
        
        return res.status(200).json(updatedPontoExtraFuncionario);
    } catch (error) {
        next(error);
    }
};

/**
 * Get all PontoExtraFuncionario records
 */
export const getAllPontoExtraFuncionario = async (req, res, next) => {
    try {
        const pontoExtraFuncionarios = await prisma.pontoExtraFuncionario.findMany({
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
                pontoExtra: true,
                funcao: true
            }
        });
        
        if (pontoExtraFuncionarios.length === 0) {
            return res.status(200).json([]);
        }
        
        res.status(200).json(pontoExtraFuncionarios);
    } catch (error) {
        next(error);
    }
};

/**
 * Get all PontoExtraFuncionario records for a specific user
 */
export const getPontoExtraFuncionariosByUser = async (req, res, next) => {
    try {
        const { user_id } = req.body;
        
        const pontoExtraFuncionarios = await prisma.pontoExtraFuncionario.findMany({
            where: {
                user_id: user_id
            },
            include: {
                pontoExtra: true,
                funcao: true
            }
        });
        
        res.status(200).json(pontoExtraFuncionarios);
    } catch (error) {
        next(error);
    }
};

/**
 * Get all PontoExtraFuncionario records for a specific ponto extra
 */
export const getPontoExtraFuncionariosByPontoExtra = async (req, res, next) => {
    try {
        const { ponto_extra_id } = req.body;
        
        const pontoExtraFuncionarios = await prisma.pontoExtraFuncionario.findMany({
            where: {
                ponto_extra_id: ponto_extra_id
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
        
        res.status(200).json(pontoExtraFuncionarios);
    } catch (error) {
        next(error);
    }
};

/**
 * Delete all PontoExtraFuncionario records for a specific ponto extra
 */
export const deleteAllPontoExtraFuncionariosByPontoExtra = async (req, res, next) => {
    try {
        const { ponto_extra_id } = req.body;
        
        const deletedCount = await prisma.pontoExtraFuncionario.deleteMany({
            where: {
                ponto_extra_id: ponto_extra_id
            }
        });
        
        return res.status(200).json({ 
            message: `Deleted ${deletedCount.count} associations for ponto extra ${ponto_extra_id}` 
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Delete a specific PontoExtraFuncionario by user_id and ponto_extra_id
 */
export const deletePontoExtraFuncionarioByIds = async (req, res, next) => {
    try {
        const { user_id, ponto_extra_id } = req.body;
        
        const pontoExtraFuncionario = await prisma.pontoExtraFuncionario.findFirst({
            where: {
                user_id: user_id,
                ponto_extra_id: ponto_extra_id
            }
        });
        
        if (!pontoExtraFuncionario) {
            return res.status(404).json({ error: "Association not found" });
        }
        
        await prisma.pontoExtraFuncionario.delete({
            where: {
                id: pontoExtraFuncionario.id
            }
        });
        
        return res.status(200).json({ message: "Association deleted successfully" });
    } catch (error) {
        next(error);
    }
};
