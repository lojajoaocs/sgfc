// Load environment first
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '../../../.env');

dotenv.config({ path: envPath });
console.log('Environment loaded:', !!process.env.DATABASE_URL);

import prisma from "../../db/db.js";
import campanhaSeed from "./campanha.js";
import userSeed from "./user.seeder.js";
import tipoCapacidadeSeed from './tipo_capacidade.seeder.js';
import capacidadeSeed from './capacidade.seeder.js';
import funcaoSeed from './funcao.seeder.js';
import tipoPagamentoSeed from './tipo_pagamento.seeder.js';
import categoriaPagamentoSeed from './categoria_pagamento.seeder.js';
import tipoDespesaSeed from './tipo_despesa.seeder.js';
import categoriaDespesaSeed from './categoria_despesa.seeder.js';
import lojaSeed from "./loja.seeder.js";
import lojaFuncionarioSeed from "./loja_funcionario.seeder.js";


async function seed() {
  console.log("🌱 Iniciando seed do banco de dados...");

  try {
    // 1. Campanhas (sem dependências)
    console.log("📋 1/10 - Seeding campanhas...");
    await campanhaSeed();

    // 2. Tipos de Capacidades (sem dependências)
    console.log("🔐 2/10 - Seeding tipos de capacidades...");
    await tipoCapacidadeSeed();

    // 3. Capacidades (depende de tipos de capacidades)
    console.log("🔑 3/10 - Seeding capacidades...");
    await capacidadeSeed();

    // 4. Funções (sem dependências)
    console.log("👔 4/10 - Seeding funções...");
    await funcaoSeed();

    // 5. Tipos de Pagamento (sem dependências)
    console.log("💳 5/10 - Seeding tipos de pagamento...");
    await tipoPagamentoSeed();

    // 6. Categorias de Pagamento (depende de tipos de pagamento)
    console.log("📈 6/10 - Seeding categorias de pagamento...");
    await categoriaPagamentoSeed();

    // 7. Tipos de Despesa (sem dependências)
    console.log("💸 7/10 - Seeding tipos de despesa...");
    await tipoDespesaSeed();

    // 8. Categorias de Despesa (depende de tipos de despesa)
    console.log("📉 8/10 - Seeding categorias de despesa...");
    await categoriaDespesaSeed();

    console.log("✅ Seed básico concluído com sucesso!");
    console.log("ℹ️  Para continuar o seed completo, descomente as seções de usuários e lojas.");

    /* SEÇÃO COMENTADA - Descomente após configurar usuários
    // 9. Usuários (depende de capacidades)
    console.log("👥 9/10 - Seeding usuários...");
    await userSeed();

    // 10. Lojas (sem dependências de usuários)
    console.log("🏪 10/10 - Seeding lojas...");
    await lojaSeed();

    // 11. Relacionamentos Loja-Funcionário (depende de usuários e lojas)
    console.log("🤝 11/10 - Seeding relacionamentos loja-funcionário...");
    await lojaFuncionarioSeed();
    */

  } catch (error) {
    console.error("❌ Erro durante o seed:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

seed()
  .catch((error) => {
    console.error("Seeding error:", error);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
