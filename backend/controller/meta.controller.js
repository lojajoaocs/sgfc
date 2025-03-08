import prisma from '../db/db.js';
import { stringToCentsBRL } from '../services/moneytocents.service.js';

BigInt.prototype.toJSON = function () {
    const int = Number.parseInt(this.toString());
    return int ?? this.toString();
  };

export const getMeta = async (req, res, next) => {
    const { id } = req.body;
    try {
        const meta = await prisma.meta.findUnique({
            where: {
                id: id
            },
            relationLoadStrategy: "join",
            include: {
                metasIndividuais: true,
                loja: true,
            }
        });

        if (!meta) {
            return res.status(404).json({ error: "Meta not found" });
        } 
        return res.status(200).json(meta);

    } catch (error) {
        next(error);
    }
};

export const createMeta = async (req, res, next) => {
    
     const {nome, descricao, loja } = req.body;
          
     let { dataInicial, dataFinal, valor } = req.body;

     let mes_inicial = (new Date(dataInicial).getMonth()) + 1;
     let mes_final = new Date(dataFinal).getMonth()+1;
     let ano_inicial = new Date(dataInicial).getFullYear();
     let ano_final = new Date(dataFinal).getFullYear();
     const di = new Date(dataInicial);
     const df = new Date(dataFinal);

     if(typeof valor !== "string"){
        valor = valor.toString();
     }

     if(typeof valor ==="string"){
        valor = stringToCentsBRL(valor);
     }else{
        return res.status(400).json({error :"Invalid Valor data"});
     }

    try {
        //const valorBRL=centsToMoneyBRL(valor)
        
        const newRegister = await prisma.meta.create({
            data: {
                nome: nome,
                descricao: descricao,
                valor: valor,
                data_inicial: di,
                data_final: df,
                mes_inicial: mes_inicial,
                mes_final: mes_final,
                ano_inicial: ano_inicial,
                ano_final: ano_final,
                loja: {connect: {id: loja}},
                }
        });

        return res.status(201).json(newRegister);
   } catch (error) {
        next(error);
   }
}

export const deleteMeta = async (req, res, next) => {
    try {
        const {id} = req.body;
       
        await prisma.meta.delete({
            where: {
                id: id
            },
        });
        return res.status(200).json({message:"Registro deletado"});
        
    } catch (error) {
        next(error);
    }
};

export const updateMeta = async (req, res, next) => {
    const {nome, descricao, mes_inicial, mes_final, ano_inicial, ano_final, loja} = req.body;
    let {id} = req.body;
    let { valor,dataInicial, dataFinal } = req.body;
    let lojaUpdate ={}

    try {

        if(loja){
             lojaUpdate.connect = {id: loja}
        }
                
        let meta = await prisma.meta.findUnique({
            where: {
                id: id
            },
        });

        if(dataInicial){
            dataInicial = new Date(dataInicial);
            mes_inicial = dataInicial.getMonth();
            ano_inicial = dataInicial.getFullYear();
        }

        if(dataFinal){
            dataFinal = new Date(dataFinal);
            mes_final = dataInicial.getMonth();
            ano_final = dataInicial.getFullYear();
        }

        if(valor){
            if(typeof valor ==="string" && !null){
                valor = stringToCentsBRL(valor);
            }else{
                return res.status(400).json({error :"Invalid Valor data"});
            }
        }

        meta = await prisma.meta.update({
            where: {
                id: id
            },
            data: {
                nome: nome || meta.nome,
                descricao: descricao || meta.descricao,
                valor: valor || meta.valor,
                data_inicial: dataInicial || meta.dataInicial,
                data_final: dataFinal || meta.dataFinal,
                mes_inicial: mes_inicial || meta.mes_inicial,
                mes_final: mes_final || meta.mes_final,
                ano_inicial: ano_inicial || meta.ano_inicial,
                ano_final: ano_final || meta.ano_final,
                loja:lojaUpdate
            }
        });

        return res.status(200).json(meta);

   } catch (error) {
        next(error);
   }
};

export const getAllMeta = async (req, res, next) => {
    try {
        const meta = await prisma.meta.findMany({
            orderBy: {
                nome: 'asc'
            },
            relationLoadStrategy: "join",
            include: {
                metasIndividuais: true,
                loja: true,
            }
        });

        if(meta.length === 0){
            return res.status(200).json(['Nenhuma meta']);
        }
        return res.status(200).json(meta);
        
    } catch (error) {
        next(error);
    }
};