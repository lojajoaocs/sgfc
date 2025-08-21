import prisma from "../db/db.js";

export const getVendaCorporativa = async (req, res, next) => {
     const { id } = req.body;
        try {
            const vendaCorporativa = await prisma.venda_corporativa.findUnique({
                where: {
                    id: id,
                },
                relationLoadStrategy: "join",
                include: {
                    vendasCorporativasColaboradores:{
                        include: {
                            usuario: {
                                omit: {
                                    password: true,
                                }
                            },
                            funcao: true,
                        }
                    }, 
                    loja: true,
                }
            });
            if (!vendaCorporativa) {
                return res.status(200).json([]);
            } 
            res.status(200).json(vendaCorporativa);
        } catch (error) {
            next(error);
        
        }
};

export const createVendaCorporativa = async (req, res, next) => {
   try {
       const {nome, loja_id} = req.body;
         if (!nome || !loja_id) {
            return res.status(400).json({error: "Nome e loja são obrigatórios"});
         }
  
       const newRegister = await prisma.venda_corporativa.create({
          data: {
              nome: nome,
              loja: {connect: {id: loja_id}},
          }
       });
      
       return res.status(201).json(newRegister);
      
     } catch (error) {
          next(error);
         
     }
}

export const deleteVendaCorporativa = async (req, res, next) => {
      try {
           const {id} = req.body;
          
           await prisma.venda_corporativa.delete({
               where: {
                   id: id,
               },
           });
   
           return res.status(200).json({message:"Registro deletado"});
           
           
       } catch (error) {
           next(error);
           
       }
};

export const updateVendaCorporativa = async (req, res, next) => {
    const { nome, ativo, loja_id} = req.body;
      const {id} = req.body;
      let vendaCorporativaUpdate ={}
  
      if(loja_id){
          vendaCorporativaUpdate.connect = {id: loja_id}
      }
  
      try {
          let vendaCorporativa = await prisma.venda_corporativa.findUnique({
              where: {
                  id: id,
              },
          });
          
          if (!vendaCorporativa) {
              return res.status(404).json({ error: "Ponto Extra not found" });
          }
  
          vendaCorporativa = await prisma.venda_corporativa.update({
              where: {
                  id: id,
              },
              data: {
                  nome: nome || vendaCorporativa.nome,
                  ativo: ativo === undefined ? vendaCorporativa.ativo : ativo,
                  loja: vendaCorporativaUpdate,
              }
          })
  
          return res.status(200).json(vendaCorporativa);
        
      } catch (error) {
          next(error);
          
      }

};

export const getAllVendaCorporativa = async (req, res, next) => {
    try {
           const vendaCorporativa = await prisma.venda_corporativa.findMany({
               orderBy: {
                   nome: 'asc',
               },
               relationLoadStrategy: "join",
               include: {
                vendasCorporativasColaboradores:{
                       include: {
                           usuario: {
                               omit: {
                                   password: true,
                               }
                           },
                           funcao: true,
                       }
                   }, 
                   loja: true,
               }
           });
           if(vendaCorporativa.length === 0){
               return res.status(200).json([]);
           }
           res.status(200).json(vendaCorporativa);
           
       } catch (error) {
           next(error);
       }
};
