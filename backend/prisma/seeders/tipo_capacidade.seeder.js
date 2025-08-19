import prisma from "../../db/db.js";

export default async function tipoCapacidadeSeed() {
    console.log("🔄 Seeding tipos de capacidade...");
    
    try {
        // Delete existing records first
        await prisma.Tipo_Capacidade.deleteMany({});
        console.log("🗑️ Registros existentes de tipos de capacidade removidos");

        // Define tipos based on capacidades.md categories
        const tiposData = [
            {
                codigo: "ADMIN",
                descricao: "Capacidades Administrativas - Acesso total ao sistema"
            },
            {
                codigo: "GERENCIAMENTO_USUARIOS", 
                descricao: "Gerenciamento de Usuários - CRUD e controle de acesso"
            },
            {
                codigo: "VISUALIZACAO_MENU",
                descricao: "Visualização de Menus - Controle de acesso aos menus e submenus"
            },
            {
                codigo: "REGISTROS_CAIXA",
                descricao: "Registros de Caixa - Gerenciamento de entradas financeiras"
            },
            {
                codigo: "REGISTROS_DESPESAS", 
                descricao: "Registros de Despesas - Gerenciamento de saídas financeiras"
            },
            {
                codigo: "VENDAS_CORPORATIVAS",
                descricao: "Vendas Corporativas - Gerenciamento de vendas VCG"
            },
            {
                codigo: "CADASTROS_FUNCOES",
                descricao: "Cadastro de Funções - CRUD de funções do sistema"
            },
            {
                codigo: "CADASTROS_LOJAS",
                descricao: "Cadastro de Lojas - CRUD de lojas e filiais"
            },
            {
                codigo: "CADASTROS_METAS",
                descricao: "Cadastro de Metas - CRUD de metas e objetivos"
            },
            {
                codigo: "CADASTROS_CAMPANHAS",
                descricao: "Cadastro de Campanhas - CRUD de campanhas promocionais"
            },
            {
                codigo: "PONTOS_EXTRAS",
                descricao: "Pontos Extras - Gerenciamento de pontos de venda adicionais"
            },
            {
                codigo: "DASHBOARD_VISUALIZACOES",
                descricao: "Dashboard e Visualizações - Acesso a relatórios e estatísticas"
            },
            {
                codigo: "AUTORIZACOES",
                descricao: "Autorizações e Capacidades - Gerenciamento do sistema de permissões"
            },
            // Legacy types removed - no capacities were assigned to them
        ];

        const createdTipos = await prisma.Tipo_Capacidade.createMany({
            data: tiposData
        });
        
        console.log(`✅ ${createdTipos.count} tipos de capacidade criados com sucesso!`);
        console.log("📋 Tipos organizados por categorias funcionais");
        return true;
        
    } catch (error) {
        console.error("❌ Erro ao criar tipos de capacidade:", error);
        throw error;
    }
};
