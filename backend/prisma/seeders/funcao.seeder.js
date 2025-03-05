import prisma from "../../db/db.js";

export default function funcaoSeed() {
    try {
        prisma.funcao.createMany({
            data: [
            {
                nome: "Administrador",
                codigo: "ADMIN",
                nivelAcesso: "ADMIN",
            },
            {
                nome: "Consultor 1",
                codigo: "CONSULTOR1",
                nivelAcesso: "CONSULTOR1",
            },
            {
                nome: "Consultor 2",
                codigo: "CONSULTOR2",
                nivelAcesso: "CONSULTOR2",
            },
            {
                nome: "Consultor Responsavel",
                codigo: "CONSULTOR_RESPONSAVEL",
                nivelAcesso: "CONSULTOR_RESPONSAVEL",
            },
            {
                nome: "Gerente",
                codigo: "GERENTE",
                nivelAcesso: "GERENTE",
            },
            {
                nome: "Consultor Lider",
                codigo: "CONSULTOR_LIDER",
                nivelAcesso: "CONSULTOR_LIDER",
            },
            {
                nome: "Supervisor",
                codigo: "SUPERVISOR",        
                nivelAcesso: "SUPERVISOR",
            }
        
        ]
        }).finally();
        
        return true;
        
    } catch (error) {
        console.error("Funcao seeding error:", error);
        return false;
    }

};
