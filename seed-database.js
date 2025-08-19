import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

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
  console.log("🌱 Iniciando seed do banco de dados...");

  try {
    console.log("Testing prisma connection...");
    await prisma.$connect();
    console.log("Prisma connected successfully");
    
    console.log("Available models:", Object.keys(prisma).filter(key => typeof prisma[key] === 'object' && prisma[key].findMany).slice(0, 5));
    
    // 1. Campanhas (sem dependências)
    console.log("📋 1/10 - Seeding campanhas...");
    console.log("About to call prisma.Campanha.deleteMany...");
    await prisma.Campanha.deleteMany({});
    const campanha = await prisma.Campanha.create({
      data: {
        nome: "Campanha inicial do sistema",
        descricao: "CAMP_INICIAL"
      }
    });
    console.log("✅ Campanha criada");

    // 2. Tipos de Capacidade
    console.log("📋 2/10 - Seeding tipos de capacidade...");
    await prisma.Tipo_Capacidade.deleteMany({});
    await prisma.Tipo_Capacidade.createMany({
      data: [
        { descricao: "Capacidade de inserir/gravar", codigo: "INSERIR" },
        { descricao: "Capacidade de deletar", codigo: "DELETAR" },
        { descricao: "Capacidade de atualizar", codigo: "ATUALIZAR" },
        { descricao: "Capacidade de visualizar", codigo: "VISUALIZAR" },
        { descricao: "Administrador", codigo: "ADMIN" },
      ]
    });
    console.log("✅ Tipos de capacidade criados");

    // 3. Capacidades
    console.log("📋 3/10 - Seeding capacidades...");
    await prisma.Capacidade.deleteMany({});
    const tiposCapacidade = await prisma.Tipo_Capacidade.findMany();
    const inserir = tiposCapacidade.find(t => t.codigo === "INSERIR");
    const deletar = tiposCapacidade.find(t => t.codigo === "DELETAR");
    const atualizar = tiposCapacidade.find(t => t.codigo === "ATUALIZAR");
    const visualizar = tiposCapacidade.find(t => t.codigo === "VISUALIZAR");
    const admin = tiposCapacidade.find(t => t.codigo === "ADMIN");

    await prisma.Capacidade.createMany({
      data: [
        { descricao: "Inserir Capacidade", codigo: "INS_CAPACIDADE", tipo_capacidade_id: inserir.id },
        { descricao: "Inserir Usuario", codigo: "INS_USUARIO", tipo_capacidade_id: inserir.id },
        { descricao: "Inserir Despesa", codigo: "INS_DESPESA", tipo_capacidade_id: inserir.id },
        { descricao: "Inserir Caixa", codigo: "INS_CAIXA", tipo_capacidade_id: inserir.id },
        { descricao: "inserir Funcao", codigo: "INS_FUNCAO", tipo_capacidade_id: inserir.id },
        { descricao: "inserir Meta", codigo: "INS_META", tipo_capacidade_id: inserir.id },
        { descricao: "Capacidade de deleta usuario", codigo: "DEL_USER", tipo_capacidade_id: deletar.id },
        { descricao: "Capacidade de atualizar usuario", codigo: "ATL_USER", tipo_capacidade_id: atualizar.id },
        { descricao: "Capacidade de visualizar usuario", codigo: "VIS_USER", tipo_capacidade_id: visualizar.id },
        { descricao: "Capacidade de Administrador", codigo: "ADMIN", tipo_capacidade_id: admin.id },
      ]
    });
    console.log("✅ Capacidades criadas");

    // 4. Funções
    console.log("📋 4/10 - Seeding funções...");
    await prisma.Funcao.deleteMany({});
    await prisma.Funcao.createMany({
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
    console.log("✅ Funções criadas");

    // 5. Users
    console.log("📋 5/10 - Seeding users...");
    await prisma.User.deleteMany({});
    const password = "123456";
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    await prisma.User.createMany({
      data: [
        { email: "admin@admin.com", password: hashedPassword, username: "admin" },
        { email: "consultor@admin.com", password: hashedPassword, username: "consultor" },
        { email: "user@admin.com", password: hashedPassword, username: "user" },
      ]
    });
    console.log("✅ Users criados");

    // 5.1. Connect users with ADMIN capacity
    console.log("📋 5.1/10 - Connecting users with ADMIN capacity...");
    const adminCapacity = await prisma.Capacidade.findFirst({
      where: { codigo: "ADMIN" }
    });
    
    const users = await prisma.User.findMany();
    
    // Connect all users to ADMIN capacity (for testing purposes)
    for (const user of users) {
      await prisma.User.update({
        where: { id: user.id },
        data: {
          capacidades: {
            connect: { id: adminCapacity.id }
          }
        }
      });
    }
    console.log("✅ Users connected to ADMIN capacity");

    // 6. Lojas
    console.log("📋 6/10 - Seeding lojas...");
    await prisma.Loja.deleteMany({});
    const lojas = await prisma.Loja.createManyAndReturn({
      data: [
        { nome: "Loja Principal", codigo: "LOJA1", regiao: Regiao.Sul },
        { nome: "Loja Filial Norte", codigo: "LOJA2", regiao: Regiao.Norte },
        { nome: "Loja Filial Sudeste", codigo: "LOJA3", regiao: Regiao.Sudeste },
      ]
    });
    console.log("✅ Lojas criadas");

    // 6.1. LojaCampanha relationships
    console.log("📋 6.1/10 - Creating loja-campanha relationships...");
    await prisma.LojaCampanha.deleteMany({});
    await prisma.LojaCampanha.createMany({
      data: lojas.map(loja => ({
        loja_id: loja.id,
        campanha_id: campanha.id
      }))
    });
    console.log("✅ Loja-campanha relationships created");

    // 6.2. Create LojaFuncionario relationships (all users working in the same loja)
    console.log("📋 6.2/10 - Creating user-loja-function relationships...");
    await prisma.LojaFuncionario.deleteMany({});
    
    const adminFunction = await prisma.Funcao.findFirst({
      where: { codigo: "ADMIN" }
    });
    
    const usersForRelation = await prisma.User.findMany();
    const lojasForRelation = await prisma.Loja.findMany();
    
    // Connect all users to the first loja (Loja Principal) with ADMIN function
    const mainLoja = lojasForRelation[0]; // Loja Principal
    const lojaFuncionarioData = usersForRelation.map(user => ({
      user_id: user.id,
      loja_id: mainLoja.id,
      funcao_id: adminFunction.id
    }));
    
    await prisma.LojaFuncionario.createMany({
      data: lojaFuncionarioData
    });
    console.log("✅ User-loja-function relationships created (all users in Loja Principal)");

    // 7. Tipos de Pagamento
    console.log("📋 7/10 - Seeding tipos de pagamento...");
    await prisma.Tipo_Pagamento.deleteMany({});
    await prisma.Tipo_Pagamento.createMany({
      data: [
        { descricao: "Cartão de Crédito", tipo: "CARTAO_CREDITO", ativo: true },
        { descricao: "Cartão de Crédito Parcelado", tipo: "CARTAO_CREDITO_PARCELADO", ativo: true },
        { descricao: "Cartão de Débito", tipo: "CARTAO_DEBITO", ativo: true },
        { descricao: "Dinheiro", tipo: "DINHEIRO", ativo: true },
        { descricao: "Cheque", tipo: "CHEQUE", ativo: false },
        { descricao: "Boleto", tipo: "BOLETO", ativo: true },
        { descricao: "Cartão Alimentação", tipo: "CARTAO_ALIMENTACAO", ativo: true },
        { descricao: "Vale Presente", tipo: "VALE_PRESENTE", ativo: true },
        { descricao: "PIX", tipo: "PIX", ativo: true }
      ]
    });
    console.log("✅ Tipos de pagamento criados");

    // 8. Categorias de Pagamento
    console.log("📋 8/10 - Seeding categorias de pagamento...");
    await prisma.Categoria_Pagamento.deleteMany({});
    const tiposPagamento = await prisma.Tipo_Pagamento.findMany();
    const cartaoCredito = tiposPagamento.find(t => t.tipo === 'CARTAO_CREDITO');
    const cartaoCreditoParcelado = tiposPagamento.find(t => t.tipo === 'CARTAO_CREDITO_PARCELADO');
    const pixTipo = tiposPagamento.find(t => t.tipo === 'PIX');
    const dinheiroTipo = tiposPagamento.find(t => t.tipo === 'DINHEIRO');
    const boletoTipo = tiposPagamento.find(t => t.tipo === 'BOLETO');
    const valePresenteTipo = tiposPagamento.find(t => t.tipo === 'VALE_PRESENTE');
    
    await prisma.Categoria_Pagamento.createMany({
      data: [
        // Cartão de Crédito - Bandeiras
        { nome: "Cielo", tipo_pagamento_id: cartaoCredito.id, ativo: true },
        { nome: "Mastercard", tipo_pagamento_id: cartaoCredito.id, ativo: true },
        { nome: "Amex", tipo_pagamento_id: cartaoCredito.id, ativo: true },
        { nome: "Dinners", tipo_pagamento_id: cartaoCredito.id, ativo: true },
        { nome: "Elo", tipo_pagamento_id: cartaoCredito.id, ativo: true },
        // Cartão de Crédito Parcelado - Mesmas Bandeiras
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
    console.log("✅ Categorias de pagamento criadas");

    // 9. Tipos de Despesa
    console.log("📋 9/10 - Seeding tipos de despesa...");
    await prisma.Tipo_Despesa.deleteMany({});
    await prisma.Tipo_Despesa.createMany({
      data: [
        { nome: "Despesas Operacionais", ativo: true },
        { nome: "Despesas Administrativas", ativo: true },
        { nome: "Despesas de Vendas", ativo: true },
        { nome: "Despesas Financeiras", ativo: true },
        { nome: "Despesas com Pessoal", ativo: true },
        { nome: "Despesas de Marketing", ativo: true },
        { nome: "Manutenção e Reparos", ativo: true },
      ]
    });
    console.log("✅ Tipos de despesa criados");

    // 10. Categorias de Despesa
    console.log("📋 10/10 - Seeding categorias de despesa...");
    await prisma.Categoria_Despesa.deleteMany({});
    const tiposDespesa = await prisma.Tipo_Despesa.findMany();
    const operacional = tiposDespesa.find(t => t.nome.includes('Operacionais'));
    const administrativo = tiposDespesa.find(t => t.nome.includes('Administrativas'));
    const vendas = tiposDespesa.find(t => t.nome.includes('Vendas'));
    const pessoal = tiposDespesa.find(t => t.nome.includes('Pessoal'));
    
    await prisma.Categoria_Despesa.createMany({
      data: [
        // Despesas Operacionais
        { nome: "Energia Elétrica", tipo_despesa_id: operacional.id, ativo: true },
        { nome: "Água e Esgoto", tipo_despesa_id: operacional.id, ativo: true },
        { nome: "Internet e Telefone", tipo_despesa_id: operacional.id, ativo: true },
        { nome: "Aluguel", tipo_despesa_id: operacional.id, ativo: true },
        { nome: "Segurança", tipo_despesa_id: operacional.id, ativo: true },
        // Despesas Administrativas
        { nome: "Material de Escritório", tipo_despesa_id: administrativo.id, ativo: true },
        { nome: "Software e Licenças", tipo_despesa_id: administrativo.id, ativo: true },
        { nome: "Contabilidade", tipo_despesa_id: administrativo.id, ativo: true },
        // Despesas com Pessoal
        { nome: "Salários", tipo_despesa_id: pessoal.id, ativo: true },
        { nome: "Benefícios", tipo_despesa_id: pessoal.id, ativo: true },
        { nome: "Encargos Sociais", tipo_despesa_id: pessoal.id, ativo: true },
        // Despesas de Vendas
        { nome: "Comissões", tipo_despesa_id: vendas.id, ativo: true },
        { nome: "Frete e Entregas", tipo_despesa_id: vendas.id, ativo: true },
      ]
    });
    console.log("✅ Categorias de despesa criadas");

    console.log("\n🎉 Seed concluído com sucesso!");
    console.log("\n📊 Dados criados:");
    console.log(`  - 1 Campanha`);
    console.log(`  - 5 Tipos de Capacidade`);
    console.log(`  - 10 Capacidades`);
    console.log(`  - 7 Funções`);
    console.log(`  - 3 Users (com capacidade e função ADMIN)`);
    console.log(`  - 3 Lojas com relacionamentos de campanha`);
    console.log(`  - 3 LojaFuncionario relationships (todos na Loja Principal)`);
    console.log(`  - 9 Tipos de Pagamento (incluindo Vale Presente)`);
    console.log(`  - 15 Categorias de Pagamento (com bandeiras)`);
    console.log(`  - 7 Tipos de Despesa`);
    console.log(`  - 13 Categorias de Despesa`);

  } catch (error) {
    console.error("❌ Erro durante o seed:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Executar sempre
seedDatabase().catch(console.error);

export default seedDatabase;
