import prisma from "../../db/db.js";

export default async function categoriaDespesaSeed() {
  console.log("🔄 Seeding categorias de despesa...");

  try {
    // Delete existing records first
    await prisma.categoria_despesa.deleteMany({});
    console.log("🗑️ Registros existentes de categorias de despesa removidos");

    // Get tipos de despesa to create categories
    const tiposDespesa = await prisma.tipo_despesa.findMany();
    
    if (tiposDespesa.length === 0) {
      console.log("⚠️ Nenhum tipo de despesa encontrado. Execute o seed de tipos primeiro.");
      return false;
    }

    // Get specific tipos for categorization
    const operacionalTipo = tiposDespesa.find(tipo => tipo.nome.includes('Operacionais'));
    const administrativoTipo = tiposDespesa.find(tipo => tipo.nome.includes('Administrativas'));
    const vendasTipo = tiposDespesa.find(tipo => tipo.nome.includes('Vendas'));
    const pessoalTipo = tiposDespesa.find(tipo => tipo.nome.includes('Pessoal'));
    const financeiroTipo = tiposDespesa.find(tipo => tipo.nome.includes('Financeiras'));
    const marketingTipo = tiposDespesa.find(tipo => tipo.nome.includes('Marketing'));
    const manutencaoTipo = tiposDespesa.find(tipo => tipo.nome.includes('Manutenção'));
    const defaultTipo = operacionalTipo || tiposDespesa[0];

    const categoriasDespesa = [
      // Despesas Operacionais
      {
        nome: "Energia Elétrica",
        tipo_despesa_id: operacionalTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Água e Esgoto",
        tipo_despesa_id: operacionalTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Internet e Telefone",
        tipo_despesa_id: operacionalTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Aluguel",
        tipo_despesa_id: operacionalTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Segurança",
        tipo_despesa_id: operacionalTipo?.id || defaultTipo.id,
        ativo: true
      },
      
      // Despesas Administrativas
      {
        nome: "Material de Escritório",
        tipo_despesa_id: administrativoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Software e Licenças",
        tipo_despesa_id: administrativoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Contabilidade",
        tipo_despesa_id: administrativoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Consultorias",
        tipo_despesa_id: administrativoTipo?.id || defaultTipo.id,
        ativo: true
      },
      
      // Despesas com Pessoal
      {
        nome: "Salários",
        tipo_despesa_id: pessoalTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Benefícios",
        tipo_despesa_id: pessoalTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Encargos Sociais",
        tipo_despesa_id: pessoalTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Treinamentos",
        tipo_despesa_id: pessoalTipo?.id || defaultTipo.id,
        ativo: true
      },
      
      // Despesas de Vendas
      {
        nome: "Comissões",
        tipo_despesa_id: vendasTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Amostras e Brindes",
        tipo_despesa_id: vendasTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Frete e Entregas",
        tipo_despesa_id: vendasTipo?.id || defaultTipo.id,
        ativo: true
      },
      
      // Despesas de Marketing
      {
        nome: "Publicidade Online",
        tipo_despesa_id: marketingTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Material Gráfico",
        tipo_despesa_id: marketingTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Eventos e Feiras",
        tipo_despesa_id: marketingTipo?.id || defaultTipo.id,
        ativo: true
      },
      
      // Despesas Financeiras
      {
        nome: "Taxas Bancárias",
        tipo_despesa_id: financeiroTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Juros e Multas",
        tipo_despesa_id: financeiroTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "IOF e Impostos",
        tipo_despesa_id: financeiroTipo?.id || defaultTipo.id,
        ativo: true
      },
      
      // Manutenção e Reparos
      {
        nome: "Manutenção Equipamentos",
        tipo_despesa_id: manutencaoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Reparos Prediais",
        tipo_despesa_id: manutencaoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Limpeza",
        tipo_despesa_id: manutencaoTipo?.id || defaultTipo.id,
        ativo: true
      },
      
      // Outras categorias comuns
      {
        nome: "Combustível",
        tipo_despesa_id: operacionalTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Viagens e Hospedagem",
        tipo_despesa_id: administrativoTipo?.id || defaultTipo.id,
        ativo: true
      },
      {
        nome: "Seguros",
        tipo_despesa_id: operacionalTipo?.id || defaultTipo.id,
        ativo: true
      }
    ];

    // Create categorias de despesa
    const createdCategorias = await prisma.categoria_despesa.createMany({
      data: categoriasDespesa
    });

    console.log(`✅ ${createdCategorias.count} categorias de despesa criadas com sucesso!`);
    return true;

  } catch (error) {
    console.error("❌ Erro ao criar categorias de despesa:", error);
    throw error;
  }
}
