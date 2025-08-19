import prisma from "../../db/db.js";

export default async function tipoDespesaSeed() {
  console.log("🔄 Seeding tipos de despesa...");

  try {
    // Delete existing records first
    await prisma.tipo_Despesa.deleteMany({});
    console.log("🗑️ Registros existentes de tipos de despesa removidos");

    const tiposDespesa = [
      {
        nome: "Despesas Operacionais",
        ativo: true
      },
      {
        nome: "Despesas Administrativas",
        ativo: true
      },
      {
        nome: "Despesas de Vendas",
        ativo: true
      },
      {
        nome: "Despesas Financeiras",
        ativo: true
      },
      {
        nome: "Despesas com Pessoal",
        ativo: true
      },
      {
        nome: "Despesas Tributárias",
        ativo: true
      },
      {
        nome: "Despesas de Marketing",
        ativo: true
      },
      {
        nome: "Despesas Extraordinárias",
        ativo: true
      },
      {
        nome: "Investimentos",
        ativo: true
      },
      {
        nome: "Manutenção e Reparos",
        ativo: true
      }
    ];

    // Create tipos de despesa
    const createdTipos = await prisma.tipo_Despesa.createMany({
      data: tiposDespesa
    });

    console.log(`✅ ${createdTipos.count} tipos de despesa criados com sucesso!`);
    return true;

  } catch (error) {
    console.error("❌ Erro ao criar tipos de despesa:", error);
    throw error;
  }
}
