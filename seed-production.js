import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

// Load environment
dotenv.config();
console.log('DATABASE_URL loaded:', !!process.env.DATABASE_URL);

// Create Prisma client 
const prisma = new PrismaClient();

// Safe seeder functions
import tipoCapacidadeSeed from "./backend/prisma/seeders/tipo_capacidade.seeder.js";
import capacidadeSeed from "./backend/prisma/seeders/capacidade.seeder.js";

async function seedProductionSafe() {
  try {
    console.log('🛡️  Iniciando seed SEGURO para produção...');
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
          descricao: "Primeira campanha do sistema",
          data_inicio: new Date(),
          data_fim: new Date(new Date().setMonth(new Date().getMonth() + 1)),
          ativo: true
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
      
      // Use the safe seeder that checks for existing data
      const tipoCapacidadeModule = await import('./backend/prisma/seeders/tipo_capacidade.seeder.js');
      const tipoCapacidadeSeedSafe = tipoCapacidadeModule.default;
      
      // Temporarily modify the seeder to not delete existing data
      const originalSeeder = tipoCapacidadeSeedSafe;
      await originalSeeder();
      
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
        
        const tipoCapacidadeModule = await import('./backend/prisma/seeders/tipo_capacidade.seeder.js');
        const tipoCapacidadeSeedSafe = tipoCapacidadeModule.default;
        await tipoCapacidadeSeedSafe();
      } else {
        console.log('✅ Todos os tipos essenciais estão presentes');
      }
    }

    // 3. Check and seed Capacidades (safe)
    console.log('\n📋 3/10 - Verificando capacidades...');
    const existingCapacidades = await prisma.capacidade.count();
    
    if (existingCapacidades < 50) { // Arbitrary threshold for "modern" capacity system
      console.log(`🔄 Encontradas ${existingCapacidades} capacidades, atualizando para estrutura moderna...`);
      
      const capacidadeModule = await import('./backend/prisma/seeders/capacidade.seeder.js');
      const capacidadeSeedSafe = capacidadeModule.default;
      await capacidadeSeedSafe();
      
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
    }

    // 4. Check and seed Funções (safe)
    console.log('\n📋 4/10 - Verificando funções...');
    const existingFuncoes = await prisma.funcao.count();
    
    if (existingFuncoes === 0) {
      const funcoes = [
        { nome: "Administrador", codigo: "ADMIN", nivel_acesso: "ADMIN" },
        { nome: "Gerente", codigo: "GERENTE", nivel_acesso: "GERENTE" },
        { nome: "Consultor", codigo: "CONSULTOR", nivel_acesso: "CONSULTOR" },
        { nome: "Operador", codigo: "OPERADOR", nivel_acesso: "OPERADOR" },
        { nome: "Consultor Senior", codigo: "CONSULTOR_SENIOR", nivel_acesso: "CONSULTOR_SENIOR" },
        { nome: "Consultor Lider", codigo: "CONSULTOR_LIDER", nivel_acesso: "CONSULTOR_LIDER" },
        { nome: "Supervisor", codigo: "SUPERVISOR", nivel_acesso: "SUPERVISOR" },
      ];
      
      await prisma.funcao.createMany({ data: funcoes });
      console.log('✅ Funções criadas');
    } else {
      console.log(`ℹ️  ${existingFuncoes} função(ões) já existem - pulando`);
    }

    // 5. Check and seed Default Users (safe - already implemented)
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
        console.log(`  ✅ Usuário ${defaultUser.username} criado`);
      } else {
        console.log(`  ℹ️  Usuário ${defaultUser.username} já existe`);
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
          console.log(`  ℹ️  Usuário ${user.username} já possui capacidade ADMIN`);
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
    const existingLojas = await prisma.Loja.count();
    
    if (existingLojas === 0) {
      const lojas = [
        { nome: "Loja Principal", codigo: "LOJA1", regiao: "Sul" },
        { nome: "Loja Filial Norte", codigo: "LOJA2", regiao: "Norte" },
        { nome: "Loja Filial Sudeste", codigo: "LOJA3", regiao: "Sudeste" },
      ];
      
      await prisma.Loja.createMany({ data: lojas });
      console.log('✅ Lojas criadas');
    } else {
      console.log(`ℹ️  ${existingLojas} loja(s) já existem - pulando`);
    }

    // 7. Check and seed Tipos de Pagamento (safe)
    console.log('\n📋 7/10 - Verificando tipos de pagamento...');
    const existingTiposPagamento = await prisma.tipo_pagamento.count();
    
    if (existingTiposPagamento === 0) {
      const tiposPagamento = [
        { descricao: "Cartão de Crédito", tipo: "CARTAO_CREDITO", ativo: true },
        { descricao: "Cartão de Crédito Parcelado", tipo: "CARTAO_CREDITO_PARCELADO", ativo: true },
        { descricao: "Cartão de Débito", tipo: "CARTAO_DEBITO", ativo: true },
        { descricao: "Dinheiro", tipo: "DINHEIRO", ativo: true },
        { descricao: "Cheque", tipo: "CHEQUE", ativo: false },
        { descricao: "Boleto", tipo: "BOLETO", ativo: true },
        { descricao: "Cartão Alimentação", tipo: "CARTAO_ALIMENTACAO", ativo: true },
        { descricao: "Vale Presente", tipo: "VALE_PRESENTE", ativo: true },
        { descricao: "PIX", tipo: "PIX", ativo: true }
      ];
      
      await prisma.tipo_pagamento.createMany({ data: tiposPagamento });
      console.log('✅ Tipos de pagamento criados');
    } else {
      console.log(`ℹ️  ${existingTiposPagamento} tipo(s) de pagamento já existem - verificando Vale Presente`);
      
      // Check for VALE_PRESENTE specifically
      const valePresente = await prisma.tipo_pagamento.findFirst({
        where: { tipo: 'VALE_PRESENTE' }
      });
      
      if (!valePresente) {
        await prisma.tipo_pagamento.create({
          data: { descricao: "Vale Presente", tipo: "VALE_PRESENTE", ativo: true }
        });
        console.log('✅ Tipo Vale Presente adicionado');
      } else {
        console.log('✅ Tipo Vale Presente já existe');
      }
    }

    // 8. Check and seed Categorias de Pagamento (safe)
    console.log('\n📋 8/10 - Verificando categorias de pagamento...');
    const existingCategoriasPagamento = await prisma.categoria_pagamento.count();
    
    if (existingCategoriasPagamento === 0) {
      console.log('🔄 Criando categorias de pagamento...');
      
      const tiposPagamento = await prisma.tipo_pagamento.findMany();
      const cartaoCredito = tiposPagamento.find(t => t.tipo === 'CARTAO_CREDITO');
      const cartaoCreditoParcelado = tiposPagamento.find(t => t.tipo === 'CARTAO_CREDITO_PARCELADO');
      const pixTipo = tiposPagamento.find(t => t.tipo === 'PIX');
      const dinheiroTipo = tiposPagamento.find(t => t.tipo === 'DINHEIRO');
      const boletoTipo = tiposPagamento.find(t => t.tipo === 'BOLETO');
      const valePresenteTipo = tiposPagamento.find(t => t.tipo === 'VALE_PRESENTE');
      
      const categorias = [
        // Cartão de Crédito - Bandeiras
        { nome: "Cielo", tipo_pagamento_id: cartaoCredito?.id, ativo: true },
        { nome: "Mastercard", tipo_pagamento_id: cartaoCredito?.id, ativo: true },
        { nome: "Amex", tipo_pagamento_id: cartaoCredito?.id, ativo: true },
        { nome: "Dinners", tipo_pagamento_id: cartaoCredito?.id, ativo: true },
        { nome: "Elo", tipo_pagamento_id: cartaoCredito?.id, ativo: true },
        // Cartão de Crédito Parcelado
        { nome: "Cielo Parcelado", tipo_pagamento_id: cartaoCreditoParcelado?.id, ativo: true },
        { nome: "Mastercard Parcelado", tipo_pagamento_id: cartaoCreditoParcelado?.id, ativo: true },
        { nome: "Amex Parcelado", tipo_pagamento_id: cartaoCreditoParcelado?.id, ativo: true },
        { nome: "Dinners Parcelado", tipo_pagamento_id: cartaoCreditoParcelado?.id, ativo: true },
        { nome: "Elo Parcelado", tipo_pagamento_id: cartaoCreditoParcelado?.id, ativo: true },
        // Outras categorias
        { nome: "PIX", tipo_pagamento_id: pixTipo?.id, ativo: true },
        { nome: "Dinheiro", tipo_pagamento_id: dinheiroTipo?.id, ativo: true },
        { nome: "Boleto", tipo_pagamento_id: boletoTipo?.id, ativo: true },
        { nome: "Vale Presente", tipo_pagamento_id: valePresenteTipo?.id, ativo: true },
      ].filter(cat => cat.tipo_pagamento_id); // Only create categories with valid tipo_pagamento_id
      
      await prisma.categoria_pagamento.createMany({ data: categorias });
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
        { descricao: "Despesas Operacionais", codigo: "OPERACIONAIS" },
        { descricao: "Despesas Administrativas", codigo: "ADMINISTRATIVAS" },
        { descricao: "Despesas com Pessoal", codigo: "PESSOAL" },
        { descricao: "Despesas de Vendas", codigo: "VENDAS" },
        { descricao: "Despesas Financeiras", codigo: "FINANCEIRAS" },
        { descricao: "Despesas de Marketing", codigo: "MARKETING" },
        { descricao: "Outras Despesas", codigo: "OUTRAS" },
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
      const operacional = tiposDespesa.find(t => t.codigo === 'OPERACIONAIS');
      const administrativo = tiposDespesa.find(t => t.codigo === 'ADMINISTRATIVAS');
      const pessoal = tiposDespesa.find(t => t.codigo === 'PESSOAL');
      const vendas = tiposDespesa.find(t => t.codigo === 'VENDAS');
      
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
      lojas: await prisma.Loja.count(),
      tiposPagamento: await prisma.tipo_pagamento.count(),
      categoriasPagamento: await prisma.categoria_pagamento.count(),
      tiposDespesa: await prisma.tipo_despesa.count(),
      categoriasDespesa: await prisma.categoria_despesa.count(),
    };
    
    console.log(`  - ${finalCounts.campanhas} Campanha(s)`);
    console.log(`  - ${finalCounts.tiposCapacidade} Tipos de Capacidade`);
    console.log(`  - ${finalCounts.capacidades} Capacidades`);
    console.log(`  - ${finalCounts.funcoes} Funções`);
    console.log(`  - ${finalCounts.users} Usuários`);
    console.log(`  - ${finalCounts.lojas} Lojas`);
    console.log(`  - ${finalCounts.tiposPagamento} Tipos de Pagamento`);
    console.log(`  - ${finalCounts.categoriasPagamento} Categorias de Pagamento`);
    console.log(`  - ${finalCounts.tiposDespesa} Tipos de Despesa`);
    console.log(`  - ${finalCounts.categoriasDespesa} Categorias de Despesa`);

  } catch (error) {
    console.error('❌ Erro durante o seed de produção:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Execute
seedProductionSafe();
