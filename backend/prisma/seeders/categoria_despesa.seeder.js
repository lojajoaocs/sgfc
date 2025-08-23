import prisma from "../../db/db.js";

export default async function categoriaDespesaSeed() {
  console.log("🔄 Seeding categorias de despesa...");

  try {
    // Clean up corrupted records with encoding issues first
    await prisma.categoria_despesa.deleteMany({
      where: {
        OR: [
          { nome: { contains: "ElÃ©trica" } },
          { nome: { contains: "Ãgua" } },
          { nome: { contains: "SeguranÃ§a" } },
          { nome: { contains: "EscritÃ³rio" } },
          { nome: { contains: "LicenÃ§as" } },
          { nome: { contains: "SalÃ¡rios" } },
          { nome: { contains: "BenefÃ­cios" } },
          { nome: { contains: "ComissÃµes" } }
        ]
      }
    });
    console.log("🗑️ Registros com problemas de encoding removidos");

    // Get tipos de despesa to create categories
    const tiposDespesa = await prisma.tipo_despesa.findMany();
    
    if (tiposDespesa.length === 0) {
      console.log("⚠️ Nenhum tipo de despesa encontrado. Execute o seed de tipos primeiro.");
      return false;
    }

    const operacional = tiposDespesa.find(t => t.nome.includes('Operacionais'));
    const administrativo = tiposDespesa.find(t => t.nome.includes('Administrativas'));
    const vendas = tiposDespesa.find(t => t.nome.includes('Vendas'));
    const pessoal = tiposDespesa.find(t => t.nome.includes('Pessoal'));
    const defaultTipo = operacional || tiposDespesa[0];

    const categoriasDespesa = [
      // Despesas Operacionais
      {
        nome: "Energia Elétrica",
        tipo_despesa_id: operacional?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Água e Esgoto",
        tipo_despesa_id: operacional?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Internet e Telefone",
        tipo_despesa_id: operacional?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Aluguel",
        tipo_despesa_id: operacional?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Segurança",
        tipo_despesa_id: operacional?.id || defaultTipo.id,
        ativo: true
      },
      // Despesas Administrativas
      {
        nome: "Material de Escritório",
        tipo_despesa_id: administrativo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Software e Licenças",
        tipo_despesa_id: administrativo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Contabilidade",
        tipo_despesa_id: administrativo?.id || defaultTipo.id,
        ativo: true
      },
      // Despesas com Pessoal
      {
        nome: "Salários",
        tipo_despesa_id: pessoal?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Benefícios",
        tipo_despesa_id: pessoal?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Encargos Sociais",
        tipo_despesa_id: pessoal?.id || defaultTipo.id,
        ativo: true
      },
      // Despesas de Vendas
      {
        nome: "Comissões",
        tipo_despesa_id: vendas?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Frete e Entregas",
        tipo_despesa_id: vendas?.id || defaultTipo.id,
        ativo: true
      }
    ];

    // Create categorias de despesa
    const createdCategorias = await prisma.categoria_despesa.createMany({
      data: categoriasDespesa,
      skipDuplicates: true
    });

    console.log(`✅ ${createdCategorias.count} categorias de despesa criadas com sucesso!`);
    return true;

  } catch (error) {
    console.error("❌ Erro ao criar categorias de despesa:", error);
    throw error;
  }
}
