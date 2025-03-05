import prisma from "../../db/db.js";

export default async function capacidadeSeed() {

    const check = await prisma.capacidade.findMany().then((data) => {
        if (data.length > 0) {
           prisma.capacidade.deleteMany({}).finally();
        }
    }).catch((error) => {
        console.error("Busca tipo Capacidade pra ver se tem dados :", error);
        return false;       
    });
    
    const inserir = await prisma.tipo_Capacidade.findUnique({
        where: {
            codigo: "INSERIR",
            },
        select: {
            id: true,
        }
    }).then((data) => {
        return data.id;
    }).finally();

    const deletar = await prisma.tipo_Capacidade.findUnique({
        where: {
            codigo: "DELETAR",
            },
        select: {
            id: true,
        }
    }).then((data) => {
        return data.id;
    }).finally();

    const atualizar = await prisma.tipo_Capacidade.findUnique({
        where: {
            codigo: "ATUALIZAR",
            },
        select: {
            id: true,
        }
    }).then((data) => {
        return data.id;
    }).finally();

    const visualizar = await prisma.tipo_Capacidade.findUnique({
        where: {
            codigo: "VISUALIZAR",
            },
        select: {
            id: true,
        }
    }).then(  (data) => {
        return data.id;
    }).finally();

    const adm = await prisma.tipo_Capacidade.findUnique({
        where: {
            codigo: "ADMIN",
            },
        select: {
            id: true,
        }
    }).then( (data) => {
        return data.id;
    }).finally();
    
    try {
        await prisma.capacidade.createMany({
            data: [
            {
                descricao: "Inserir Capacidade",
                codigo: "INS_CAPACIDADE",
                tipo_capacidade_id: inserir,
               
            },
            {
                descricao: "Inserir Usuario",
                codigo: "INS_USUARIO",
                tipo_capacidade_id: inserir,
               
            }, {
                descricao: "Inserir Despesa",
                codigo: "INS_DESPESA",
                tipo_capacidade_id: inserir,
               
            },
            {
                descricao: "Inserir Caixa",
                codigo: "INS_CAIXA",
                tipo_capacidade_id: inserir,
               
            },
            {
                descricao: "inserir Funcao",
                codigo: "INS_FUNCAO",
                tipo_capacidade_id: inserir,
               
            },
            {
                descricao: "inserir Meta",
                codigo: "INS_META",
                tipo_capacidade_id: inserir,
               
            },
            {
                descricao: "inserir Meta Indiviual",
                codigo: "INS_META_INDIVIDUAL",
                tipo_capacidade_id: inserir,
               
            },
            {
                descricao: "inserir tipo despesa",
                codigo: "INS_TIPO_DESPESA",
                tipo_capacidade_id: inserir,
               
            },
            {
                descricao: "Capacidade de deleta usuario",
                codigo: "DEL_USER",
                tipo_capacidade_id: deletar,
               
            },
            {
                descricao: "Capacidade de atualizar usuario",
                codigo: "ATL_USER",
                tipo_capacidade_id: atualizar,

            },  
            {
                descricao: "Capacidade de visualizar usuario",
                codigo: "VIS_USER",
                tipo_capacidade_id: visualizar,

            },
            {
                descricao: "Capacidade de Administrador",
                codigo: "ADMIN",
                tipo_capacidade_id: adm,

            },
        ]
        }).finally();
        
        return true;
        
    } catch (error) {
        console.error("Tipo Capacidade seeding error:", error);
        return false;
    }

};
