import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const formatCurrency = (value) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
};

export const formatDate = (dateString) => {
  if (!dateString) return '';
  return format(new Date(dateString), 'dd/MM/yyyy', { locale: ptBR });
};

export const formatPeriod = (meta) => {
  return `${meta.mes_inicial}/${meta.ano_inicial} - ${meta.mes_final}/${meta.ano_final}`;
};
