import prisma from "../../db/db.js";

export default async function capacidadeSeed() {
    console.log("🔄 Seeding capacidades...");

    try {
        // Check if capacidades already exist
        const existingCount = await prisma.capacidade.count();
        if (existingCount > 0) {
            console.log(`📊 ${existingCount} capacidades já existem no banco. Pulando seed para preservar relações com usuários.`);
            console.log("💡 Para forçar recriação, execute: npx prisma db push --force-reset --accept-data-loss");
            return true;
        }

        // Get tipos de capacidade
        const tiposCapacidade = await prisma.tipo_capacidade.findMany({
            select: { id: true, codigo: true }
        });

        const tipoMap = {};
        tiposCapacidade.forEach(tipo => {
            tipoMap[tipo.codigo] = tipo.id;
        });

        const requiredTypes = ['ADMIN', 'GERENCIAMENTO_USUARIOS', 'VISUALIZACAO_MENU', 'REGISTROS_CAIXA', 'REGISTROS_DESPESAS', 'VENDAS_CORPORATIVAS', 'CADASTROS_FUNCOES', 'CADASTROS_LOJAS', 'CADASTROS_METAS', 'CADASTROS_CAMPANHAS', 'PONTOS_EXTRAS', 'DASHBOARD_VISUALIZACOES', 'AUTORIZACOES'];
        const missingTypes = requiredTypes.filter(type => !tipoMap[type]);
        
        if (missingTypes.length > 0) {
            console.log(`⚠️ Tipos de capacidade não encontrados: ${missingTypes.join(', ')}. Execute o seed de tipos de capacidade primeiro.`);
            return false;
        }

        // Define capacidades organized by categories from capacidades.md
        const capacidadesData = [
            // === CAPACIDADES BASE ===
            { codigo: "ADMIN", descricao: "Administrador Total do Sistema", tipo: "ADMIN" },

            // === GERENCIAMENTO DE USUÁRIOS ===
            { codigo: "ALL-USERS", descricao: "Visualizar Todos os Usuários", tipo: "GERENCIAMENTO_USUARIOS" },
            { codigo: "CREATE_USER", descricao: "Criar Novos Usuários", tipo: "GERENCIAMENTO_USUARIOS" },
            { codigo: "EDIT_USER", descricao: "Editar Dados de Usuários", tipo: "GERENCIAMENTO_USUARIOS" },
            { codigo: "DELETE_USER", descricao: "Excluir Usuários", tipo: "GERENCIAMENTO_USUARIOS" },
            { codigo: "UPDATE_USER_STATUS", descricao: "Alterar Status Ativo/Inativo", tipo: "GERENCIAMENTO_USUARIOS" },
            { codigo: "ALL-USERS-STATUS", descricao: "Gerenciar Status de Todos os Usuários", tipo: "GERENCIAMENTO_USUARIOS" },
            { codigo: "EDIT-OTHER-USERS", descricao: "Editar Dados de Outros Usuários", tipo: "GERENCIAMENTO_USUARIOS" },
            { codigo: "COD2", descricao: "Permissão Especial para Usuários (Legacy)", tipo: "ADMIN" },

            // === GERENCIAMENTO DE MENU/VISUALIZAÇÃO ===
            { codigo: "VIEW-ALL-MENU", descricao: "Visualizar Todos os Menus", tipo: "VISUALIZACAO_MENU" },
            { codigo: "VIEW-MENU-DASHBOARD", descricao: "Acesso ao Menu Dashboard", tipo: "VISUALIZACAO_MENU" },
            { codigo: "VIEW-MENU-USERS", descricao: "Acesso ao Menu Usuários", tipo: "VISUALIZACAO_MENU" },
            { codigo: "VIEW-MENU-REPORTS", descricao: "Acesso ao Menu Relatórios", tipo: "VISUALIZACAO_MENU" },
            { codigo: "VIEW-MENU-STATISTICS", descricao: "Acesso ao Menu Estatísticas", tipo: "VISUALIZACAO_MENU" },
            { codigo: "VIEW-MENU-SETTINGS", descricao: "Acesso ao Menu Configurações", tipo: "VISUALIZACAO_MENU" },
            { codigo: "VIEW-MENU-CADASTROS", descricao: "Acesso ao Menu Cadastros", tipo: "VISUALIZACAO_MENU" },
            { codigo: "VIEW-MENU-CAIXAS", descricao: "Acesso ao Menu Caixas", tipo: "VISUALIZACAO_MENU" },
            { codigo: "VIEW-MENU-DESPESAS", descricao: "Acesso ao Menu Despesas", tipo: "VISUALIZACAO_MENU" },

            // === CADASTROS - SUBMENUS ===
            { codigo: "VIEW-MENU-CADASTROS-FUNCOES", descricao: "Submenu Funções", tipo: "CADASTROS_FUNCOES" },
            { codigo: "VIEW-MENU-CADASTROS-LOJAS", descricao: "Submenu Lojas", tipo: "CADASTROS_LOJAS" },
            { codigo: "VIEW-MENU-CADASTROS-METAS", descricao: "Submenu Metas", tipo: "CADASTROS_METAS" },
            { codigo: "VIEW-MENU-CADASTROS-METAS-INDIVIDUAIS", descricao: "Submenu Metas Individuais", tipo: "CADASTROS_METAS" },
            { codigo: "VIEW-MENU-CADASTROS-PONTOS-EXTRAS", descricao: "Submenu Pontos Extras", tipo: "PONTOS_EXTRAS" },
            { codigo: "VIEW-MENU-CADASTROS-TIPOS-DESPESAS", descricao: "Submenu Tipos de Despesas", tipo: "REGISTROS_DESPESAS" },
            { codigo: "VIEW-MENU-CADASTROS-VENDAS-CORPORATIVAS", descricao: "Submenu Vendas Corporativas", tipo: "VENDAS_CORPORATIVAS" },
            { codigo: "VIEW-MENU-CADASTROS-PERMISSOES", descricao: "Submenu Permissões", tipo: "AUTORIZACOES" },

            // === CAIXAS - SUBMENUS ===
            { codigo: "VIEW-MENU-CAIXAS-REGISTROS", descricao: "Submenu Registros de Caixa", tipo: "REGISTROS_CAIXA" },
            { codigo: "VIEW-MENU-CAIXAS-PONTOS-EXTRAS", descricao: "Submenu Caixa Pontos Extras", tipo: "PONTOS_EXTRAS" },
            { codigo: "VIEW-MENU-CAIXAS-VCG", descricao: "Submenu Caixa VCG", tipo: "VENDAS_CORPORATIVAS" },

            // === DESPESAS - SUBMENUS ===
            { codigo: "VIEW-MENU-DESPESAS-REGISTROS", descricao: "Submenu Registros de Despesas", tipo: "REGISTROS_DESPESAS" },
            { codigo: "VIEW-MENU-DESPESAS-PONTOS-EXTRAS", descricao: "Submenu Despesas Pontos Extras", tipo: "PONTOS_EXTRAS" },
            { codigo: "VIEW-MENU-DESPESAS-VCG", descricao: "Submenu Despesas VCG", tipo: "VENDAS_CORPORATIVAS" },

            // === USUÁRIOS - SUBMENUS ===
            { codigo: "VIEW-MENU-USERS-ALL", descricao: "Submenu Todos os Usuários", tipo: "GERENCIAMENTO_USUARIOS" },

            // === REGISTROS DE CAIXA ===
            { codigo: "ALL-REGISTROS-CAIXAS", descricao: "Acesso Total aos Registros de Caixa", tipo: "REGISTROS_CAIXA" },
            { codigo: "SUMMARIES-REGISTRO-CAIXA", descricao: "Visualizar Resumos de Caixa", tipo: "REGISTROS_CAIXA" },
            { codigo: "ALL-SUMMARIES", descricao: "Visualizar Todos os Resumos", tipo: "DASHBOARD_VISUALIZACOES" },
            { codigo: "ADD-REGISTRO-CAIXA", descricao: "Adicionar Registros de Caixa", tipo: "REGISTROS_CAIXA" },
            { codigo: "EDIT-REGISTRO-CAIXA", descricao: "Editar Registros de Caixa", tipo: "REGISTROS_CAIXA" },
            { codigo: "DELETE-REGISTRO-CAIXA", descricao: "Excluir Registros de Caixa", tipo: "REGISTROS_CAIXA" },
            { codigo: "EXPORT-REGISTRO-CAIXA", descricao: "Exportar Dados de Caixa", tipo: "REGISTROS_CAIXA" },
            { codigo: "CREATE_CAIXA", descricao: "Criar Registros de Caixa", tipo: "REGISTROS_CAIXA" },
            { codigo: "EDIT_CAIXA", descricao: "Editar Registros de Caixa", tipo: "REGISTROS_CAIXA" },
            { codigo: "DELETE_CAIXA", descricao: "Excluir Registros de Caixa", tipo: "REGISTROS_CAIXA" },
            { codigo: "GERENCIAR_CAIXA", descricao: "Gerenciar Sistema de Caixa", tipo: "REGISTROS_CAIXA" },
            { codigo: "VIEW_CAIXA", descricao: "Visualizar Dados de Caixa", tipo: "REGISTROS_CAIXA" },
            { codigo: "EDIT_SISTEMA_CAIXA", descricao: "Editar Configurações do Sistema de Caixa", tipo: "REGISTROS_CAIXA" },

            // === REGISTROS DE CAIXA - VENDA CORPORATIVA ===
            { codigo: "ALL-REGISTROS-CAIXAS-VENDA-CORPORATIVA", descricao: "Acesso Total", tipo: "VENDAS_CORPORATIVAS" },
            { codigo: "SUMMARIES-REGISTRO-CAIXA-VENDA-CORPORATIVA", descricao: "Resumos", tipo: "VENDAS_CORPORATIVAS" },
            { codigo: "ADD-REGISTRO-CAIXA-VENDA-CORPORATIVA", descricao: "Adicionar", tipo: "VENDAS_CORPORATIVAS" },
            { codigo: "EDIT-REGISTRO-CAIXA-VENDA-CORPORATIVA", descricao: "Editar", tipo: "VENDAS_CORPORATIVAS" },
            { codigo: "DELETE-REGISTRO-CAIXA-VENDA-CORPORATIVA", descricao: "Excluir", tipo: "VENDAS_CORPORATIVAS" },
            { codigo: "EXPORT-REGISTRO-CAIXA-VENDA-CORPORATIVA", descricao: "Exportar", tipo: "VENDAS_CORPORATIVAS" },

            // === REGISTROS DE DESPESAS ===
            { codigo: "CREATE_DESPESA", descricao: "Criar Despesas", tipo: "REGISTROS_DESPESAS" },
            { codigo: "EDIT_DESPESA", descricao: "Editar Despesas", tipo: "REGISTROS_DESPESAS" },
            { codigo: "DELETE_DESPESA", descricao: "Excluir Despesas", tipo: "REGISTROS_DESPESAS" },
            { codigo: "GERENCIAR_DESPESAS", descricao: "Gerenciar Sistema de Despesas", tipo: "REGISTROS_DESPESAS" },

            // === GERENCIAMENTO DE DADOS ===
            { codigo: "GERENCIAR_PAGAMENTOS", descricao: "Gerenciar Sistema de Pagamentos", tipo: "ADMIN" },
            { codigo: "GERENCIAR_SISTEMA", descricao: "Gerenciar Configurações do Sistema", tipo: "ADMIN" },
            { codigo: "GERENCIAR_VENDAS_CORPORATIVAS", descricao: "Gerenciar Vendas Corporativas", tipo: "VENDAS_CORPORATIVAS" },

            // === VENDAS CORPORATIVAS ===
            { codigo: "CREATE_VENDA_CORPORATIVA", descricao: "Criar Vendas Corporativas", tipo: "VENDAS_CORPORATIVAS" },
            { codigo: "EDIT_VENDA_CORPORATIVA", descricao: "Editar Vendas Corporativas", tipo: "VENDAS_CORPORATIVAS" },
            { codigo: "DELETE_VENDA_CORPORATIVA", descricao: "Excluir Vendas Corporativas", tipo: "VENDAS_CORPORATIVAS" },
            { codigo: "UPDATE_STATUS", descricao: "Atualizar Status de Vendas", tipo: "VENDAS_CORPORATIVAS" },
            { codigo: "VIEW_VENDA_CORPORATIVA_DETAILS", descricao: "Visualizar Detalhes", tipo: "VENDAS_CORPORATIVAS" },

            // === FUNÇÕES ===
            { codigo: "CREATE_FUNCAO", descricao: "Criar Funções", tipo: "CADASTROS_FUNCOES" },
            { codigo: "EDIT_FUNCAO", descricao: "Editar Funções", tipo: "CADASTROS_FUNCOES" },
            { codigo: "DELETE_FUNCAO", descricao: "Excluir Funções", tipo: "CADASTROS_FUNCOES" },
            { codigo: "VIEW_FUNCAO_DETAILS", descricao: "Visualizar Detalhes de Funções", tipo: "CADASTROS_FUNCOES" },

            // === LOJAS ===
            { codigo: "CREATE_LOJA", descricao: "Criar Lojas", tipo: "CADASTROS_LOJAS" },
            { codigo: "EDIT_LOJA", descricao: "Editar Lojas", tipo: "CADASTROS_LOJAS" },
            { codigo: "DELETE_LOJA", descricao: "Excluir Lojas", tipo: "CADASTROS_LOJAS" },
            { codigo: "TOGGLE_LOJA", descricao: "Ativar/Desativar Lojas", tipo: "CADASTROS_LOJAS" },
            { codigo: "ALL-STORES", descricao: "Acesso a Todas as Lojas", tipo: "CADASTROS_LOJAS" },
            { codigo: "ALL-STORE", descricao: "Visualizar Todas as Lojas", tipo: "CADASTROS_LOJAS" },
            { codigo: "VIEW-STORE-SUMMARY", descricao: "Resumo de Performance das Lojas", tipo: "DASHBOARD_VISUALIZACOES" },
            { codigo: "VIEW-STORE-PERFORMANCE", descricao: "Performance Detalhada das Lojas", tipo: "DASHBOARD_VISUALIZACOES" },
            { codigo: "ALL-STORE-PE", descricao: "Acesso Total a Pontos Extras das Lojas", tipo: "PONTOS_EXTRAS" },

            // === METAS ===
            { codigo: "CREATE_META", descricao: "Criar Metas", tipo: "CADASTROS_METAS" },
            { codigo: "EDIT_META", descricao: "Editar Metas", tipo: "CADASTROS_METAS" },
            { codigo: "DELETE_META", descricao: "Excluir Metas", tipo: "CADASTROS_METAS" },
            { codigo: "EXPORT_META", descricao: "Exportar Dados de Metas", tipo: "CADASTROS_METAS" },

            // === METAS INDIVIDUAIS ===
            { codigo: "ALL-META-INDIVIDUAL", descricao: "Acesso Total a Metas Individuais", tipo: "CADASTROS_METAS" },
            { codigo: "CREATE_META_INDIVIDUAL", descricao: "Criar Metas Individuais", tipo: "CADASTROS_METAS" },
            { codigo: "EDIT_META_INDIVIDUAL", descricao: "Editar Metas Individuais", tipo: "CADASTROS_METAS" },
            { codigo: "ALL-META-INDIVIDUAL-EDIT", descricao: "Editar Todas as Metas Individuais", tipo: "CADASTROS_METAS" },
            { codigo: "ALL_LOJAS_METAS_INDIVIDUAIS", descricao: "Acesso a Metas Individuais de Todas as Lojas", tipo: "CADASTROS_METAS" },
            
            // === HISTÓRICO DE VENDAS INDIVIDUAIS ===
            { codigo: "INSERIR_ALL_HISTORICO_VENDAS", descricao: "Inserir Histórico de Vendas de Qualquer Usuário", tipo: "CADASTROS_METAS" },
            { codigo: "INSERIR_ALL_HISTORICO_VENDAS_LOJAS", descricao: "Inserir Histórico de Vendas em Todas as Lojas", tipo: "CADASTROS_METAS" },
            { codigo: "INSERIR_MULTIPLO_HISTORICO_VENDAS", descricao: "Inserir Múltiplos Históricos de Vendas", tipo: "CADASTROS_METAS" },
            { codigo: "VIEW_ALL_USERS_HISTORICO_VENDA_INDIVIDUAL", descricao: "Ver Histórico de Vendas de Todos os Usuários da Loja", tipo: "CADASTROS_METAS" },
            { codigo: "VIEW_ALL_USERS_LOJAS_HISTORICO_VENDA_INDIVIDUAL", descricao: "Ver Histórico de Vendas de Todos os Usuários de Todas as Lojas", tipo: "CADASTROS_METAS" },
            
            { codigo: "DELETE_META_INDIVIDUAL", descricao: "Excluir Metas Individuais", tipo: "CADASTROS_METAS" },
            { codigo: "ALL-META-INDIVIDUAL-DELETE", descricao: "Excluir Todas as Metas Individuais", tipo: "CADASTROS_METAS" },
            { codigo: "UPDATE_META_INDIVIDUAL_STATUS", descricao: "Atualizar Status das Metas", tipo: "CADASTROS_METAS" },
            { codigo: "EXPORT_META_INDIVIDUAL", descricao: "Exportar Dados de Metas Individuais", tipo: "CADASTROS_METAS" },

            // === CAMPANHAS ===
            { codigo: "CREATE_CAMPANHA", descricao: "Criar Campanhas", tipo: "CADASTROS_CAMPANHAS" },
            { codigo: "EDIT_CAMPANHA", descricao: "Editar Campanhas", tipo: "CADASTROS_CAMPANHAS" },
            { codigo: "DELETE_CAMPANHA", descricao: "Excluir Campanhas", tipo: "CADASTROS_CAMPANHAS" },
            { codigo: "TOGGLE_CAMPANHA", descricao: "Ativar/Desativar Campanhas", tipo: "CADASTROS_CAMPANHAS" },
            { codigo: "ALL-CAMPANHAS", descricao: "Acesso Total a Campanhas", tipo: "CADASTROS_CAMPANHAS" },
            { codigo: "EXPORT_CAMPANHA", descricao: "Exportar Dados de Campanhas", tipo: "CADASTROS_CAMPANHAS" },

            // === PONTOS EXTRAS ===
            { codigo: "CREATE_PONTO_EXTRA", descricao: "Criar Pontos Extras", tipo: "PONTOS_EXTRAS" },
            { codigo: "EDIT_PONTO_EXTRA", descricao: "Editar Pontos Extras", tipo: "PONTOS_EXTRAS" },
            { codigo: "DELETE_PONTO_EXTRA", descricao: "Excluir Pontos Extras", tipo: "PONTOS_EXTRAS" },
            { codigo: "TOGGLE_PONTO_EXTRA", descricao: "Ativar/Desativar Pontos Extras", tipo: "PONTOS_EXTRAS" },

            // === DASHBOARD E VISUALIZAÇÕES ===
            { codigo: "ALL-REGISTRO-CAIXA-VIEW", descricao: "Visualizar Todos os Registros de Caixa", tipo: "DASHBOARD_VISUALIZACOES" },
            { codigo: "REGISTRO-CAIXA-VIEW", descricao: "Visualizar Registros de Caixa Específicos", tipo: "DASHBOARD_VISUALIZACOES" },
            { codigo: "VIEW-RECENT-ACTIVITY", descricao: "Visualizar Atividade Recente", tipo: "DASHBOARD_VISUALIZACOES" },

            // === AUTORIZAÇÕES E CAPACIDADES ===
            { codigo: "MANAGE_CAPACIDADES", descricao: "Gerenciar Capacidades do Sistema", tipo: "AUTORIZACOES" },
            { codigo: "MANAGE-AUTHORIZATION", descricao: "Gerenciar Autorizações", tipo: "AUTORIZACOES" },
            { codigo: "ALL-AUTHORIZATION", descricao: "Acesso Total a Autorizações", tipo: "AUTORIZACOES" }
        ];

        console.log(`📊 Criando ${capacidadesData.length} capacidades organizadas por categoria...`);

        // Create all capacidades
        const createdCapacidades = await prisma.capacidade.createMany({
            data: capacidadesData.map(cap => ({
                codigo: cap.codigo,
                descricao: cap.descricao,
                tipo_capacidade_id: tipoMap[cap.tipo],
                ativo: true
            }))
        });
        
        console.log(`✅ ${createdCapacidades.count} capacidades criadas com sucesso!`);
        console.log("📋 Capacidades organizadas por categorias conforme capacidades.md");
        return true;
        
    } catch (error) {
        console.error("❌ Erro ao criar capacidades:", error);
        throw error;
    }
};
