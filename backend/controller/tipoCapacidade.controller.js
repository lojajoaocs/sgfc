import prisma from "../db/db.js";

export const getTipoCapacidade = async (req, res, next) => {
    const { id:id } = req.body;
    try {
        const tipoCapacidade = await prisma.tipo_Capacidade.findUnique({
            where: {
                id: id
            },
            relationLoadStrategy: "join",
            include: {
                capacidades: true,
            }
        }).finally(async () => await prisma.$disconnect());

        if (!tipoCapacidade) {
            return res.status(404).json({ error: "Tipo Capacidade not found" });
        } 
        return res.status(200).json(tipoCapacidade);
    } catch (error) {
        next(error);
    
    }
};

export const createTipoCapacidade = async (req, res, next) => {
    try {
     const {codigo, descricao} = req.body;
         
     
     const newRegister = prisma.tipo_Capacidade.create({
        data: {
           descricao : descricao,
           codigo: codigo,
         },
       }).finally(async () => await prisma.$disconnect());

       return res.status(201).json(newRegister);
       
      } catch (error) {
           next(error);
      }
 }

export const deleteTipoCapacidade = async (req, res, next) => {
    try {
        const {id:id} = req.body;
       
        const tipoCapacidade = await prisma.tipo_Capacidade.delete({
            where: {
                id: id
            }
        }).finally(async () => await prisma.$disconnect());
        if (!tipoCapacidade) {
            return res.status(404).json({ error: "Tipo Capacidade not found" });
        }
        return res.status(200).json({message:"Registro deletado"});
        
    } catch (error) {
        next(error);
        
    }
};

export const updateTipoCapacidade = async (req, res, next) => {
    const { codigo, descricao, ativo} = req.body;
    const {id:id} = req.body;
    try {
        let tipoCapacidade = await prisma.tipo_Capacidade.findUnique({
            where: {
                id: id
            }
        }).finally();
        
        if (!tipoCapacidade) {
            await prisma.$disconnect();
            return res.status(404).json({ error: "Tipo Capacidade not found"});
        }   
        /* tipoCapacidade.descricao = descricao || tipoCapacidade.descricao;
        tipoCapacidade.codigo = codigo || tipoCapacidade.codigo;
        tipoCapacidade.ativo = ativo === undefined ? tipoCapacidade.ativo : ativo; */

        tipoCapacidade = await prisma.tipo_Capacidade.update({
            where: {
                id: id
            },
            data: {
                descricao: descricao || tipoCapacidade.descricao,
                codigo: codigo || tipoCapacidade.codigo,
                ativo: ativo === undefined ? tipoCapacidade.ativo : ativo,
            },
            relationLoadStrategy: "join",
            include: {
                capacidades: true,
            }
        }).finally(async () => await prisma.$disconnect());

        return res.status(200).json(tipoCapacidade);
      
    } catch (error) {
        next(error);
        
    }
};

export const getAllTipoCapacidade = async (req, res, next) => {
    try {
        const tipoCapacidade = await prisma.tipo_Capacidade.findMany({
            orderBy: {
                descricao: 'asc'
            },
            relationLoadStrategy: "join",
            include: {
                capacidades: true,
            }
        }).finally(async () => await prisma.$disconnect());

        if(tipoCapacidade.length === 0){
            return res.status(200).json(['Nenhum tipo de capacidade']);
        }

        // Sort to put ADMIN type first
        const sortedTipoCapacidade = tipoCapacidade.sort((a, b) => {
            if (a.codigo === 'ADMIN') return -1;
            if (b.codigo === 'ADMIN') return 1;
            return a.descricao.localeCompare(b.descricao);
        });

        return res.status(200).json(sortedTipoCapacidade);
        
    } catch (error) {
        next(error);
    }
};