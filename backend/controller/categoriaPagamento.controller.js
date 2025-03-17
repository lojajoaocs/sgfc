import prisma from '../db/db.js';

export const getCategoriaPagamento = async (req, res, next) => {
    const { id } = req.body;
    try {
        const categoriaPagamento = await prisma.categoria_Pagamento.findUnique({
            where: {
                id: id
            },
            relationLoadStrategy: "join",
            include: {
                tipoPagamento: true,
            }
        });
        if (!categoriaPagamento) {
            return res.status(404).json({ error: "Categoria Pagamento not found" });
        }  
        return res.status(200).json(categoriaPagamento);
    } catch (error) {
        next(error);    
    }
};

export const createCategoriaPagamento = async (req,res,next) => {
    try {
     const {nome, tipoPagamento} = req.body;
         
     let categoriaUpdate ={}

    if(tipoPagamento){
        categoriaUpdate.connect = {id: tipoPagamento}
    }

    const newRegister = await prisma.categoria_Pagamento.create({
        data: {
            nome: nome,
            tipoPagamento: categoriaUpdate,
        }
    });

    return res.status(201).json(newRegister)

   } catch (error) {
        next(error);
        
   }

}

export const deleteCategoriaPagamento = async (req, res, next) => {
    try {
        const {id} = req.body;
       
        await prisma.categoria_Pagamento.delete({
            where: {
                id: id
            }
        });
        return res.status(200).json({message:"Registro deletado"});
        
    } catch (error) {
        next(error);
    }
};

export const updateCategoriaPagamento = async (req, res, next) => {
    const { nome, ativo, tipoPagamento} = req.body;
    const {id} = req.body;
    try {
        let categoriaUpdate ={}

        if(tipoPagamento){
            categoriaUpdate.connect = {id: tipoPagamento}
        }

        let categoriaPagamento = await prisma.categoria_Pagamento.findUnique({
            where: {
                id: id
            }
        });
        
        if (!categoriaPagamento) {
            return res.status(404).json({ error: "CategoriaPagamento not found" });
        }

        categoriaPagamento = await prisma.categoria_Pagamento.update({
            where: {
                id: id
            },
            data: {
                nome: nome || categoriaPagamento.nome,
                ativo: ativo === undefined ? categoriaPagamento.ativo : ativo,
                tipoPagamento: categoriaUpdate,
            },
            relationLoadStrategy: "join",
            include: {
                tipoPagamento: true,
            }
        });

        return res.status(200).json(categoriaPagamento);
      
    } catch (error) {
        next(error);
    }
}

export const getAllCategoriaPagamento = async (req, res, next) => {
    try {
        const categoriasPagamento = await prisma.categoria_Pagamento.findMany({
            orderBy: {
                nome: 'asc'
            },
            relationLoadStrategy: "join",
            include: {
                tipoPagamento: true,
            }
        });

        if(categoriasPagamento.length === 0){
            return res.status(200).json(['Nenhuma categoria']);
        }
        return res.status(200).json(categoriasPagamento);
        
    } catch (error) {
        next(error);
 
    }
};