import prisma from '../db/db.js';
import { objectIncludesFuncao } from '../lib/utils/objecstIncludes.js';

export const getFuncao = async (req, res, next) => {
    const  {id} = req.body;
        
    try {
        const funcao = await prisma.funcao.findUnique({
            where:{
                id:id,
            },
            relationLoadStrategy: "join",
            include:objectIncludesFuncao,
        }).finally(async () => await prisma.$disconnect());
        if (!funcao) {
            const error =  new Error('funcao not found');
            next(error);
    
        }  
        return res.status(200).json(funcao);
    } catch (error) {    
        next(error);
    }
};

export const createFuncao = async (req, res, next) => {
    try {
     const {nome, codigo, nivelAcesso, ativo} = req.body;

     const funcao = await prisma.funcao.create({
        data:{
            nome:nome,
            codigo:codigo,
            nivelAcesso:nivelAcesso,
            ativo: ativo === undefined ? funcao.ativo : ativo,
         },
         relationLoadStrategy: "join",
         include: objectIncludesFuncao,
         
     }).finally(async () => await prisma.$disconnect());

     return res.status(201).json({funcao})
    
   } catch (error) {
        next(error);
   }

}

export const deleteFuncao = async (req, res, next) => {
    try {
        const {id:id} = req.body;
       
        await prisma.funcao.delete({
            where:{
                id:id,
            },
        }).finally(async () => await prisma.$disconnect());
        return res.status(200).json({message:"Registro deletado"});
        
    } catch (error) {
        next(error);
    }
};

export const updateFuncao = async (req, res, next) => {
    const { nome, codigo, nivel_acesso, ativo} = req.body;
    const {id} = req.body;
    try {
        let funcao = await prisma.funcao.findUnique({
            where:{
                id:id,
            },
        }).finally();
        
        if (!funcao) {
            return res.status(404).json({ error: "funcao not found" });
        }

        funcao = await prisma.funcao.update({
            where:{
                id:id,
            },
            data:{
                nome: nome || funcao.nome,
                codigo: codigo || funcao.codigo,
                nivelAcesso: nivel_acesso || funcao.nivel_acesso,
                ativo: ativo === undefined ? funcao.ativo : ativo
            },
            relationLoadStrategy: "join",
            include: objectIncludesFuncao,
        }).finally(async () => await prisma.$disconnect());
      
        return res.status(200).json(funcao);
      
    } catch (error) {
        next(error);
       /*  console.log("Error in update catewgoriaDespesaController", error);
        return res.status(500).json({ error: "Internal Server error " + error}); */
        
    }
}

export const getAllFuncao = async (req, res, next) => {
    try {
        const funcao = await prisma.funcao.findMany({
            orderBy:{
                nome:"asc",
            },
            relationLoadStrategy: "join",
            include: objectIncludesFuncao,
        }).finally(async () => await prisma.$disconnect());

        if(funcao.length === 0){
            return res.status(200).json(['Nenhuma funcao']);
        }
        return res.status(200).json(funcao);
        
    } catch (error) {
        next(error);
    }
};

