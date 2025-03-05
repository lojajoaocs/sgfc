import prisma from '../db/db.js';

export const getFuncao = async (req, res, next) => {
    const  { id: id } = req.body;
        
    try {
        const funcao = await prisma.funcao.findUnique({
            where:{
                id:id,
            },
            relationLoadStrategy: "join",
            include:{
                colaboradores: {
                    select: {
                        password: false,
                    }
                }

            },
        }).finally(async () => await prisma.$disconnect());
        if (!funcao) {
            const error =  new Error('funcao not found');
            next(error);
    
        }  
        res.status(200).json(funcao);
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
            ativo:ativo,
         },
     }).finally(async () => await prisma.$disconnect());
         
     
    if(funcao){

        res.status(201).json({
            _id:newRegister._id,
            nome:newRegister.nome,
            codigo:newRegister.codigo,
            nivelAcesso:newRegister.nivelAcesso,
            ativo:newRegister.ativo,
        })
     }else{
        return res.status(400).json({error :"Invalid User data"});
     }
   } catch (error) {
        next(error);
   }

}

export const deleteFuncao = async (req, res, next) => {
    try {
        const {id:_id} = req.body;
       
        await Funcao.findByIdAndDelete({_id});
        res.status(200).json({message:"Registro deletado"});
        
    } catch (error) {
        next(error);
       /*  console.log("Error in delete funcao FuncaoController", error);
        return res.status(500).json({ error: "Internal Server error" + error }); */
    }
};

export const updateFuncao = async (req, res, next) => {
    const { nome, codigo, nivelAcesso, ativo} = req.body;
    const {id:_id} = req.body;
    try {
        let funcao = await Funcao.findById(_id);
        
        if (!funcao) {
            return res.status(404).json({ error: "funcao not found" });
        }
              
        funcao.nome = nome || funcao.nome;
        funcao.codigo = codigo || funcao.codigo;
        funcao.nivelAcesso = nivelAcesso || funcao.nivelAcesso;
        funcao.ativo = ativo || funcao.ativo;

        funcao = await funcao.save();

        return res.status(200).json(funcao);
      
    } catch (error) {
        next(error);
       /*  console.log("Error in update catewgoriaDespesaController", error);
        return res.status(500).json({ error: "Internal Server error " + error}); */
        
    }
}

export const getAllFuncao = async (req, res, next) => {
    try {
        const funcao = await Funcao.find().sort({nome:1});

        if(funcao.length === 0){
            return res.status(200).json(['Nenhuma funcao']);
        }
        res.status(200).json(funcao);
        
    } catch (error) {
        next(error);
        /* console.log("Error in getAllFuncao no FuncaoController", error);
        return res.status(500).json({ error: "Internal Server error =>" + error}); */
        
    }
};