import prisma from "../db/db.js";

export const getPontoExtra = async (req, res, next) => {
    const { id } = req.body;
    try {
        const pontoExtra = await prisma.ponto_Extra.findUnique({
            where: {
                id: id,
            },
            relationLoadStrategy: "join",
            include: {
                colaboradores:{
                    include: {
                        user: {
                            omit: {
                                password: true,
                            }
                        },
                        funcao: true,
                    }
                }, 
                loja: true,
            }
        });
        if (!pontoExtra) {
            return res.status(404).json({ error: "Ponto Extra not found" });
        } 
        res.status(200).json(pontoExtra);
    } catch (error) {
        next(error);
    
    }
};

export const createPontoExtra = async (req, res, next) => {
    try {
     const {nome, loja} = req.body;

     const newRegister = await prisma.ponto_Extra.create({
        data: {
            nome: nome,
            loja: {connect: {id: loja}},
        }
     });
    
     return res.status(201).json(newRegister);
    
   } catch (error) {
        next(error);
       
   }
}

export const deletePontoExtra = async (req, res, next) => {
    try {
        const {id} = req.body;
       
        await prisma.ponto_Extra.delete({
            where: {
                id: id,
            },
        });

        return res.status(200).json({message:"Registro deletado"});
        
        
    } catch (error) {
        next(error);
        
    }
};

export const updatePontoExtra = async (req, res, next) => {
    const { nome, ativo, loja} = req.body;
    const {id} = req.body;
    let pontoExtraUpdate ={}

    if(loja){
        pontoExtraUpdate.connect = {id: loja}
    }

    try {
        let pontoExtra = await prisma.ponto_Extra.findUnique({
            where: {
                id: id,
            },
        });
        
        if (!pontoExtra) {
            return res.status(404).json({ error: "Ponto Extra not found" });
        }

        pontoExtra = await prisma.ponto_Extra.update({
            where: {
                id: id,
            },
            data: {
                nome: nome || pontoExtra.nome,
                ativo: ativo === undefined ? pontoExtra.ativo : ativo,
                loja: pontoExtraUpdate,
            }
        })

        return res.status(200).json(pontoExtra);
      
    } catch (error) {
        next(error);
        
    }
};

export const getAllPontoExtra = async (req, res, next) => {
    try {
        const pontoExtra = await prisma.ponto_Extra.findMany({
            orderBy: {
                nome: 'asc',
            },
            relationLoadStrategy: "join",
            include: {
                colaboradores:{
                    include: {
                        user: {
                            omit: {
                                password: true,
                            }
                        },
                        funcao: true,
                    }
                }, 
                loja: true,
            }
        });
        if(pontoExtra.length === 0){
            return res.status(200).json(['Nenhum ponto extra']);
        }
        res.status(200).json(pontoExtra);
        
    } catch (error) {
        next(error);
    }
};
    