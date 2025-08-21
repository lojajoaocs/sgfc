import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import tipoCapacidadeSeed from "./backend/prisma/seeders/tipo_capacidade.seeder.js";
import capacidadeSeed from "./backend/prisma/seeders/capacidade.seeder.js";

// Load environment
dotenv.config();
console.log('DATABASE_URL loaded:', !!process.env.DATABASE_URL);

// Create Prisma client 
const prisma = new PrismaClient();

// Regiao enum values
const Regiao = {
    Norte: 'Norte',
    Nordeste: 'Nordeste', 
    Centro_Oeste: 'Centro_Oeste',
    Sudeste: 'Sudeste',
    Sul: 'Sul'
};

async function seedDatabase() {
  console.log("ðŸŒ± Iniciando seed do banco de dados...");

  try {
    console.log("Testing prisma connection...");
    await prisma.$connect();
    console.log("Prisma connected successfully");
    
    console.log("Available models:", Object.keys(prisma).filter(key => typeof prisma[key] === 'object' && prisma[key].findMany).slice(0, 5));
    
    // 1. Campanhas (sem dependÃªncias)
    console.log("ðŸ“‹ 1/10 - Seeding campanhas...");
    console.log("About to call prisma.campanha.deleteMany...");
    await prisma.campanha.deleteMany({});
    const campanha = await prisma.campanha.create({
      data: {
        nome: "Campanha inicial do sistema",
        descricao: "CAMP_INICIAL"
      }
    });
    console.log("âœ… Campanha criada");

    // 2. Tipos de Capacidade
    console.log("ðŸ“‹ 2/10 - Seeding tipos de capacidade...");
    await tipoCapacidadeSeed();
    console.log("âœ… Tipos de capacidade criados");

    // 3. Capacidades  
    console.log("ðŸ“‹ 3/10 - Seeding capacidades...");
    await capacidadeSeed();
    console.log("âœ… Capacidades criadas");

    // 4. FunÃ§Ãµes
    console.log("ðŸ“‹ 4/10 - Seeding funÃ§Ãµes...");
    await prisma.funcao.deleteMany({});
    await prisma.funcao.createMany({
      data: [
        { nome: "Administrador", codigo: "ADMIN", nivel_acesso: "ADMIN" },
        { nome: "Consultor 1", codigo: "CONSULTOR1", nivel_acesso: "CONSULTOR1" },
        { nome: "Consultor 2", codigo: "CONSULTOR2", nivel_acesso: "CONSULTOR2" },
        { nome: "Consultor Responsavel", codigo: "CONSULTOR_RESPONSAVEL", nivel_acesso: "CONSULTOR_RESPONSAVEL" },
        { nome: "Gerente", codigo: "GERENTE", nivel_acesso: "GERENTE" },
        { nome: "Consultor Lider", codigo: "CONSULTOR_LIDER", nivel_acesso: "CONSULTOR_LIDER" },
        { nome: "Supervisor", codigo: "SUPERVISOR", nivel_acesso: "SUPERVISOR" },
      ]
    });
    console.log("âœ… FunÃ§Ãµes criadas");

    // 5. Users
    console.log("ðŸ“‹ 5/10 - Seeding users...");
    
    // Check if default users already exist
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
      // Check if user already exists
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
        console.log(`  âœ… Usuario ${defaultUser.username} criado`);
      } else {
        console.log(`  â„¹ï¸ Usuario ${defaultUser.username} jÃ¡ existe`);
      }
    }
    
    if (usersCreated > 0) {
      console.log(`✅ ${usersCreated} novos usuarios criados`);
    } else {
      console.log("✅ Todos os usuarios padrao ja existem");
    }

    // 5.1. Connect users with ADMIN capacity
    console.log("ðŸ“‹ 5.1/10 - Connecting users with ADMIN capacity...");
    const adminCapacity = await prisma.capacidade.findFirst({
      where: { codigo: "ADMIN" }
    });
    
    const users = await prisma.user.findMany();
    
    // Connect all users to ADMIN capacity (for testing purposes)
    for (const user of users) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          capacidades: {
            connect: { id: adminCapacity.id }
          }
        }
      });
    }
    console.log("âœ… Users connected to ADMIN capacity");

    // 6. Lojas
    console.log("ðŸ“‹ 6/10 - Seeding lojas...");
    await prisma.loja.deleteMany({});
    const lojas = await prisma.loja.createManyAndReturn({
      data: [
        { nome: "Loja Principal", codigo: "LOJA1", regiao: Regiao.Sul },
        { nome: "Loja Filial Norte", codigo: "LOJA2", regiao: Regiao.Norte },
        { nome: "Loja Filial Sudeste", codigo: "LOJA3", regiao: Regiao.Sudeste },
      ]
    });
    console.log("âœ… Lojas criadas");

    // 6.1. LojaCampanha relationships
    console.log("ðŸ“‹ 6.1/10 - Creating loja-campanha relationships...");
    await prisma.loja_campanha.deleteMany({});
    await prisma.loja_campanha.createMany({
      data: lojas.map(loja => ({
        loja_id: loja.id,
        campanha_id: campanha.id
      }))
    });
    console.log("âœ… Loja-campanha relationships created");

    // 6.2. Create LojaFuncionario relationships (all users working in the same loja)
    console.log("ðŸ“‹ 6.2/10 - Creating user-loja-function relationships...");
    await prisma.loja_funcionario.deleteMany({});
    
    const adminFunction = await prisma.funcao.findFirst({
      where: { codigo: "ADMIN" }
    });
    
    const usersForRelation = await prisma.user.findMany();
    const lojasForRelation = await prisma.loja.findMany();
    
    // Connect all users to the first loja (Loja Principal) with ADMIN function
    const mainLoja = lojasForRelation[0]; // Loja Principal
    const lojaFuncionarioData = usersForRelation.map(user => ({
      user_id: user.id,
      loja_id: mainLoja.id,
      funcao_id: adminFunction.id
    }));
    
    await prisma.loja_funcionario.createMany({
      data: lojaFuncionarioData
    });
    console.log("âœ… User-loja-function relationships created (all users in Loja Principal)");

    // 7. Tipos de Pagamento
    console.log("ðŸ“‹ 7/10 - Seeding tipos de pagamento...");
    await prisma.tipo_pagamento.deleteMany({});
    await prisma.tipo_pagamento.createMany({
      data: [
        { descricao: "CartÃ£o de CrÃ©dito", tipo: "CARTAO_CREDITO", ativo: true },
        { descricao: "CartÃ£o de CrÃ©dito Parcelado", tipo: "CARTAO_CREDITO_PARCELADO", ativo: true },
        { descricao: "CartÃ£o de DÃ©bito", tipo: "CARTAO_DEBITO", ativo: true },
        { descricao: "Dinheiro", tipo: "DINHEIRO", ativo: true },
        { descricao: "Cheque", tipo: "CHEQUE", ativo: false },
        { descricao: "Boleto", tipo: "BOLETO", ativo: true },
        { descricao: "CartÃ£o AlimentaÃ§Ã£o", tipo: "CARTAO_ALIMENTACAO", ativo: true },
        { descricao: "Vale Presente", tipo: "VALE_PRESENTE", ativo: true },
        { descricao: "PIX", tipo: "PIX", ativo: true }
      ]
    });
    console.log("âœ… Tipos de pagamento criados");

    // 8. Categorias de Pagamento
    console.log("ðŸ“‹ 8/10 - Seeding categorias de pagamento...");
    await prisma.categoria_pagamento.deleteMany({});
    const tiposPagamento = await prisma.tipo_pagamento.findMany();
    const cartaoCredito = tiposPagamento.find(t => t.tipo === 'CARTAO_CREDITO');
    const cartaoCreditoParcelado = tiposPagamento.find(t => t.tipo === 'CARTAO_CREDITO_PARCELADO');
    const pixTipo = tiposPagamento.find(t => t.tipo === 'PIX');
    const dinheiroTipo = tiposPagamento.find(t => t.tipo === 'DINHEIRO');
    const boletoTipo = tiposPagamento.find(t => t.tipo === 'BOLETO');
    const valePresenteTipo = tiposPagamento.find(t => t.tipo === 'VALE_PRESENTE');
    
    await prisma.categoria_pagamento.createMany({
      data: [
        // CartÃ£o de CrÃ©dito - Bandeiras
        { nome: "Cielo", tipo_pagamento_id: cartaoCredito.id, ativo: true },
        { nome: "Mastercard", tipo_pagamento_id: cartaoCredito.id, ativo: true },
        { nome: "Amex", tipo_pagamento_id: cartaoCredito.id, ativo: true },
        { nome: "Dinners", tipo_pagamento_id: cartaoCredito.id, ativo: true },
        { nome: "Elo", tipo_pagamento_id: cartaoCredito.id, ativo: true },
        // CartÃ£o de CrÃ©dito Parcelado - Mesmas Bandeiras
        { nome: "Cielo Parcelado", tipo_pagamento_id: cartaoCreditoParcelado.id, ativo: true },
        { nome: "Mastercard Parcelado", tipo_pagamento_id: cartaoCreditoParcelado.id, ativo: true },
        { nome: "Amex Parcelado", tipo_pagamento_id: cartaoCreditoParcelado.id, ativo: true },
        { nome: "Dinners Parcelado", tipo_pagamento_id: cartaoCreditoParcelado.id, ativo: true },
        { nome: "Elo Parcelado", tipo_pagamento_id: cartaoCreditoParcelado.id, ativo: true },
        // Outras categorias
        { nome: "PIX", tipo_pagamento_id: pixTipo.id, ativo: true },
        { nome: "Dinheiro", tipo_pagamento_id: dinheiroTipo.id, ativo: true },
        { nome: "Boleto", tipo_pagamento_id: boletoTipo.id, ativo: true },
        { nome: "Vale Presente", tipo_pagamento_id: valePresenteTipo.id, ativo: true },
      ]
    });
    console.log("âœ… Categorias de pagamento criadas");

    // 9. Tipos de Despesa
    console.log("ðŸ“‹ 9/10 - Seeding tipos de despesa...");
    await prisma.tipo_despesa.deleteMany({});
    await prisma.tipo_despesa.createMany({
      data: [
        { nome: "Despesas Operacionais", ativo: true },
        { nome: "Despesas Administrativas", ativo: true },
        { nome: "Despesas de Vendas", ativo: true },
        { nome: "Despesas Financeiras", ativo: true },
        { nome: "Despesas com Pessoal", ativo: true },
        { nome: "Despesas de Marketing", ativo: true },
        { nome: "ManutenÃ§Ã£o e Reparos", ativo: true },
      ]
    });
    console.log("âœ… Tipos de despesa criados");

    // 10. Categorias de Despesa
    console.log("ðŸ“‹ 10/10 - Seeding categorias de despesa...");
    await prisma.categoria_despesa.deleteMany({});
    const tiposDespesa = await prisma.tipo_despesa.findMany();
    const operacional = tiposDespesa.find(t => t.nome.includes('Operacionais'));
    const administrativo = tiposDespesa.find(t => t.nome.includes('Administrativas'));
    const vendas = tiposDespesa.find(t => t.nome.includes('Vendas'));
    const pessoal = tiposDespesa.find(t => t.nome.includes('Pessoal'));
    
    await prisma.categoria_despesa.createMany({
      data: [
        // Despesas Operacionais
        { nome: "Energia ElÃ©trica", tipo_despesa_id: operacional.id, ativo: true },
        { nome: "Ãgua e Esgoto", tipo_despesa_id: operacional.id, ativo: true },
        { nome: "Internet e Telefone", tipo_despesa_id: operacional.id, ativo: true },
        { nome: "Aluguel", tipo_despesa_id: operacional.id, ativo: true },
        { nome: "SeguranÃ§a", tipo_despesa_id: operacional.id, ativo: true },
        // Despesas Administrativas
        { nome: "Material de EscritÃ³rio", tipo_despesa_id: administrativo.id, ativo: true },
        { nome: "Software e LicenÃ§as", tipo_despesa_id: administrativo.id, ativo: true },
        { nome: "Contabilidade", tipo_despesa_id: administrativo.id, ativo: true },
        // Despesas com Pessoal
        { nome: "SalÃ¡rios", tipo_despesa_id: pessoal.id, ativo: true },
        { nome: "BenefÃ­cios", tipo_despesa_id: pessoal.id, ativo: true },
        { nome: "Encargos Sociais", tipo_despesa_id: pessoal.id, ativo: true },
        // Despesas de Vendas
        { nome: "ComissÃµes", tipo_despesa_id: vendas.id, ativo: true },
        { nome: "Frete e Entregas", tipo_despesa_id: vendas.id, ativo: true },
      ]
    });
    console.log("âœ… Categorias de despesa criadas");

    console.log("\nðŸŽ‰ Seed concluÃ­do com sucesso!");
    console.log("\nðŸ“Š Dados criados:");
    console.log(`  - 1 Campanha`);
    console.log(`  - 13 Tipos de Capacidade`);
    console.log(`  - 105 Capacidades`);
    console.log(`  - 7 FunÃ§Ãµes`);
    console.log(`  - 3 Users (com capacidade e funÃ§Ã£o ADMIN)`);
    console.log(`  - 3 Lojas com relacionamentos de campanha`);
    console.log(`  - 3 LojaFuncionario relationships (todos na Loja Principal)`);
    console.log(`  - 9 Tipos de Pagamento (incluindo Vale Presente)`);
    console.log(`  - 15 Categorias de Pagamento (com bandeiras)`);
    console.log(`  - 7 Tipos de Despesa`);
    console.log(`  - 13 Categorias de Despesa`);

  } catch (error) {
    console.error("âŒ Erro durante o seed:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Executar sempre
seedDatabase().catch(console.error);

export default seedDatabase;
