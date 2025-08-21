//import { regiao } from "@prisma/client";
import pkg from '@prisma/client';
const { PrismaClient, regiao } = pkg;
import prisma from "../db/db.js";
import { objectIncludesLoja, objectIncludesLojaFull } from "../lib/utils/objecstIncludes.js";

export const getLoja = async (req, res, next) => {
    const { id } = req.body;
try {
    const loja = await prisma.Loja.findUnique({
        where: {
            id: id
        },
        relationLoadStrategy: "join",
        include: objectIncludesLoja,
    });
    if (!loja) {
        return res.status(404).json({ error: "Loja not found" });
    }  
    res.status(200).json(loja);
} catch (error) {
    next(error);
   
}
};

export const createLoja = async (req, res, next) => {
    try {
        const {codigo, nome, endereco, cidade, estado, regiao, campanha_id} = req.body;
            
        
        const newRegister = await prisma.Loja.create({
            data: {
                codigo: codigo,
                nome: nome,
                endereco: endereco,
                cidade: cidade,
                estado: estado,
                regiao: Regiao[regiao],
                campanha: {connect: {id: campanha_id}},
            }
        });

        if (campanha_id) {
            await prisma.loja_campanha.create({
                data: {
                    loja_id: newRegister.id,
                    campanha_id: campanha_id
                }
            });
        }

        // Fetch the created loja with its relationships
        const lojaWithRelations = await prisma.Loja.findUnique({
            where: {
                id: newRegister.id
            },
            include: {
                loja_campanha: {
                    include: {
                        campanha: true,
                        metas: true,
                    }
                }
            }
        });

        return res.status(201).json(lojaWithRelations);

   } catch (error) {
        next(error);
       
   }
}

export const deleteLoja = async (req, res, next) => {
    try {
        const { id } = req.body;
       
        const loja = await prisma.Loja.delete({
            where: {
                id: id
            }
        });
        if(!loja){
            return res.status(404).json({error:"Loja not found"});
        }

        return res.status(200).json({message:"Registro deletado"});
        
    } catch (error) {
        next(error);
        
    }
};

export const updateLoja = async (req, res, next) => {
    const { 
        codigo, 
        nome, 
        endereco, 
        cidade, 
        estado, 
        regiao, 
        ativo, 
        campanha_ids, 
        remove_campanha_ids
    } = req.body;

    const { id } = req.body;

    try {
        let loja = await prisma.Loja.findUnique({
            where: {
                id: id
            },
            include: {
                colaboradores: true,
                loja_campanha: true
            }
        });
       
        if (!loja) {
            return res.status(404).json({ error: "Loja not found" });
        }

        // Start a transaction to ensure all operations succeed or fail together
        const result = await prisma.$transaction(async (prisma) => {
            // Update the loja
            const updatedLoja = await prisma.Loja.update({
                where: {
                    id: id
                },
                data: {
                    codigo: codigo || loja.codigo,
                    nome: nome || loja.nome,
                    endereco: endereco || loja.endereco,
                    cidade: cidade || loja.cidade,
                    estado: estado || loja.estado,
                    regiao: Regiao[regiao] || loja.regiao,
                    ativo: ativo === undefined ? loja.ativo : ativo,
                }
            });

            // Handle adding campaign relationships if campanha_ids is provided
            if (campanha_ids && Array.isArray(campanha_ids) && campanha_ids.length > 0) {
                // Process each campaign ID
                for (const campanha_id of campanha_ids) {
                    // Check if this loja-campanha relationship already exists
                    const existingRelation = loja.loja_campanha.find(
                        lc => lc.campanha_id === campanha_id
                    );

                    if (!existingRelation) {
                        // Create new relationship
                        await prisma.loja_campanha.create({
                            data: {
                                loja_id: id,
                                campanha_id: campanha_id
                            }
                        });
                    }
                }
            }

            // Handle removing campaign relationships if remove_campanha_ids is provided
            if (remove_campanha_ids && Array.isArray(remove_campanha_ids) && remove_campanha_ids.length > 0) {
                // Delete the specified loja-campanha relationships
                await prisma.loja_campanha.deleteMany({
                    where: {
                        loja_id: id,
                        campanha_id: {
                            in: remove_campanha_ids
                        }
                    }
                });
            }

            // Fetch the updated loja with all its relationships
            return await prisma.Loja.findUnique({
                where: {
                    id: id
                },
                relationLoadStrategy: "join",
                include: objectIncludesLoja,
            });
        });
             
        return res.status(200).json(result);
     
    } catch (error) {
        next(error);
    }
}

