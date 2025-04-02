import prisma from '../db/db.js';
import { centsToMoney, stringToCentsBRL } from '../services/moneytocents.service.js';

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
           registroDespesa.valor = centsToMoney(registroDespesa.valor); 
           return res.status(200).json(registroDespesa);
       } catch (error) {
           next(error);
       
       }
};

export const createRegistroDespesa = async (req, res, next) => {
    try {
           const {loja_id,categoria_despesa_id,tipo_despesa_id, data, descricao, userId:usuario_id} = req.body;
           let {valor } = req.body;
           let dataRegistro = new Date(`${data}T00:00:00-03:00`);
   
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
                   usuario: {connect: {id: usuario_id}},
                   loja: {connect: {id: loja_id}},
                   categoriaDespesa: {connect: {id: categoria_despesa_id}},
                   tipoDespesa: {connect: {id: tipo_despesa_id}},
               }
           });
           return res.status(201).json(newRegister);
      } catch (error) {
           next(error);
          
      }
}

export const createManyRegistroDespesa = async (req, res, next) => {
    try {
        const { registros } = req.body;
        
        // Validate input
        if (!registros || !Array.isArray(registros) || registros.length === 0) {
            return res.status(400).json({ error: "Invalid input: registros must be a non-empty array" });
        }
        
        // Process each registro and prepare for batch creation
        const registrosToCreate = registros.map(registro => {
            const { loja_id, categoria_despesa_id, tipo_despesa_id, data, descricao, userId:usuario_id } = registro;
            let { valor } = registro;
            
            // Format data
            let dataRegistro = new Date(`${data}T00:00:00-03:00`);
            
            // Format valor
            if (typeof valor !== "string") {
                valor = valor.toString();
            }
            
            if (typeof valor === "string") {
                valor = stringToCentsBRL(valor);
            }
            
            // Return the data object for Prisma
            return {
                data: dataRegistro,
                descricao: descricao,
                valor: valor,
                usuario: { connect: { id: usuario_id } },
                loja: { connect: { id: loja_id } },
                categoriaDespesa: { connect: { id: categoria_despesa_id } },
                tipoDespesa: { connect: { id: tipo_despesa_id } },
            };
        });
        
        // Use Prisma's createMany to insert multiple records
        const createdRegistros = await prisma.$transaction(
            registrosToCreate.map(registroData => 
                prisma.registro_Despesa.create({ data: registroData })
            )
        );
        
        return res.status(201).json(createdRegistros);
    } catch (error) {
        console.error("Error creating many registro despesa:", error);
        next(error);
    }
};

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

export const deleteManyRegistroDespesa = async (req, res, next) => {
    try {
        const { ids } = req.body;
        
        // Validate input
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ error: "Invalid input: ids must be a non-empty array" });
        }
        
        // Use Prisma's deleteMany to delete multiple records
        const result = await prisma.registro_Despesa.deleteMany({
            where: {
                id: { in: ids }
            }
        });
        
        return res.status(200).json({
            message: `${result.count} registros de despesa foram excluídos com sucesso`,
            count: result.count
        });
    } catch (error) {
        console.error("Error deleting many registro despesa:", error);
        next(error);
    }
};

export const updateRegistroDespesa = async (req, res, next) => {
   const {loja_id,
        categoria_despesa_id,
        tipo_despesa_id,
        data, descricao, 
        usuario_id} = req.body;

      let { valor } = req.body;

      const {id} = req.body;

      let dataRegistro = new Date(`${data}T00:00:00-03:00`);
      let lojaUpdate ={}
      let categoriaDespesaUpdate ={}
      let tipoDespesaUpdate ={}
      let usuarioUpdate ={}
  
      if(loja_id){
          lojaUpdate = {connect:{id: loja_id}}
      }
      if(categoria_despesa_id){
          categoriaDespesaUpdate = {connect:{id: categoria_despesa_id}}
      }
      if(tipo_despesa_id){
          tipoDespesaUpdate = {connect:{id: tipo_despesa_id}}
      }
      if(usuario_id){
          usuarioUpdate = {connect:{id: usuario_id}}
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
          registroDespesa.valor = centsToMoney(registroDespesa.valor);
          return res.status(200).json(registroDespesa);
        
      } catch (error) {
          next(error);
          
      }
};

export const updateManyRegistroDespesa = async (req, res, next) => {
    try {
        const { registros } = req.body;
        
        // Validate input
        if (!registros || !Array.isArray(registros) || registros.length === 0) {
            return res.status(400).json({ error: "Invalid input: registros must be a non-empty array" });
        }
        
        // Process each registro update in a transaction
        const updatedRegistros = await prisma.$transaction(
            registros.map(registro => {
                const { id, loja_id, categoria_despesa_id, tipo_despesa_id, data, descricao, userId:usuario_id } = registro;
                let { valor } = registro;
                
                // Validate ID
                if (!id) {
                    throw new Error("Each registro must have an id for updating");
                }
                
                // Format data
                let dataRegistro = data ? new Date(data) : undefined;
                
                // Format valor
                if (valor !== undefined) {
                    if (typeof valor !== "string") {
                        valor = valor.toString();
                    }
                    
                    if (typeof valor === "string") {
                        valor = stringToCentsBRL(valor);
                    }
                }
                
                // Prepare connect objects for relations
                const updateData = {
                    ...(dataRegistro && { data: dataRegistro }),
                    ...(descricao !== undefined && { descricao }),
                    ...(valor !== undefined && { valor }),
                };
                
                // Add relation connects only if they exist
                if (loja_id) updateData.loja = { connect: { id: loja_id } };
                if (categoria_despesa_id) updateData.categoriaDespesa = { connect: { id: categoria_despesa_id } };
                if (tipo_despesa_id) updateData.tipoDespesa = { connect: { id: tipo_despesa_id } };
                if (usuario_id) updateData.usuario = { connect: { id: usuario_id } };
                
                // Return the Prisma update operation
                return prisma.registro_Despesa.update({
                    where: { id },
                    data: updateData
                });
            })
        );
        updatedRegistros.forEach(registro => {
            registro.valor = centsToMoney(registro.valor);            
        });
        return res.status(200).json(updatedRegistros);
    } catch (error) {
        console.error("Error updating many registro despesa:", error);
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
                return res.status(200).json([]);
            }
            registroDespesa.forEach(registro => {
                registro.valor = centsToMoney(registro.valor);            
            });
            return res.status(200).json(registroDespesa);
            
        } catch (error) {
            next(error);
        }
};