import prisma from "../../db/db.js";

export default async function categoriaPagamentoSeed() {
  console.log("🔄 Seeding categorias de pagamento...");

  try {
    // Delete existing records first
    await prisma.categoria_pagamento.deleteMany({});
    console.log("🗑️ Registros existentes de categorias de pagamento removidos");

    // Get tipos de pagamento to create categories
    const tiposPagamento = await prisma.tipo_pagamento.findMany();
    
    if (tiposPagamento.length === 0) {
      console.log("⚠️ Nenhum tipo de pagamento encontrado. Execute o seed de tipos primeiro.");
      return false;
    }

    // Get specific tipos based on enum values
    const pixTipo = tiposPagamento.find(tipo => tipo.tipo === 'PIX');
    const dinheiroTipo = tiposPagamento.find(tipo => tipo.tipo === 'DINHEIRO');
    const cartaoDebitoTipo = tiposPagamento.find(tipo => tipo.tipo === 'CARTAO_DEBITO');
    const cartaoCreditoTipo = tiposPagamento.find(tipo => tipo.tipo === 'CARTAO_CREDITO');
    const cartaoCreditoParceladoTipo = tiposPagamento.find(tipo => tipo.tipo === 'CARTAO_CREDITO_PARCELADO');
    const boletoTipo = tiposPagamento.find(tipo => tipo.tipo === 'BOLETO');
    const defaultTipo = pixTipo || dinheiroTipo || tiposPagamento[0];

    const categoriasPagamento = [
      // Cartão de Crédito - Bandeiras
      {
        nome: "Cielo",
        tipo_pagamento_id: cartaoCreditoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Mastercard",
        tipo_pagamento_id: cartaoCreditoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Amex",
        tipo_pagamento_id: cartaoCreditoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Dinners",
        tipo_pagamento_id: cartaoCreditoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Elo",
        tipo_pagamento_id: cartaoCreditoTipo?.id || defaultTipo.id,
        ativo: true
      },
      // Cartão de Crédito Parcelado - Mesmas Bandeiras
      {
        nome: "Cielo Parcelado",
        tipo_pagamento_id: cartaoCreditoParceladoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Mastercard Parcelado",
        tipo_pagamento_id: cartaoCreditoParceladoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Amex Parcelado",
        tipo_pagamento_id: cartaoCreditoParceladoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Dinners Parcelado",
        tipo_pagamento_id: cartaoCreditoParceladoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Elo Parcelado",
        tipo_pagamento_id: cartaoCreditoParceladoTipo?.id || defaultTipo.id,
        ativo: true
      },
      // Outras categorias
      {
        nome: "Dinheiro",
        tipo_pagamento_id: dinheiroTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "PIX",
        tipo_pagamento_id: pixTipo?.id || defaultTipo.id,
        ativo: true
      },
      // Cartão de Débito - Bandeiras
      {
        nome: "Cielo Débito",
        tipo_pagamento_id: cartaoDebitoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Rede Débito",
        tipo_pagamento_id: cartaoDebitoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Mastercard Débito",
        tipo_pagamento_id: cartaoDebitoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Alelo Débito",
        tipo_pagamento_id: cartaoDebitoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Serviços",
        tipo_pagamento_id: pixTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Produtos",
        tipo_pagamento_id: dinheiroTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Boleto",
        tipo_pagamento_id: boletoTipo?.id || defaultTipo.id,
        ativo: true
      },
      // TEF - Transferência Eletrônica de Fundos
      {
        nome: "TEF Cielo",
        tipo_pagamento_id: cartaoCreditoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "TEF Cielo Parcelado",
        tipo_pagamento_id: cartaoCreditoParceladoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "TEF Cielo Débito",
        tipo_pagamento_id: cartaoDebitoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "TEF Mastercard",
        tipo_pagamento_id: cartaoCreditoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "TEF Mastercard Parcelado",
        tipo_pagamento_id: cartaoCreditoParceladoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "TEF Mastercard Débito",
        tipo_pagamento_id: cartaoDebitoTipo?.id || defaultTipo.id,
        ativo: true
      }
    ];

    // Create categorias de pagamento
    const createdCategorias = await prisma.categoria_pagamento.createMany({
      data: categoriasPagamento
    });

    console.log(`✅ ${createdCategorias.count} categorias de pagamento criadas com sucesso!`);
    return true;

  } catch (error) {
    console.error("❌ Erro ao criar categorias de pagamento:", error);
    throw error;
  }
}
