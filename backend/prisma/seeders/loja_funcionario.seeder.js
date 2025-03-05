import prisma from "../../db/db.js";

export default async function lojaFuncionarioSeed() {
    
    const users = await prisma.user.findMany({
            select: {
                id: true,
                funcao_id: true,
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
                    lojaId: lojas[0].id,
                    userId: users[0].id,
                    funcaoId: admin.id ,
                },
                {
                    lojaId: lojas[0].id,
                    userId: users[1].id,
                    funcaoId: admin.id ,
                },
                {
                    lojaId: lojas[1].id,
                    userId: users[2].id,
                    funcaoId: consultor.id ,
                }
           
        ]
        }).finally();
        
        return true;
        
    } catch (error) {
        console.error("Loja Funcionario seeding error:", error);
        return false;
    }

};
