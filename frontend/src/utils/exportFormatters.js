import { formatCurrency } from './formattDateCurrency';

/**
 * Format date for export
 * @param {string} dateString - ISO date string
 * @returns {string} Formatted date string
 */
export const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('pt-BR');
};

/**
 * Format caixa data for export
 * @param {Array} data - Array of caixa records
 * @returns {Array} Formatted data for export
 */
export const formatCaixaData = (data) => {
  if (!data || !data.length) return [];
  
  return data.map(item => ({
    'Data': formatDate(item.data),
    'Descrição': item.descricao || '',
    'Valor': formatCurrency(item.valor),
    'Loja': item.loja?.nome || 'N/A',
    'Tipo de Pagamento': item.tipoPagamento?.descricao || 'N/A',
    'Categoria': item.categoriaPagamento?.nome || 'N/A',
    'Usuário': item.usuario?.fullName || item.usuario?.username || 'N/A',
    'Sistema': item.sistema ? 'Sim' : 'Não'
  }));
};

/**
 * Format ponto extra data for export
 * @param {Array} data - Array of ponto extra records
 * @returns {Array} Formatted data for export
 */
export const formatPontoExtraData = (data) => {
  if (!data || !data.length) return [];
  
  return data.map(item => ({
    'Data': formatDate(item.data),
    'Descrição': item.descricao || '',
    'Valor': formatCurrency(item.valor),
    'Loja': item.loja?.nome || 'N/A',
    'Ponto Extra': item.pontoExtra?.nome || 'N/A',
    'Tipo de Pagamento': item.tipoPagamento?.descricao || 'N/A',
    'Categoria': item.categoriaPagamento?.nome || 'N/A',
    'Usuário': item.usuario?.fullName || item.usuario?.username || 'N/A',
    'Sistema': item.sistema ? 'Sim' : 'Não'
  }));
};

/**
 * Format venda corporativa data for export
 * @param {Array} data - Array of venda corporativa records
 * @returns {Array} Formatted data for export
 */
export const formatVendaCorporativaData = (data) => {
  if (!data || !data.length) return [];
  
  return data.map(item => ({
    'Data': formatDate(item.data),
    'Descrição': item.descricao || '',
    'Valor': formatCurrency(item.valor),
    'Loja': item.loja?.nome || 'N/A',
    'Venda Corporativa': item.vendasCorporativas?.nome || 'N/A',
    'Tipo de Pagamento': item.tipoPagamento?.descricao || 'N/A',
    'Categoria': item.categoriaPagamento?.nome || 'N/A',
    'Usuário': item.usuario?.fullName || item.usuario?.username || 'N/A',
    'Sistema': item.sistema ? 'Sim' : 'Não'
  }));
};

/**
 * Format despesa data for export
 * @param {Array} data - Array of despesa records
 * @returns {Array} Formatted data for export
 */
export const formatDespesaData = (data) => {
  if (!data || !data.length) return [];
  
  return data.map(item => ({
    'Data': formatDate(item.data),
    'Descrição': item.descricao || '',
    'Valor': formatCurrency(item.valor),
    'Loja': item.loja?.nome || 'N/A',
    'Tipo de Despesa': item.tipoDespesa?.nome || 'N/A',
    'Categoria': item.categoriaDespesa?.nome || 'N/A',
    'Usuário': item.usuario?.fullName || item.usuario?.username || 'N/A',
    'Comprovante': item.comprovante ? 'Sim' : 'Não'
  }));
};

/**
 * Get formatter function based on data type
 * @param {string} type - Data type
 * @returns {Function} Formatter function
 */
export const getFormatter = (type) => {
  switch (type) {
    case 'caixa':
      return formatCaixaData;
    case 'pontoExtra':
      return formatPontoExtraData;
    case 'vendaCorporativa':
      return formatVendaCorporativaData;
    case 'despesa':
      return formatDespesaData;
    default:
      return (data) => data; // Return data as is
  }
};
