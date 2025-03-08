import prisma from '../db/db.js';
import { stringToCentsBRL } from '../services/moneytocents.service.js';

export const getRegistroCaixa = async (req, res, next) => {
    const { id } = req.body;
    try {
        const registroCaixa = await prisma.registro_Caixa.findUnique({
            where: {
                id: id
            },
            relationLoadStrategy: "join",
            include: {
                loja: true,
                categoriaPagamento: true,
                tipoPagamento: true,
                usuario: true,
            }
        });
        if (!registroCaixa) {
            return res.status(404).json({ error: "Registro Caixa not found" });
        } 
        return res.status(200).json(registroCaixa);
    } catch (error) {
        next(error);
    
    }
};

export const createRegistroCaixa = async (req, res, next) => {
    try {
        const {loja,categoriaPagamento,tipoPagamento, data, descricao, usuario} = req.body;
        let {valor } = req.body;
        let dataRegistro = new Date(data);

        if(typeof valor !== "string"){
            valor = valor.toString();
         }

        if(typeof valor ==="string"){
            valor = stringToCentsBRL(valor);
        }
        
      const newRegister = await prisma.registro_Caixa.create({
            data: {
                data: dataRegistro,
                descricao: descricao,
                valor: valor,
                usuario: {connect: {id: usuario}},
                loja: {connect: {id: loja}},
                categoriaPagamento: {connect: {id: categoriaPagamento}},
                tipoPagamento: {connect: {id: tipoPagamento}},
            }
        });
        return res.status(201).json(newRegister);
   } catch (error) {
        next(error);
       
   }
}

export const deleteRegistroCaixa = async (req, res, next) => {
    try {
        const {id} = req.body;
       
       const registroCaixa = await prisma.registro_Caixa.delete({
        where: {
                id: id
            }
        });
        if(!registroCaixa){
            return res.status(404).json({error:"Registro Caixa not found"});
        }
        return res.status(200).json({message:"Registro deletado"});
        
    } catch (error) {
        next(error);
        
    }
};

export const updateRegistroCaixa = async (req, res, next) => {
    const {loja,categoriaPagamento,tipoPagamento, data, descricao, usuario} = req.body;
    let { valor } = req.body;
    const {id} = req.body;
    let dataRegistro = new Date(data);
    let lojaUpdate ={}
    let categoriaPagamentoUpdate ={}
    let tipoPagamentoUpdate ={}
    let usuarioUpdate ={}

    if(loja){
        lojaUpdate = {connect:{id: loja}}
    }
    if(categoriaPagamento){
        categoriaPagamentoUpdate = {connect:{id: categoriaPagamento}}
    }
    if(tipoPagamento){
        tipoPagamentoUpdate = {connect:{id: tipoPagamento}}
    }
    if(usuario){
        usuarioUpdate = {connect:{id: usuario}}
    }

    try {
        let registroCaixa = await prisma.registro_Caixa.findUnique({
            where: {
                id: id
            }
        });
        
        if (!registroCaixa) {
            return res.status(404).json({ error: "Registro Caixa not found" });
        }
        if(typeof valor !== "string"){
            valor = valor.toString();
         }

       if(typeof valor === "string"){
            valor = stringToCentsBRL(valor);
        }

        registroCaixa = await prisma.registro_Caixa.update({
            where: {
                id: id
            },
            data: {
                data: dataRegistro || registroCaixa.data,
                descricao: descricao || registroCaixa.descricao,
                valor: valor || registroCaixa.valor,
                usuario: usuarioUpdate,
                loja: lojaUpdate,
                categoriaPagamento: categoriaPagamentoUpdate,
                tipoPagamento: tipoPagamentoUpdate,
            }
        });
        if(!registroCaixa){
            return res.status(404).json({error:"Registro Caixa not found"});
        }

        return res.status(200).json(registroCaixa);
      
    } catch (error) {
        next(error);
        
    }
};

export const getAllRegistroCaixa = async (req, res, next) => {
    try {
        const registroCaixa = await prisma.registro_Caixa.findMany({
            relationLoadStrategy: "join",
            include: {
                loja: true,
                categoriaPagamento: true,
                tipoPagamento: true,
                usuario: true,
            }
        });
        if(registroCaixa.length === 0){
            return res.status(200).json(['Nenhum registro de caixa']);
        }
        return res.status(200).json(registroCaixa);
        
    } catch (error) {
        next(error);
    }
};
