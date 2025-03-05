import prisma from "../../db/db.js";

export default async function lojaSeed() {
    
    const users = await prisma.user.findMany({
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
                    regiao: "Sul",
                    colaboradores: users,
                },
                {
                    nome: "Loja Exemplo 2",
                    codigo: "LOJA2",
                    regiao: "norte",
                    colaboradores: [users[0]],
                },
                {
                    nome: "Loja Exemplo 3",
                    codigo: "LOJA3",
                    regiao: "Sul",
                    colaboradores: [users[0],users[2]],
                },
           
        ]
        }).finally();
        
        return true;
        
    } catch (error) {
        console.error("Funcao seeding error:", error);
        return false;
    }

};
