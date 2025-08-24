import prisma from "../db/db.js";

/**
 * Get a specific LojaCampanha by ID
 */
export const getLojaCampanha = async (req, res, next) => {
    const { id } = req.body;
    try {
        const lojaCampanha = await prisma.loja_campanha.findUnique({
            where: {
                id: id
            },
            include: {
                loja: true,
                campanha: true,
                metas: true
            }
        });
        
        if (!lojaCampanha) {
            return res.status(404).json({ error: "LojaCampanha not found" });
        }
        
        res.status(200).json(lojaCampanha);
    } catch (error) {
        next(error);
    }
};

/**
 * Create a new LojaCampanha (associate a loja with a campanha)
 */
export const createLojaCampanha = async (req, res, next) => {
    try {
        const { loja_id, campanha_id } = req.body;
        
        // Check if the association already exists
        const existingAssociation = await prisma.loja_campanha.findFirst({
            where: {
                loja_id: loja_id,
                campanha_id: campanha_id
            }
        });
        
        if (existingAssociation) {
            return res.status(409).json({ 
                error: "This loja is already associated with this campanha",
                loja_campanha: existingAssociation
            });
        }
        
        // Create the new association
        const newLojaCampanha = await prisma.loja_campanha.create({
            data: {
                loja_id: loja_id,
                campanha_id: campanha_id
            },
            include: {
                loja: true,
                campanha: true
            }
        });

        return res.status(201).json(newLojaCampanha);
    } catch (error) {
        next(error);
    }
};

/**
 * Delete a LojaCampanha by ID
 */
export const deleteLojaCampanha = async (req, res, next) => {
    try {
        const { id } = req.body;
        
        const lojaCampanha = await prisma.loja_campanha.delete({
            where: {
                id: id
            }
        });
        
        if (!lojaCampanha) {
            return res.status(404).json({ error: "LojaCampanha not found" });
        }

        return res.status(200).json({ message: "Association deleted successfully" });
    } catch (error) {
        next(error);
    }
};

/**
 * Get all LojaCampanha records
 */
export const getAllLojaCampanha = async (req, res, next) => {
    try {
        const lojaCampanhas = await prisma.loja_campanha.findMany({
            include: {
                loja: true,
                campanha: true,
                metas: true
            }
        });
        
        if (lojaCampanhas.length === 0) {
            return res.status(200).json([]);
        }
        
        res.status(200).json(lojaCampanhas);
    } catch (error) {
        next(error);
    }
};

/**
 * Get all LojaCampanha records for a specific loja
 */
export const getLojaCampanhasByLoja = async (req, res, next) => {
    try {
        const { loja_id } = req.body;
        
        const lojaCampanhas = await prisma.loja_campanha.findMany({
            where: {
                loja_id: loja_id
            },
            include: {
                campanha: true,
                metas: true
            }
        });
        
        res.status(200).json(lojaCampanhas);
    } catch (error) {
        next(error);
    }
};

/**
 * Get all LojaCampanha records for a specific campanha
 */
export const getLojaCampanhasByCampanha = async (req, res, next) => {
    try {
        const { campanha_id } = req.body;
        
        const lojaCampanhas = await prisma.loja_campanha.findMany({
            where: {
                campanha_id: campanha_id
            },
            include: {
                loja: true,
                metas: true
            }
        });
        
        res.status(200).json(lojaCampanhas);
    } catch (error) {
        next(error);
    }
};

/**
 * Update a LojaCampanha (mainly for updating associated metas)
 */
export const updateLojaCampanha = async (req, res, next) => {
    try {
        const { id, ...updateData } = req.body;
        
        // Find the LojaCampanha to ensure it exists
        const existingLojaCampanha = await prisma.loja_campanha.findUnique({
            where: {
                id: id
            }
        });
        
        if (!existingLojaCampanha) {
            return res.status(404).json({ error: "LojaCampanha not found" });
        }
        
        // Update the LojaCampanha
        const updatedLojaCampanha = await prisma.loja_campanha.update({
            where: {
                id: id
            },
            data: updateData,
            include: {
                loja: true,
                campanha: true,
                metas: true
            }
        });
        
        return res.status(200).json(updatedLojaCampanha);
    } catch (error) {
        next(error);
    }
};

/**
 * Delete all LojaCampanha records for a specific loja
 */
export const deleteAllLojaCampanhasByLoja = async (req, res, next) => {
    try {
        const { loja_id } = req.body;
        
        const deletedCount = await prisma.loja_campanha.deleteMany({
            where: {
                loja_id: loja_id
            }
        });
        
        return res.status(200).json({ 
            message: `Deleted ${deletedCount.count} associations for loja ${loja_id}` 
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Delete all LojaCampanha records for a specific campanha
 */
export const deleteAllLojaCampanhasByCampanha = async (req, res, next) => {
    try {
        const { campanha_id } = req.body;
        
        const deletedCount = await prisma.loja_campanha.deleteMany({
            where: {
                campanha_id: campanha_id
            }
        });
        
        return res.status(200).json({ 
            message: `Deleted ${deletedCount.count} associations for campanha ${campanha_id}` 
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Delete a specific LojaCampanha by loja_id and campanha_id
 */
export const deleteLojaCampanhaByIds = async (req, res, next) => {
    try {
        const { loja_id, campanha_id } = req.body;
        
        const lojaCampanha = await prisma.loja_campanha.findFirst({
            where: {
                loja_id: loja_id,
                campanha_id: campanha_id
            }
        });
        
        if (!lojaCampanha) {
            return res.status(404).json({ error: "Association not found" });
        }
        
        await prisma.loja_campanha.delete({
            where: {
                id: lojaCampanha.id
            }
        });
        
        return res.status(200).json({ message: "Association deleted successfully" });
    } catch (error) {
        next(error);
    }
};
