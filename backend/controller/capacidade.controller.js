import prisma from "../db/db.js";

export const getCapacidade = async (req, res,next) => {
   
    const id = req.body.id;
try{
    const capacidade = await prisma.capacidade.findUnique({
        where: {
            id: id
        },
        relationLoadStrategy: "join",
        include: {
            tiposCapacidades: true,
            user: true,
        }
    }).finally(async () => await prisma.$disconnect());
    if (!capacidade) {
        return res.status(404).json({ error: "Capacidade not found" });
    }  
    return res.status(200).json(capacidade);
} catch (error) {
    next(error);  
}
};

export const createCapacidade = async (req, res, next) => {
    try {
        const {descricao, codigo, tipoCapacidade} = req.body;

        const newRegister = await prisma.capacidade.create({
            data: {
            descricao: descricao,
                codigo: codigo,
                tiposCapacidades: {
                    connect: {
                        id: tipoCapacidade
                    }
                }
            }
        }).finally(async () => await prisma.$disconnect());              
        

        return res.status(201).json(newRegister);
     
   } catch (error) {
        next(error);
   }

}

export const deleteCapacidade = async (req, res, next) => {
    try {
        const id = req.body.id;
       
        await prisma.capacidade.delete({
            where: {
                id: id
            }
        }).finally(async () => await prisma.$disconnect());

        return res.status(200).json({message:"Registro deletado"});
        
    } catch (error) {
        next(error);
        /* console.log("Error in delete Capacidade CapacidadeController", error);
        return res.status(500).json({ error: "Internal Server error" + error }); */
    }
};

export const updateCapacidade = async (req, res, next) => {
    const {descricao, codigo, ativo, tipoCapacidade} = req.body;
    const {id} = req.body;
    let tipoCapacidadeUpdate ={}

    if(tipoCapacidade){
        tipoCapacidadeUpdate.connect = {id: tipoCapacidade}
    }
    
    try {
        let capacidade = await prisma.capacidade.findUnique({
            where: {
                id: id
            }
        });
        
        if (!capacidade) {
            return res.status(404).json({ error: "Capacidade not found" });
        }

        capacidade = await prisma.capacidade.update({
            where: {
                id: id
            },
            data: {
                descricao: descricao,
                codigo: codigo,
                ativo: ativo === undefined ? capacidade.ativo : ativo,
                tiposCapacidades: tipoCapacidadeUpdate,
            }
        }).finally(async () => await prisma.$disconnect());
        
        return res.status(200).json(capacidade);
      
    } catch (error) {
        next(error);
      
    }
}

export const getAllCapacidade = async (req, res, next) => {
    try {
        const capacidade = await prisma.capacidade.findMany({
            orderBy: {
                descricao: 'asc'
            },
            relationLoadStrategy: "join",
            include: {
                tiposCapacidades: true,
                user: true,
            }
        }).finally(async () => await prisma.$disconnect());
        if(capacidade.length === 0){
            return res.status(200).json(['Nenhuma Capacidade']);
        }
        return res.status(200).json(capacidade);
        
    } catch (error) {
        next(error);
       
    }
};