import prisma from '../db/db.js';

export const getTipoPagamento = async (req, res, next) => {
    const { id } = req.body;
    try {
        const tipoPagamento = await prisma.tipo_pagamento.findUnique({
            where: {
                id: id
            },
            relationLoadStrategy: "join",
            include: {
                categoriasPagamentos: true,
            }
        });
        if (!tipoPagamento) {
            return res.status(404).json({ error: "Tipo Pagamento not found" });
        } 
        return res.status(200).json(tipoPagamento);
    } catch (error) {
        next(error);
    
    }
};

export const createTipoPagamento = async (req, res, next) => {
    try {
    const {descricao,tipo} = req.body;
   
    const newRegister = await prisma.tipo_pagamento.create({
        data: {
            descricao: descricao,
            tipo: tipo,
        }
    });
    
    return res.status(201).json(newRegister);
     
   } catch (error) {
        next(error);
   }
}

export const deleteTipoPagamento = async (req, res, next) => {
    try {
        const {id} = req.body;
       
        await prisma.tipo_pagamento.delete({
            where: {
                id: id
            }
        });

        return res.status(200).json({message:"Registro deletado"});
        
    } catch (error) {
        next(error);
    }
};

export const updateTipoPagamento = async (req, res, next) => {
    const { descricao, ativo, tipo, id} = req.body;
    
    try {
        let tipoPagamento = await prisma.tipo_pagamento.findUnique({
            where: {
                id: id
            }
        });
        
        if (!tipoPagamento) {
            return res.status(404).json({ error: "Tipo Pagamento not found"});
                
        }
        
        tipoPagamento = await prisma.tipo_pagamento.update({
            where: {
                id: id
            },
            data: {
                descricao: descricao || tipoPagamento.descricao,
                tipo: tipo || tipoPagamento.tipo,
                ativo: ativo === undefined ? tipoPagamento.ativo : ativo,
            }
        });
        
        return res.status(200).json(tipoPagamento);
      
    } catch (error) {
        next(error);
    }
};

export const getAllTipoPagamento = async (req, res, next) => {
    try {
        const tipoPagamento = await prisma.tipo_pagamento.findMany({
            orderBy: {
                descricao: 'asc'
            },           
            relationLoadStrategy: "join",
            include: {
                categoriasPagamentos: true,
            }
        });

        if(tipoPagamento.length === 0){
            return res.status(200).json(['Nenhum tipo de pagamento']);
        }
        return res.status(200).json(tipoPagamento);
        
    } catch (error) {
        next(error);
    };
};