export const getAllLoja = async (req, res, next) => {
    try {
        const loja = await prisma.Loja.findMany({
            relationLoadStrategy: "join",
            include: objectIncludesLojaFull,
        });
        if(loja.length === 0){
            return res.status(200).json([]);
        }
       /*  const transformedLojas = loja.map(loja => ({
            ...loja,
            // Add a campanhas array with the associated campaigns
            campanhas: loja.loja_campanha.map(lc => lc.campanha)
        })); */
        
        res.status(200).json(loja);
        
    } catch (error) {
        next(error);
        
    }
};

export const getLojaByUser = async (req, res, next) => {
    const { userId:id } = req.body;
try {
    const loja = await Loja.find({id:{$in:loja.colaboradores.usuario}}).populate({
        path:"colaboradores.usuario.",
        select:"-password",
    }).populate({
        path:"colaboradores.funcao",
    })
    if (!loja) {
        return res.status(404).json({ error: "Loja not found" });
    }  
    res.status(200).json(loja);
} catch (error) {
    next(error);
   
}
};

export const getAllUsersLoja = async (req, res, next) => {
    const { lojaId:id } = req.body;
try {
    const loja = await Loja.findById({id}).select('-colaboradores.funcao').populate({
        path:"colaboradores.usuario",
        select:"profileImg userName Fullname email displayName registrado ativo capacidades funcao",
        }).populate({
            path:"colaboradores.usuario.capacidades",
        }).lean();
        /* path:"colaboradores.usuario",
        select:" profileImg userName Fullname email displayName registrado ativo capacidades funcao",
        populate:{
            path:"capacidades",
        }, */
    
    if (!loja) {
        return res.status(404).json({ error: "Loja not found" });
    }
    const data=[];
    loja.colaboradores.forEach((colaborador) => {
        data.push(colaborador.usuario);
    })
    //console.log(data)
    res.status(200).json(data);
} catch (error) {
    next(error);
   
}
};

export const getLojaCampanhaByLoja = async (req, res, next) => {
    try {
        const { loja_id } = req.body;
        
        if (!loja_id) {
            return res.status(400).json({ error: "loja_id is required" });
        }
        
        // Find all LojaCampanha records for this loja
        const lojaCampanhas = await prisma.loja_campanha.findMany({
            where: {
                loja_id: loja_id
            },
            include: {
                campanha: true,
                loja: true
            }
        });
        
        return res.status(200).json(lojaCampanhas);
    } catch (error) {
        next(error);
    }
};

export const getAvailableCampanhasForLoja = async (req, res, next) => {
    try {
        const { loja_id } = req.body;
        
        if (!loja_id) {
            return res.status(400).json({ error: "loja_id is required" });
        }
        
        // Find all LojaCampanha records for this loja to get already associated campanhas
        const existingAssociations = await prisma.loja_campanha.findMany({
            where: {
                loja_id: loja_id
            },
            select: {
                campanha_id: true
            }
        });
        
        // Extract the campanha_ids that are already associated
        const existingCampanhaIds = existingAssociations.map(assoc => assoc.campanha_id);
        
        // Find all campanhas that are not yet associated with this loja
        const availableCampanhas = await prisma.campanha.findMany({
            where: {
                id: {
                    notIn: existingCampanhaIds
                },
                ativo: true // Only include active campanhas
            },
            orderBy: {
                nome: 'asc'
            }
        });
        
        return res.status(200).json(availableCampanhas);
    } catch (error) {
        next(error);
    }
};