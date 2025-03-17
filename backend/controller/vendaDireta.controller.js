import prisma from "../db/db.js";

export const getVendaDireta = async (req, res, next) => {
     const { id } = req.body;
        try {
            const vendaDireta = await prisma.venda_Direta.findUnique({
                where: {
                    id: id,
                },
                relationLoadStrategy: "join",
                include: {
                    vendasDiretasColaboradores:{
                        include: {
                            user: {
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
            if (!vendaDireta) {
                return res.status(404).json({ error: "Ponto Extra not found" });
            } 
            res.status(200).json(vendaDireta);
        } catch (error) {
            next(error);
        
        }
};

export const createVendaDireta = async (req, res, next) => {
   try {
       const {nome, loja} = req.body;
  
       const newRegister = await prisma.venda_Direta.create({
          data: {
              nome: nome,
              loja: {connect: {id: loja}},
          }
       });
      
       return res.status(201).json(newRegister);
      
     } catch (error) {
          next(error);
         
     }
}

export const deleteVendaDireta = async (req, res, next) => {
      try {
           const {id} = req.body;
          
           await prisma.venda_Direta.delete({
               where: {
                   id: id,
               },
           });
   
           return res.status(200).json({message:"Registro deletado"});
           
           
       } catch (error) {
           next(error);
           
       }
};

export const updateVendaDireta = async (req, res, next) => {
    const { nome, ativo, loja} = req.body;
      const {id} = req.body;
      let vendaDiretaUpdate ={}
  
      if(loja){
          vendaDiretaUpdate.connect = {id: loja}
      }
  
      try {
          let vendaDireta = await prisma.venda_Direta.findUnique({
              where: {
                  id: id,
              },
          });
          
          if (!vendaDireta) {
              return res.status(404).json({ error: "Ponto Extra not found" });
          }
  
          vendaDireta = await prisma.venda_Direta.update({
              where: {
                  id: id,
              },
              data: {
                  nome: nome || vendaDireta.nome,
                  ativo: ativo === undefined ? vendaDireta.ativo : ativo,
                  loja: vendaDiretaUpdate,
              }
          })
  
          return res.status(200).json(vendaDireta);
        
      } catch (error) {
          next(error);
          
      }

};

export const getAllVendaDireta = async (req, res, next) => {
    try {
           const vendaDireta = await prisma.venda_Direta.findMany({
               orderBy: {
                   nome: 'asc',
               },
               relationLoadStrategy: "join",
               include: {
                vendasDiretasColaboradores:{
                       include: {
                           user: {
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
           if(vendaDireta.length === 0){
               return res.status(200).json(['Nenhum ponto extra']);
           }
           res.status(200).json(vendaDireta);
           
       } catch (error) {
           next(error);
       }
};
