import prisma from "../../db/db.js";

export default async function lojaFuncionarioSeed() {
    console.log("🔄 Seeding loja funcionarios...");
    
    try {
        // Delete existing records first
        await prisma.loja_funcionario.deleteMany({});
        console.log("🗑️ Registros existentes de loja funcionarios removidos");

        const users = await prisma.user.findMany({
            select: {
                id: true,
            }
        });
        
        const lojas = await prisma.Loja.findMany({
            select: {
                id: true,
            }
        });
        
        const admin = await prisma.funcao.findUnique({
            where: {
                codigo: "ADMIN",
            },
            select: {
                id: true,
            }
        });
        
        const consultor = await prisma.funcao.findUnique({
            where: {
                codigo: "CONSULTOR1",
            },
            select: {
                id: true,
            }
        });

        if (!users.length || !lojas.length || !admin || !consultor) {
            console.log("⚠️ Dados dependentes não encontrados. Execute os seeds de users, lojas e funções primeiro.");
            return false;
        }

        const createdLojaFuncionarios = await prisma.loja_funcionario.createMany({
            data: [
                {
                    loja_id: lojas[0].id,
                    user_id: users[0].id,
                    funcao_id: admin.id,
                },
                {
                    loja_id: lojas[0].id,
                    user_id: users[1].id,
                    funcao_id: admin.id,
                },
                ...(lojas[1] && users[2] ? [{
                    loja_id: lojas[1].id,
                    user_id: users[2].id,
                    funcao_id: consultor.id,
                }] : [])
            ]
        });
        
        console.log(`✅ ${createdLojaFuncionarios.count} loja funcionarios criados com sucesso!`);
        return true;
        
    } catch (error) {
        console.error("❌ Erro ao criar loja funcionarios:", error);
        throw error;
    }

};
