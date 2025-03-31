import prisma from '../db/db.js';

export const getCategoriaDespesa = async (req, res, next) => {
    const { id } = req.body;
    try {
        const categoria = await prisma.categoria_Despesa.findUnique({
            where: {
                id: id
            },
            relationLoadStrategy: "join",
            include: {
                tipoDespesa: true,
            }
        });
        if (!categoria) {
            return res.status(404).json({ error: "Categoria not found" });
        }  
        return res.status(200).json(categoria);
    } catch (error) {
        next(error);    
    }
};

export const createCategoriaDespesa = async (req, res, next) => {
    try {
        const {nome,tipo_despesa_id} = req.body;
        const newRegister = await prisma.categoria_Despesa.create({
            data: {
                nome: nome,
                tipoDespesa: {
                    connect: {
                        id: tipo_despesa_id
                    }
                }
            }
        });
        return res.status(201).json(newRegister)
     
   } catch (error) {
        next(error);
   }

}

export const deleteCategoriaDespesa = async (req, res, next) => {
    try {
        const {id} = req.body;
       
       await prisma.categoria_Despesa.delete({
            where: {
                id: id
            }
        });
        
        return res.status(200).json({message:"Registro deletado"});
        
    } catch (error) {
        next(error);
    }
};

export const updateCategoriaDespesa = async (req, res, next) => {
    const { nome, ativo, tipo_despesa_id } = req.body;
    const { id } = req.body;
    let tipoDespesaUpdate ={}

    if(tipo_despesa_id){
        tipoDespesaUpdate.connect = {id: tipo_despesa_id}
    }

    try {
        let categoria = await prisma.categoria_Despesa.findUnique({
            where: {
                id: id
            }
        });
        
        if (!categoria) {
            return res.status(404).json({ error: "Categoria not found" });
        }

        categoria = await prisma.categoria_Despesa.update({
            where: {
                id: id
            },
            data: {
                nome: nome || categoria.nome,
                ativo: ativo === undefined ? categoria.ativo : ativo,
                tipoDespesa: tipoDespesaUpdate,
            },
            relationLoadStrategy: "join",
            include: {
                tipoDespesa: true,
            }
        });
    
        return res.status(200).json(categoria);
      
    } catch (error) {
        next(error);
    }
}

export const getAllCategoriaDespesa = async (req, res, next) => {
    try {
        const categorias = await prisma.categoria_Despesa.findMany({
            orderBy: {
                nome: 'asc'
            },
            relationLoadStrategy: "join",
            include: {
                tipoDespesa: true,
            }
        });

        if(categorias.length === 0){
            return res.status(200).json([]);
        }
        return res.status(200).json(categorias);
        
    } catch (error) {
        next(error);
    }
};