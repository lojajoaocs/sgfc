import prisma from "../../db/db.js";

export default async function funcaoSeed() {
    console.log("🔄 Seeding funções...");
    
    try {
        // Delete existing records first
        await prisma.funcao.deleteMany({});
        console.log("🗑️ Registros existentes de funções removidos");

        const createdFuncoes = await prisma.funcao.createMany({
            data: [
            {
                nome: "Administrador",
                codigo: "ADMIN",
                nivel_acesso: "ADMIN",
            },
            {
                nome: "Consultor 1",
                codigo: "CONSULTOR1",
                nivel_acesso: "CONSULTOR1",
            },
            {
                nome: "Consultor 2",
                codigo: "CONSULTOR2",
                nivel_acesso: "CONSULTOR2",
            },
            {
                nome: "Consultor Responsavel",
                codigo: "CONSULTOR_RESPONSAVEL",
                nivel_acesso: "CONSULTOR_RESPONSAVEL",
            },
            {
                nome: "Gerente",
                codigo: "GERENTE",
                nivel_acesso: "GERENTE",
            },
            {
                nome: "Consultor Lider",
                codigo: "CONSULTOR_LIDER",
                nivel_acesso: "CONSULTOR_LIDER",
            },
            {
                nome: "Supervisor",
                codigo: "SUPERVISOR",        
                nivel_acesso: "SUPERVISOR",
            }
        ]
        });
        
        console.log(`✅ ${createdFuncoes.count} funções criadas com sucesso!`);
        return true;
        
    } catch (error) {
        console.error("❌ Erro ao criar funções:", error);
        throw error;
    }

};
