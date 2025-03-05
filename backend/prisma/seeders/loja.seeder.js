import prisma from "../../db/db.js";

export default function lojaSeed() {
    try {
        prisma.loja.createMany({
            data: [
                {
                    nome: "Loja Exemplo 1",
                    codigo: "LOJA1",
                    regiao: "Sul",
                },
                {
                    nome: "Loja Exemplo 2",
                    codigo: "LOJA2",
                    regiao: "norte",
                },
                {
                    nome: "Loja Exemplo 3",
                    codigo: "LOJA3",
                    regiao: "Sul",
                },
           
        ]
        }).finally();
        
        return true;
        
    } catch (error) {
        console.error("Funcao seeding error:", error);
        return false;
    }

};
