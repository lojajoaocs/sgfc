import { Regiao } from "@prisma/client";
import prisma from "../db/db.js";
import { objectIncludesLoja, objectIncludesLojaFull } from "../lib/utils/objecstIncludes.js";

export const getLoja = async (req, res, next) => {
    const { id } = req.body;
try {
    const loja = await prisma.loja.findUnique({
        where: {
            id: id
        },
        relationLoadStrategy: "join",
        include: objectIncludesLoja,
    });
    if (!loja) {
        return res.status(404).json({ error: "Loja not found" });
    }  
    res.status(200).json(loja);
} catch (error) {
    next(error);
   
}
};

export const createLoja = async (req, res, next) => {
    try {
        const {codigo, nome, endereco, cidade, estado, regiao, campanha_id} = req.body;
            
        
        const newRegister = await prisma.loja.create({
            data: {
                codigo: codigo,
                nome: nome,
                endereco: endereco,
                cidade: cidade,
                estado: estado,
                regiao: Regiao[regiao],
                campanha: {connect: {id: campanha_id}},
            }
        });

        return res.status(201).json(newRegister);

   } catch (error) {
        next(error);
       
   }
}

export const deleteLoja = async (req, res, next) => {
    try {
        const { id } = req.body;
       
        const loja = await prisma.loja.delete({
            where: {
                id: id
            }
        });
        if(!loja){
            return res.status(404).json({error:"Loja not found"});
        }

        return res.status(200).json({message:"Registro deletado"});
        
    } catch (error) {
        next(error);
        
    }
};

export const updateLoja = async (req, res, next) => {
    const { codigo, nome, endereco, cidade, estado, regiao, ativo, campanha_id} = req.body;
    const {id} = req.body;
    let campanhaUpdate = {};
    if(campanha_id){
        campanhaUpdate = {connect: {id: campanha_id}};
    }
    try {
        let loja = await prisma.loja.findUnique({
            where: {
                id: id
            },
            include: {
                colaboradores: true,
            }
        });
        
        if (!loja) {
            return res.status(404).json({ error: "Loja not found" });
        }

        loja = await prisma.loja.update({
            where: {
                id: id
            },
            data: {
                codigo: codigo || loja.codigo,
                nome: nome || loja.nome,
                endereco: endereco || loja.endereco,
                cidade: cidade || loja.cidade,
                estado: estado || loja.estado,
                regiao: Regiao[regiao] || loja.regiao,
                ativo: ativo === undefined ? loja.ativo : ativo,
                campanha: campanhaUpdate,
            },
            relationLoadStrategy: "join",
            include: objectIncludesLoja,
        });
              
        return res.status(200).json(loja);
      
    } catch (error) {
        next(error);
        
    }
}

export const getAllLoja = async (req, res, next) => {
    try {
        const loja = await prisma.loja.findMany({
            relationLoadStrategy: "join",
            include: objectIncludesLojaFull,
        });
        if(loja.length === 0){
            return res.status(200).json([]);
        }
        res.status(200).json(loja);
        
    } catch (error) {
        next(error);
        
    }
};

export const getLojaByUser = async (req, res, next) => {
    const { userId:id } = req.body;
try {
    const loja = await Loja.find({id:{$in:loja.colaboradores.usuario}}).populate({
        path:"colaboradores.usuario.",
        select:"-password",
    }).populate({
        path:"colaboradores.funcao",
    })
    if (!loja) {
        return res.status(404).json({ error: "Loja not found" });
    }  
    res.status(200).json(loja);
} catch (error) {
    next(error);
   
}
};
export const getAllUsersLoja = async (req, res, next) => {
    const { lojaId:id } = req.body;
try {
    const loja = await Loja.findById({id}).select('-colaboradores.funcao').populate({
        path:"colaboradores.usuario",
        select:"profileImg userName Fullname email displayName registrado ativo capacidades funcao",
        }).populate({
            path:"colaboradores.usuario.capacidades",
        }).lean();
        /* path:"colaboradores.usuario",
        select:" profileImg userName Fullname email displayName registrado ativo capacidades funcao",
        populate:{
            path:"capacidades",
        }, */
    
    if (!loja) {
        return res.status(404).json({ error: "Loja not found" });
    }
    const data=[];
    loja.colaboradores.forEach((colaborador) => {
        data.push(colaborador.usuario);
    })
    //console.log(data)
    res.status(200).json(data);
} catch (error) {
    next(error);
   
}
};
