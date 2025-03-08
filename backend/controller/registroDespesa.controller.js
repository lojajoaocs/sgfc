import prisma from '../db/db.js';
import { stringToCentsBRL } from '../services/moneytocents.service.js';

export const getRegistroDespesa = async (req, res, next) => {
     const { id } = req.body;
       try {
           const registroDespesa = await prisma.registro_Despesa.findUnique({
               where: {
                   id: id
               },
               relationLoadStrategy: "join",
               include: {
                   loja: true,
                   categoriaDespesa: true,
                   tipoDespesa: true,
                   usuario: true,
               }
           });
           if (!registroDespesa) {
               return res.status(404).json({ error: "Registro Caixa not found" });
           } 
           return res.status(200).json(registroDespesa);
       } catch (error) {
           next(error);
       
       }
};

export const createRegistroDespesa = async (req, res, next) => {
    try {
           const {loja,categoriaDespesa,tipoDespesa, data, descricao, usuario} = req.body;
           let {valor } = req.body;
           let dataRegistro = new Date(data);
   
           if(typeof valor !== "string"){
               valor = valor.toString();
            }
   
           if(typeof valor ==="string"){
               valor = stringToCentsBRL(valor);
           }
           
         const newRegister = await prisma.registro_Despesa.create({
               data: {
                   data: dataRegistro,
                   descricao: descricao,
                   valor: valor,
                   usuario: {connect: {id: usuario}},
                   loja: {connect: {id: loja}},
                   categoriaDespesa: {connect: {id: categoriaDespesa}},
                   tipoDespesa: {connect: {id: tipoDespesa}},
               }
           });
           return res.status(201).json(newRegister);
      } catch (error) {
           next(error);
          
      }
}

export const deleteRegistroDespesa = async (req, res, next) => {
  try {
        const {id} = req.body;
       
       const registroDespesa = await prisma.registro_Despesa.delete({
        where: {
                id: id
            }
        });
        if(!registroDespesa){
            return res.status(404).json({error:"Registro Caixa not found"});
        }
        return res.status(200).json({message:"Registro deletado"});
        
    } catch (error) {
        next(error);
        
    }
};

export const updateRegistroDespesa = async (req, res, next) => {
   const {loja,categoriaDespesa,tipoDespesa, data, descricao, usuario} = req.body;

      let { valor } = req.body;

      const {id} = req.body;

      let dataRegistro = new Date(data);
      let lojaUpdate ={}
      let categoriaDespesaUpdate ={}
      let tipoDespesaUpdate ={}
      let usuarioUpdate ={}
  
      if(loja){
          lojaUpdate = {connect:{id: loja}}
      }
      if(categoriaDespesa){
          categoriaDespesaUpdate = {connect:{id: categoriaDespesa}}
      }
      if(tipoDespesa){
          tipoDespesaUpdate = {connect:{id: tipoDespesa}}
      }
      if(usuario){
          usuarioUpdate = {connect:{id: usuario}}
      }
  
      try {
          let registroDespesa = await prisma.registro_Despesa.findUnique({
              where: {
                  id: id
              }
          });
          
          if (!registroDespesa) {
              return res.status(404).json({ error: "Registro Caixa not found" });
          }
          if(typeof valor !== "string"){
              valor = valor.toString();
           }
  
         if(typeof valor === "string"){
              valor = stringToCentsBRL(valor);
          }
  
          registroDespesa = await prisma.registro_Despesa.update({
              where: {
                  id: id
              },
              data: {
                  data: dataRegistro || registroDespesa.data,
                  descricao: descricao || registroDespesa.descricao,
                  valor: valor || registroDespesa.valor,
                  usuario: usuarioUpdate,
                  loja: lojaUpdate,
                  categoriaDespesa: categoriaDespesaUpdate,
                  tipoDespesa: tipoDespesaUpdate,
              }
          });
          if(!registroDespesa){
              return res.status(404).json({error:"Registro Caixa not found"});
          }
  
          return res.status(200).json(registroDespesa);
        
      } catch (error) {
          next(error);
          
      }
};

export const getAllRegistroDespesa = async (req, res, next) => {
      try {
            const registroDespesa = await prisma.registro_Despesa.findMany({
                relationLoadStrategy: "join",
                include: {
                    loja: true,
                    categoriaDespesa: true,
                    tipoDespesa: true,
                    usuario: true,
                }
            });
            if(registroDespesa.length === 0){
                return res.status(200).json(['Nenhum registro de caixa']);
            }
            return res.status(200).json(registroDespesa);
            
        } catch (error) {
            next(error);
        }
};