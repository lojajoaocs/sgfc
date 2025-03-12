import { Regiao } from "@prisma/client";
import prisma from "../../db/db.js";

export default async function lojaSeed() {

    const check = await prisma.loja.findMany().then((data) => {
                if (data.length > 0) {
                   
                    prisma.loja.deleteMany().finally();
                }
            }).catch((error) => {
                console.error("Busca loja Seed Loja pra ver se tem dados :", error);
                return false;       
            });
    
    const users = await prisma.user.findMany({
                select: {
                    id: true,
                }
             }).then(async (data) => {
                return data;
             }).finally();
    
    const campanha = await prisma.campanha.findFirst({
                select: {
                    id: true,
                }
             }).then(async (data) => {
                return data;
             }).finally();


    try {
        prisma.loja.createMany({
            data: [
                {
                    nome: "Loja Exemplo 1",
                    codigo: "LOJA1",
                    regiao: Regiao.Sul,
                    campanha_id: campanha.id,

                },
                {
                    nome: "Loja Exemplo 2",
                    codigo: "LOJA2",
                    regiao: Regiao.Norte,
                    campanha_id: campanha.id,
                },
                {
                    nome: "Loja Exemplo 3",
                    codigo: "LOJA3",
                    regiao: Regiao.Sul,
                    campanha_id: campanha.id,
                },
           
        ]
        }).finally();
        
        return true;
        
    } catch (error) {
        console.error("Loja seeding error:", error);
        return false;
    }

};
