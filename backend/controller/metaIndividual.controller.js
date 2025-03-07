import prisma from '../db/db.js';
import { centsToMoneyBRL, stringToCentsBRL } from '../services/moneyToCents.service.js';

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
            return res.status(404).json({ error: "Meta Individual not found" });
        }  
        return res.status(200).json(metaIndividual);
    } catch (error) {
        next(error);
    
    }
};

export const createMetaIndividual = async (req, res, next) => {
    try {
        const {meta, colaborador, dataInicial, dataFinal} = req.body;
        let { valorRealizado, valorMeta } = req.body;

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
                dataInicial: dataInicial,
                dataFinal: dataFinal,
                valorRealizado: valorRealizado,
                valorMeta: valorMeta,
            }
        });
        return res.status(201).json(newRegister);
    } catch (error) {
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

    const {meta, colaborador, dataInicial, dataFinal} = req.body;
    const {id} = req.body;
    let { valorRealizado, valorMeta } = req.body;
    let colaboradorUpdate ={}
    let metaUpdate ={}
   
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
            data: {
                meta: colaboradorUpdate,
                colaborador: metaUpdate,
                dataInicial: dataInicial || metaIndividual.dataInicial,
                dataFinal: dataFinal || metaIndividual.dataFinal,
                valorRealizado: valorRealizado || metaIndividual.valorRealizado,
                valorMeta: valorMeta || metaIndividual.valorMeta,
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
            return res.status(200).json(['Nenhuma meta individual']);
        }
        return res.status(200).json(metaIndividual);
        
    } catch (error) {
        next(error);
        
    }
};
