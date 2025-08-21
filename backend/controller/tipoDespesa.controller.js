import prisma from "../db/db.js";

export const getTipoDespesa = async (req, res, next) => {
    const { id } = req.body;
    try {
        const tipoDespesa = await prisma.tipo_despesa.findUnique({
            where: {
                id: id
            },
        });
        if (!tipoDespesa) {
            return res.status(404).json({ error: "Tipo Despesa not found" });
        } 
        return res.status(200).json(tipoDespesa);
    } catch (error) {
        next(error);    
    }
};

export const createTipoDespesa = async (req, res, next) => {
    try {
        const {nome, categoria} = req.body;

        let categoriaId = {}

        if(categoria){
            categoriaId.connect = { id: categoria };
        }

        const newRegister = await prisma.tipo_despesa.create({
            data: {
                nome: nome,
                categorias: categoriaId,
            }
        });
         
        return res.status(201).json({newRegister})
     
     } catch (error) {
        next(error);       
   }
}

export const deleteTipoDespesa = async (req, res, next) => {
    try {
        const {id} = req.body;
       
       await prisma.tipo_despesa.delete({
            where: {
                id: id
            }
        });
        
        return res.status(200).json({message:"Registro deletado"});
        
    } catch (error) {
        next(error);
        
    }
};

export const updateTipoDespesa = async (req, res, next) => {
    const { nome, descricao, ativo} = req.body;
    const { id } = req.body;
    try {
        let tipoDespesa = await prisma.tipo_despesa.findUnique({
            where: {
                id: id
            }
        });
        
        if (!tipoDespesa) {
            return res.status(404).json({ error: "Tipo Despesa not found"});
                
        }
        
        tipoDespesa = await prisma.tipo_despesa.update({
            where: {
                id: id
            },
            data: {
                nome: nome || tipoDespesa.nome,
                descricao: descricao || tipoDespesa.descricao,
                ativo: ativo === undefined ? tipoDespesa.ativo : ativo,
            }
        });

        return res.status(200).json(tipoDespesa);
      
    } catch (error) {
        next(error);
    }
};

export const getAllTipoDespesa = async (req, res, next) => {
    try {
        const tipoDespesa = await prisma.tipo_despesa.findMany({
            orderBy: {
                nome: 'asc'
            }
        });

        if(tipoDespesa.length === 0){
            return res.status(200).json(['Nenhum tipo de despesa']);
        }
        return res.status(200).json(tipoDespesa);
        
    } catch (error) {
        next(error);
    };
};