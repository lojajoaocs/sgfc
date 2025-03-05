import prisma from "../../db/db.js";

export default async function funcaoSeed() {
    
    const check = await prisma.funcao.findMany().then((data) => {
        if (data.length > 0) {
           prisma.funcao.deleteMany().finally();
        }
    }).catch((error) => {
        console.error("Busca tipo Capacidade pra ver se tem dados :", error);
        return false;       
    });

    try {
        await prisma.funcao.createMany({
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
        }).finally();
        
        return true;
        
    } catch (error) {
        console.error("Funcao seeding error:", error);
        return false;
    }

};
