import prisma from '../db/db.js';
import { stringToCents, stringToCentsBRL } from '../services/moneytocents.service.js';
import { getAllUsersInternal } from './user.controller.js';


export const getMetaIndividual = async (req, res, next) => {
    const { id } = req.body;
    try {
        const metaIndividual = await prisma.meta_Individual.findUnique({
            where: {
                id: id
            },
            relationLoadStrategy: "join",
            include: {
                meta: true,
                colaborador: true,
            }
        });
        if (!metaIndividual) {
            return res.status(404).json([]);
        }  
        return res.status(200).json(metaIndividual);
    } catch (error) {
        next(error);
    
    }
};

export const createMetaIndividual = async (req, res, next) => {
    try {
        const {meta, colaborado, dataInicial, dataFinal } = req.body;
        let { valorRealizado, valorMeta } = req.body;

        const di = new Date(dataInicial);
        const df = new Date(dataFinal);

        if(typeof valorRealizado ==="string"){
            valorRealizado = stringToCentsBRL(valorRealizado);
        }

        if(typeof valorMeta ==="string"){
            valorMeta = stringToCentsBRL(valorMeta);
        }
        
        const newRegister = await prisma.meta_Individual.create({
            data: {
                meta: {connect: {id: meta}},
                colaborador: {connect: {id: colaborador}},
                data_inicial: di,
                data_final: df,
                valor_realizado: valorRealizado,
                valor_meta: valorMeta,
            }
        });
        return res.status(201).json(newRegister);
    } catch (error) {
        console.log('Error in createMetaIndividual Controller',error);
        next(error);
    }
};
    

export const deleteMetaIndividual = async (req, res, next) => {
    try {
        const {id} = req.body;
       
        await prisma.meta_Individual.delete({
            where: {
                id: id
            },
        });
        
        return res.status(200).json({message:"Registro deletado"});
        
    } catch (error) {
        next(error);
        
    }
};

export const updateMetaIndividual = async (req, res, next) => {

    const {meta, colaborador, dataInicial, dataFinal } = req.body;
    const {id} = req.body;
    let { valorRealizado, valorMeta } = req.body;
    let colaboradorUpdate ={}
    let metaUpdate ={}
    let di,df;

    if(dataInicial){
         di = new Date(dataInicial);
    }

    if(dataFinal){
         df = new Date(dataFinal);
    }
           
    try{

        let metaIndividual = await prisma.meta_Individual.findUnique({
            where: {
                id: id
            },
        });

        if(typeof valorRealizado ==="string" && !null){
            valorRealizado = stringToCentsBRL(valorRealizado);
        }

        if(typeof valorMeta ==="string" && !null){
            valorMeta = stringToCentsBRL(valorMeta);
        }

        if(colaborador){
            colaboradorUpdate = {connect: {id: colaborador}}
        }

        if(meta){
            metaUpdate = {connect: {id: meta}}
        }


        
        metaIndividual = await prisma.meta_Individual.update({
            where: {
                id: id
            },
            data: {
                meta: colaboradorUpdate,
                colaborador: metaUpdate,
                data_inicial: di || metaIndividual.data_inicial,
                data_final: df || metaIndividual.data_final,
                valor_realizado: valorRealizado || metaIndividual.valor_realizado,
                valor_meta: valorMeta || metaIndividual.valor_meta,
            }
        });

        return res.status(201).json(metaIndividual);

      
    } catch (error) {
        next(error);
        
    }
}

export const getAllMetaIndividual = async (req, res, next) => {
    try {
        const metaIndividual = await prisma.meta_Individual.findMany({
            relationLoadStrategy: "join",
            include: {
                meta: true,
                colaborador: true,
            }
        });

        if(metaIndividual.length === 0){
            return res.status(200).json([]);
        }
        return res.status(200).json(metaIndividual);
        
    } catch (error) {
        next(error);
        
    }
};
export const getAllMetaIndividualByUser = async (req, res, next) => {

    const {user_id : id} = req.body;

    try {
        const metaIndividual = await prisma.meta_Individual.findMany({
            where: {
                colaborador: {
                    id: id
                }
            },
            relationLoadStrategy: "join",
            include: {
                meta: true,
                colaborador: true,
            }
        });

        if(metaIndividual.length === 0){
            return res.status(200).json([]);
        }
        return res.status(200).json(metaIndividual);
        
    } catch (error) {
        next(error);
        
    }
};


