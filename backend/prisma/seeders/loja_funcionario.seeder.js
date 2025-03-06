import prisma from "../../db/db.js";

export default async function lojaFuncionarioSeed() {
    
    const users = await prisma.user.findMany({
            select: {
                id: true,
            }
        }).finally();
    
    const lojas = await prisma.loja.findMany({
            select: {
                id: true,
            }
        }).finally();
    
    const admin = await prisma.funcao.findUnique({
        where: {
                codigo: "ADMIN",
            },
            select: {
                id: true,
            }
        }).finally();
    
    const consultor = await prisma.funcao.findUnique({
            where: {
                    codigo: "CONSULTOR1",
                },
                select: {
                    id: true,
                }
            }).finally();

    try {
        await prisma.lojaFuncionario.createMany({
            data: [
                {
                    loja_id: lojas[0].id,
                    user_id: users[0].id,
                    funcao_id: admin.id ,
                },
                {
                    loja_id: lojas[0].id,
                    user_id: users[1].id,
                    funcao_id: admin.id ,
                },
                {
                    loja_id: lojas[1].id,
                    user_id: users[2].id,
                    funcao_id: consultor.id ,
                }
           
        ]
        }).finally();
        
        return true;
        
    } catch (error) {
        console.error("Loja Funcionario seeding error:", error);
        return false;
    }

};
