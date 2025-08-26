import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

// Load environment FIRST
dotenv.config();
console.log('DATABASE_URL loaded:', !!process.env.DATABASE_URL);

if (!process.env.DATABASE_URL) {
    console.error('❌ DATABASE_URL not found in environment variables');
    process.exit(1);
}

// Create Prisma client 
const prisma = new PrismaClient();

// Safe seeder functions
import tipoCapacidadeSeed from "./backend/prisma/seeders/tipo_capacidade.seeder.js";
import capacidadeSeed from "./backend/prisma/seeders/capacidade.seeder.js";
import tipoPagamentoSeed from "./backend/prisma/seeders/tipo_pagamento.seeder.js";
import categoriaPagamentoSeed from "./backend/prisma/seeders/categoria_pagamento.seeder.js";

async function seedProductionSafe() {
  try {
    console.log('🛡️  Iniciando seed SEGURO para PRODUÇÃO...');
    console.log('🔍 Verificando dados existentes antes de fazer alterações...\n');

    // Test connection
    await prisma.$connect();
    console.log('✅ Conexão com banco de dados estabelecida');

    // 1. Check and seed Campanhas (safe)
    console.log('\n📋 1/10 - Verificando campanhas...');
    const existingCampanhas = await prisma.campanha.count();
    
    if (existingCampanhas === 0) {
      await prisma.campanha.create({
        data: {
          nome: "Campanha Inicial",
          descricao: "CAMP_INICIAL"
        }
      });
      console.log('✅ Campanha inicial criada');
    } else {
      console.log(`ℹ️  ${existingCampanhas} campanha(s) já existem - pulando`);
    }

    // 2. Check and seed Tipos de Capacidade (safe)
    console.log('\n📋 2/10 - Verificando tipos de capacidade...');
    const existingTipos = await prisma.tipo_capacidade.count();
    
    if (existingTipos < 13) {
      console.log(`🔄 Encontrados ${existingTipos} tipos, atualizando para estrutura moderna...`);
      await tipoCapacidadeSeed();
      console.log('✅ Tipos de capacidade atualizados com segurança');
    } else {
      console.log(`ℹ️  ${existingTipos} tipos de capacidade já existem - verificando integridade`);
      
      // Check for required types
      const requiredTypes = ['ADMIN', 'GERENCIAMENTO_USUARIOS', 'VISUALIZACAO_MENU'];
      const missingTypes = [];
      
      for (const typeCode of requiredTypes) {
        const exists = await prisma.tipo_capacidade.findFirst({
          where: { codigo: typeCode }
        });
        if (!exists) {
          missingTypes.push(typeCode);
        }
      }
      
      if (missingTypes.length > 0) {
        console.log(`⚠️  Tipos faltantes detectados: ${missingTypes.join(', ')}`);
        console.log('🔄 Executando atualização segura...');
        await tipoCapacidadeSeed();
      } else {
        console.log('✅ Todos os tipos essenciais estão presentes');
      }
    }

    // 3. Check and seed Capacidades (safe)
    console.log('\n📋 3/10 - Verificando capacidades...');
    const existingCapacidades = await prisma.capacidade.count();
    
    if (existingCapacidades < 50) {
      console.log(`🔄 Encontradas ${existingCapacidades} capacidades, atualizando para estrutura moderna...`);
      await capacidadeSeed();
      console.log('✅ Capacidades atualizadas com segurança');
    } else {
      console.log(`ℹ️  ${existingCapacidades} capacidades já existem - verificando ADMIN`);
      
      // Ensure ADMIN capacity exists
      const adminCapacity = await prisma.capacidade.findFirst({
        where: { codigo: 'ADMIN' }
      });
      
      if (!adminCapacity) {
        console.log('⚠️  Capacidade ADMIN não encontrada - criando...');
        const adminType = await prisma.tipo_capacidade.findFirst({
          where: { codigo: 'ADMIN' }
        });
        
        if (adminType) {
          await prisma.capacidade.create({
            data: {
              codigo: 'ADMIN',
              descricao: 'Administrador Total do Sistema',
              tipo_capacidade_id: adminType.id,
              ativo: true
            }
          });
          console.log('✅ Capacidade ADMIN criada');
        }
      } else {
        console.log('✅ Capacidade ADMIN presente');
      }

      // Check for new vendas capacidades
      const vendasCapacidades = [
        'INSERIR_ALL_HISTORICO_VENDAS',
        'INSERIR_ALL_HISTORICO_VENDAS_LOJAS', 
        'VIEW_ALL_USERS_HISTORICO_VENDA_INDIVIDUAL',
        'VIEW_ALL_USERS_LOJAS_HISTORICO_VENDA_INDIVIDUAL'
      ];

      const metasType = await prisma.tipo_capacidade.findFirst({
        where: { codigo: 'CADASTROS_METAS' }
      });

      if (metasType) {
        let adicionadas = 0;
        for (const codigo of vendasCapacidades) {
          const existing = await prisma.capacidade.findFirst({
            where: { codigo }
          });
          
          if (!existing) {
            await prisma.capacidade.create({
              data: {
                codigo,
                descricao: getDescricaoForCodigo(codigo),
                tipo_capacidade_id: metasType.id,
                ativo: true
              }
            });
            adicionadas++;
          }
        }
        
        if (adicionadas > 0) {
          console.log(`✅ ${adicionadas} novas capacidades de vendas adicionadas`);
        } else {
          console.log('✅ Todas as capacidades de vendas já existem');
        }
      }
    }

    // 4. Check and seed Funções (safe)
    console.log('\n📋 4/10 - Verificando Funções...');
    const existingFuncoes = await prisma.funcao.count();
    
    if (existingFuncoes === 0) {
      const funcoes = [
        { nome: "Administrador", codigo: "ADMIN", nivel_acesso: "ADMIN" },
        { nome: "Consultor 1", codigo: "CONSULTOR1", nivel_acesso: "CONSULTOR1" },
        { nome: "Consultor 2", codigo: "CONSULTOR2", nivel_acesso: "CONSULTOR2" },
        { nome: "Consultor Responsavel", codigo: "CONSULTOR_RESPONSAVEL", nivel_acesso: "CONSULTOR_RESPONSAVEL" },
        { nome: "Gerente", codigo: "GERENTE", nivel_acesso: "GERENTE" },
        { nome: "Consultor Lider", codigo: "CONSULTOR_LIDER", nivel_acesso: "CONSULTOR_LIDER" },
        { nome: "Supervisor", codigo: "SUPERVISOR", nivel_acesso: "SUPERVISOR" },
      ];
      
      await prisma.funcao.createMany({ data: funcoes });
      console.log('✅ Funções criadas');
    } else {
      console.log(`ℹ️  ${existingFuncoes} função(ões) já existem - pulando`);
    }

    // 5. Check and seed Default Users (safe)
    console.log('\n📋 5/10 - Verificando usuários padrão...');
    const defaultUsers = [
      { email: "admin@admin.com", username: "admin" },
      { email: "consultor@admin.com", username: "consultor" },
      { email: "user@admin.com", username: "user" }
    ];
    
    const password = "123456";
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    let usersCreated = 0;
    
    for (const defaultUser of defaultUsers) {
      const existingUser = await prisma.user.findFirst({
        where: {
          OR: [
            { email: defaultUser.email },
            { username: defaultUser.username }
          ]
        }
      });
      
      if (!existingUser) {
        await prisma.user.create({
          data: {
            email: defaultUser.email,
            username: defaultUser.username,
            password: hashedPassword
          }
        });
        usersCreated++;
        console.log(`  ✅ usuário ${defaultUser.username} criado`);
      } else {
        console.log(`  ℹ️  usuário ${defaultUser.username} já existe`);
      }
    }
    
    if (usersCreated > 0) {
      console.log(`✅ ${usersCreated} novos usuários criados`);
    } else {
      console.log('✅ Todos os usuários padrão já existem');
    }

    // 5.1. Ensure users have ADMIN capacity (safe)
    console.log('\n📋 5.1/10 - Verificando capacidades dos usuários...');
    const adminCapacity = await prisma.capacidade.findFirst({
      where: { codigo: "ADMIN" }
    });
    
    if (adminCapacity) {
      const users = await prisma.user.findMany({
        where: {
          email: { in: ["admin@admin.com", "consultor@admin.com", "user@admin.com"] }
        },
        include: { capacidades: true }
      });
      
      let usersConnected = 0;
      
      for (const user of users) {
        const hasAdminCapacity = user.capacidades.some(cap => cap.id === adminCapacity.id);
        
        if (!hasAdminCapacity) {
          await prisma.user.update({
            where: { id: user.id },
            data: {
              capacidades: {
                connect: { id: adminCapacity.id }
              }
            }
          });
          usersConnected++;
          console.log(`  ✅ Capacidade ADMIN adicionada ao usuário ${user.username}`);
        } else {
          console.log(`  ℹ️  usuário ${user.username} já possui capacidade ADMIN`);
        }
      }
      
      if (usersConnected > 0) {
        console.log(`✅ ${usersConnected} usuários conectados à capacidade ADMIN`);
      } else {
        console.log('✅ Todos os usuários já possuem capacidade ADMIN');
      }
    }

    // 6. Check and seed Lojas (safe)
    console.log('\n📋 6/10 - Verificando lojas...');
    const existingLojas = await prisma.loja.count();
    
    if (existingLojas === 0) {
      const lojas = [
        { nome: "Loja Principal", codigo: "LOJA1", regiao: "Sul" },
        { nome: "Loja Filial Norte", codigo: "LOJA2", regiao: "Norte" },
        { nome: "Loja Filial Sudeste", codigo: "LOJA3", regiao: "Sudeste" },
      ];
      
      await prisma.loja.createMany({ data: lojas });
      console.log('✅ Lojas criadas');
    } else {
      console.log(`ℹ️  ${existingLojas} loja(s) já existem - pulando`);
    }

    // 7. Check and seed Tipos de Pagamento (safe)
    console.log('\n📋 7/10 - Verificando tipos de pagamento...');
    const existingTiposPagamento = await prisma.tipo_pagamento.count();
    
    if (existingTiposPagamento === 0) {
      await tipoPagamentoSeed();
      console.log('✅ Tipos de pagamento criados');
    } else {
      console.log(`ℹ️  ${existingTiposPagamento} tipo(s) de pagamento já existem - verificando integridade`);
      
      // Check for essential types
      const essentialTypes = ['PIX', 'DINHEIRO', 'CARTAO_CREDITO'];
      let missingTypes = 0;
      
      for (const tipo of essentialTypes) {
        const exists = await prisma.tipo_pagamento.findFirst({
          where: { tipo: tipo }
        });
        if (!exists) {
          missingTypes++;
        }
      }
      
      if (missingTypes > 0) {
        console.log(`⚠️  ${missingTypes} tipos essenciais faltando - executando seed...`);
        await tipoPagamentoSeed();
      } else {
        console.log('✅ Todos os tipos essenciais estão presentes');
      }
    }

    // 8. Check and seed Categorias de Pagamento (safe)
    console.log('\n📋 8/10 - Verificando categorias de pagamento...');
    const existingCategoriasPagamento = await prisma.categoria_pagamento.count();
    
    if (existingCategoriasPagamento === 0) {
      await categoriaPagamentoSeed();
      console.log('✅ Categorias de pagamento criadas');
    } else {
      console.log(`ℹ️  ${existingCategoriasPagamento} categoria(s) de pagamento já existem - verificando essenciais`);
      
      // Check for essential categories
      const essentialCategories = ['Dinheiro', 'PIX', 'Boleto'];
      let addedCategories = 0;
      
      const tiposPagamento = await prisma.tipo_pagamento.findMany();
      
      for (const catName of essentialCategories) {
        const exists = await prisma.categoria_pagamento.findFirst({
          where: { nome: catName }
        });
        
        if (!exists) {
          let tipoId = null;
          
          switch (catName) {
            case 'Dinheiro':
              tipoId = tiposPagamento.find(t => t.tipo === 'DINHEIRO')?.id;
              break;
            case 'PIX':
              tipoId = tiposPagamento.find(t => t.tipo === 'PIX')?.id;
              break;
            case 'Boleto':
              tipoId = tiposPagamento.find(t => t.tipo === 'BOLETO')?.id;
              break;
          }
          
          if (tipoId) {
            await prisma.categoria_pagamento.create({
              data: { nome: catName, tipo_pagamento_id: tipoId, ativo: true }
            });
            addedCategories++;
            console.log(`  ✅ Categoria ${catName} adicionada`);
          }
        }
      }
      
      if (addedCategories > 0) {
        console.log(`✅ ${addedCategories} categorias essenciais adicionadas`);
      } else {
        console.log('✅ Todas as categorias essenciais estão presentes');
      }
    }

    // 9. Check and seed Tipos de Despesa (safe)
    console.log('\n📋 9/10 - Verificando tipos de despesa...');
    const existingTiposDespesa = await prisma.tipo_despesa.count();
    
    if (existingTiposDespesa === 0) {
      const tiposDespesa = [
        { nome: "Despesas Operacionais", ativo: true },
        { nome: "Despesas Administrativas", ativo: true },
        { nome: "Despesas com Pessoal", ativo: true },
        { nome: "Despesas de Vendas", ativo: true },
        { nome: "Despesas Financeiras", ativo: true },
        { nome: "Despesas de Marketing", ativo: true },
        { nome: "Outras Despesas", ativo: true },
      ];
      
      await prisma.tipo_despesa.createMany({ data: tiposDespesa });
      console.log('✅ Tipos de despesa criados');
    } else {
      console.log(`ℹ️  ${existingTiposDespesa} tipo(s) de despesa já existem - pulando`);
    }

    // 10. Check and seed Categorias de Despesa (safe)
    console.log('\n📋 10/10 - Verificando categorias de despesa...');
    const existingCategoriasDespesa = await prisma.categoria_despesa.count();
    
    if (existingCategoriasDespesa === 0) {
      console.log('🔄 Criando categorias de despesa...');
      
      const tiposDespesa = await prisma.tipo_despesa.findMany();
      const operacional = tiposDespesa.find(t => t.nome.includes('Operacionais'));
      const administrativo = tiposDespesa.find(t => t.nome.includes('Administrativas'));
      const pessoal = tiposDespesa.find(t => t.nome.includes('Pessoal'));
      const vendas = tiposDespesa.find(t => t.nome.includes('Vendas'));
      
      const categorias = [
        // Despesas Operacionais
        { nome: "Energia Elétrica", tipo_despesa_id: operacional?.id, ativo: true },
        { nome: "Água e Saneamento", tipo_despesa_id: operacional?.id, ativo: true },
        { nome: "Internet e Telefone", tipo_despesa_id: operacional?.id, ativo: true },
        { nome: "Aluguel", tipo_despesa_id: operacional?.id, ativo: true },
        { nome: "Manutenção", tipo_despesa_id: operacional?.id, ativo: true },
        // Despesas Administrativas
        { nome: "Material de Escritório", tipo_despesa_id: administrativo?.id, ativo: true },
        { nome: "Material de Limpeza", tipo_despesa_id: administrativo?.id, ativo: true },
        { nome: "Serviços Terceirizados", tipo_despesa_id: administrativo?.id, ativo: true },
        { nome: "Software e Licenças", tipo_despesa_id: administrativo?.id, ativo: true },
        { nome: "Contabilidade", tipo_despesa_id: administrativo?.id, ativo: true },
        // Despesas com Pessoal
        { nome: "Salários", tipo_despesa_id: pessoal?.id, ativo: true },
        { nome: "Benefícios", tipo_despesa_id: pessoal?.id, ativo: true },
        { nome: "Encargos Sociais", tipo_despesa_id: pessoal?.id, ativo: true },
        // Despesas de Vendas
        { nome: "Comissões", tipo_despesa_id: vendas?.id, ativo: true },
        { nome: "Frete e Entregas", tipo_despesa_id: vendas?.id, ativo: true },
      ].filter(cat => cat.tipo_despesa_id);
      
      await prisma.categoria_despesa.createMany({ data: categorias });
      console.log('✅ Categorias de despesa criadas');
    } else {
      console.log(`ℹ️  ${existingCategoriasDespesa} categoria(s) de despesa já existem - pulando`);
    }

    // Final summary
    console.log('\n🎉 Seed de PRODUÇÃO concluído com sucesso!');
    console.log('🛡️  Todos os dados existentes foram PRESERVADOS');
    console.log('✨ Apenas dados faltantes foram adicionados');
    console.log('\n📊 Estado atual do banco:');
    
    const finalCounts = {
      campanhas: await prisma.campanha.count(),
      tiposCapacidade: await prisma.tipo_capacidade.count(),
      capacidades: await prisma.capacidade.count(),
      funcoes: await prisma.funcao.count(),
      users: await prisma.user.count(),
      lojas: await prisma.loja.count(),
      tiposPagamento: await prisma.tipo_pagamento.count(),
      categoriasPagamento: await prisma.categoria_pagamento.count(),
      tiposDespesa: await prisma.tipo_despesa.count(),
      categoriasDespesa: await prisma.categoria_despesa.count(),
    };
    
    console.log(`  - ${finalCounts.campanhas} Campanha(s)`);
    console.log(`  - ${finalCounts.tiposCapacidade} Tipos de Capacidade`);
    console.log(`  - ${finalCounts.capacidades} Capacidades`);
    console.log(`  - ${finalCounts.funcoes} Funções`);
    console.log(`  - ${finalCounts.users} usuários`);
    console.log(`  - ${finalCounts.lojas} Lojas`);
    console.log(`  - ${finalCounts.tiposPagamento} Tipos de Pagamento`);
    console.log(`  - ${finalCounts.categoriasPagamento} Categorias de Pagamento`);
    console.log(`  - ${finalCounts.tiposDespesa} Tipos de Despesa`);
    console.log(`  - ${finalCounts.categoriasDespesa} Categorias de Despesa`);

  } catch (error) {
    console.error('❌ Erro durante o seed de PRODUÇÃO:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Helper function for vendas capacidades descriptions
function getDescricaoForCodigo(codigo) {
  const descriptions = {
    'INSERIR_ALL_HISTORICO_VENDAS': 'Inserir Histórico de Vendas de Qualquer usuário',
    'INSERIR_ALL_HISTORICO_VENDAS_LOJAS': 'Inserir Histórico de Vendas em Todas as Lojas',
    'VIEW_ALL_USERS_HISTORICO_VENDA_INDIVIDUAL': 'Ver Histórico de Vendas de Todos os usuários da Loja',
    'VIEW_ALL_USERS_LOJAS_HISTORICO_VENDA_INDIVIDUAL': 'Ver Histórico de Vendas de Todos os usuários de Todas as Lojas'
  };
  return descriptions[codigo] || codigo;
}

// Execute
seedProductionSafe();

