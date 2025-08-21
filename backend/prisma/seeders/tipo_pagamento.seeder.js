import prisma from "../../db/db.js";

export default async function tipoPagamentoSeed() {
  console.log("🔄 Seeding tipos de pagamento...");

  try {
    // Clean up all existing records to avoid duplicates
    await prisma.tipo_pagamento.deleteMany({});
    console.log("🗑️ Registros existentes de tipos de pagamento removidos");

    const tiposPagamento = [
      {
        descricao: "Cartão de Crédito",
        tipo: "CARTAO_CREDITO",
        ativo: true
      },
      {
        descricao: "Cartão de Crédito Parcelado",
        tipo: "CARTAO_CREDITO_PARCELADO",
        ativo: true
      },
      {
        descricao: "Cartão de Débito",
        tipo: "CARTAO_DEBITO",
        ativo: true
      },
      {
        descricao: "Dinheiro",
        tipo: "DINHEIRO",
        ativo: true
      },
      {
        descricao: "Cheque",
        tipo: "CHEQUE",
        ativo: false
      },
      {
        descricao: "Boleto",
        tipo: "BOLETO",
        ativo: true
      },
      {
        descricao: "Cartão Alimentação",
        tipo: "CARTAO_ALIMENTACAO",
        ativo: true
      },
      {
        descricao: "PIX",
        tipo: "PIX",
        ativo: true
      }
    ];

    // Create tipos de pagamento with proper encoding
    const createdTipos = await prisma.tipo_pagamento.createMany({
      data: tiposPagamento,
      skipDuplicates: true
    });

    console.log(`✅ ${createdTipos.count} tipos de pagamento criados com sucesso!`);
    return true;

  } catch (error) {
    console.error("❌ Erro ao criar tipos de pagamento:", error);
    throw error;
  }
}
