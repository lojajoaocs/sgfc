import prisma from "../db/db.js";

export const getCampanha = async (req, res, next) => {
   
    const id = req.body.id;
    try{
        const campanha = await prisma.campanha.findUnique({
            where: {
                id: id
            },
            relationLoadStrategy: "join",
            include: {
                    lojas: true,
                    metas: true,
                    metasIndividuais: true,
                },
            
        }).finally(async () => await prisma.$disconnect());
        if (!campanha) {
            return res.status(404).json({ error: "campanha not found" });
        }  
        return res.status(200).json(campanha);
    } catch (error) {
        next(error);  
    }
};

export const createCampanha = async (req, res, next) => {
   
         const {nome, descricao, loja } = req.body;
    
         let { data_inicial, data_final } = req.body;

         const di = new Date(data_inicial);
         const df = new Date(data_final);

        try {

                const newRegister = await prisma.campanha.create({
                    data: {
                        nome: nome,
                        descricao: descricao,
                        data_inicial: di,
                        data_final: df,
                
                        //loja: {connect: {id: loja}},
                    }
                });
                                                        
            return res.status(201).json(newRegister);

       } catch (error) {
            next(error);
       }
    }


export const deleteCampanha = async (req, res, next) => {
    try {
        const id = req.body.id;
       
        await prisma.campanha.delete({
            where: {
                id: id
            }
        }).finally(async () => await prisma.$disconnect());

        return res.status(200).json({message:"Registro deletado"});
        
    } catch (error) {
        next(error);
        
    }
};

export const updateCampanha = async (req, res, next) => {
    const {nome, descricao, loja, ativo} = req.body;
    let { dataInicial, dataFinal } = req.body;
    const {id} = req.body;
    let campanhaUpdate ={}

    if(dataInicial){
        dataInicial = new Date(dataInicial);
    }
    if(dataFinal){
        dataFinal = new Date(dataFinal);
    }
    
    if(loja){
        campanhaUpdate.connect = {id: loja}
    }
    
    try {
        let campanha = await prisma.campanha.findUnique({
            where: {
                id: id
            }
        });
        
        if (!campanha) {
            return res.status(404).json({ error: "campanha not found" });
        }

        campanha = await prisma.campanha.update({
            where: {
                id: id
            },
            data: {
                descricao: descricao || campanha.descricao,
                nome: nome || campanha.nome,
                data_inicial: dataInicial || campanha.data_inicial,
                data_final: dataFinal || campanha.data_final,
                ativo: ativo === undefined ? campanha.ativo : ativo,
                
            }
        }).finally(async () => await prisma.$disconnect());
        
        return res.status(200).json(campanha);
      
    } catch (error) {
        next(error);
      
    }
}

export const getAllcampanha = async (req, res, next) => {
    try {
        const campanha = await prisma.campanha.findMany({
            orderBy: {
                descricao: 'asc'
            },
            relationLoadStrategy: "join",
            include: {
                lojas: true,
                metas: true,
                metasIndividuais: true,
            }
        }).finally(async () => await prisma.$disconnect());
        if(campanha.length === 0){
            return res.status(200).json(['Nenhuma campanha']);
        }
        return res.status(200).json(campanha);
        
    } catch (error) {
        next(error);
       
    }
};