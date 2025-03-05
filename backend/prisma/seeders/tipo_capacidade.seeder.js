import prisma from "../../db/db.js";

export default async function tipoCapacidadeSeed() {
    
    const check = await prisma.tipo_Capacidade.findMany().then((data) => {
            if (data.length > 0) {
                (async()=> await prisma.capacidade.findMany().then((data) => {
                    if (data.length > 0){
                       (async () =>await prisma.capacidade.deleteMany().finally());
                    }
                }))
                (async () =>await prisma.tipo_Capacidade.deleteMany().finally());
            }
        }).catch((error) => {
            console.error("Busca tipo Capacidade pra ver se tem dados :", error);
            return false;       
        });

    try {
        prisma.tipo_Capacidade.createMany({
            data: [
            {
                descricao: "Capacidade de inserir/gravar",
                codigo: "INSERIR",
               
            },
            {
                descricao: "Capacidade de deletar",
                codigo: "DELETAR",
               
            },
            {
                descricao: "Capacidade de atualizar",
                codigo: "ATUALIZAR",

            },  
            {
                descricao: "Capacidade de visualizar",
                codigo: "VISUALIZAR",

            },
            {
                descricao: "Administrador",
                codigo: "ADMIN",

            },
        ]
        }).finally();
        
        return true;
        
    } catch (error) {
        console.error("Tipo Capacidade seeding error:", error);
        return false;
    }

};
