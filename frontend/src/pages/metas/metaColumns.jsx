import React from 'react';
import { FaEdit, FaTrashAlt } from 'react-icons/fa';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// Formatting functions
const formatCurrency = (value) => {
  // Check if value is already a string (pre-formatted)
  if (typeof value === 'string') {
    // If it's a string but doesn't include R$, add it
    if (!value.includes('R$')) {
      return `R$ ${value}`;
    }
    return value; // Already has R$
  }
  
  // If it's a number, format it with Intl.NumberFormat
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
};

const formatDate = (dateString) => {
  if (!dateString) return '';
  return format(new Date(dateString), 'dd/MM/yyyy', { locale: ptBR });
};

export const getMetaColumns = ({
  metas,
  handleActiveChange,
  hasEditPermission,
  hasDeletePermission,
  onEdit,
  onDelete
}) => {
  if (!metas || !metas.length) return [];

  // Define fields to hide from the table
  const hiddenFields = [
    'id', 'created_at', 'updated_at', 'metasIndividuais', 'campanhas',
    'mes_inicial', 'ano_inicial', 'mes_final', 'ano_final', 'loja_id',
    'loja', 'ativo','descricao' // Add 'ativo' to hidden fields to handle it separately
  ];

  // Define custom headers for better display
  const customHeaders = {
    nome: 'Nome',
    descricao: 'Descrição',
    valor: 'Valor',
    data_inicial: 'Data Inicial',
    data_final: 'Data Final',
    loja_nome: 'Loja',
    ativo: 'Status',
  };

  // Generate columns dynamically from the data
  const dynamicColumns = Object.keys(metas[0])
    .filter(key => !hiddenFields.includes(key))
    .map(key => {
      if (key === 'valor') {
        return {
          header: customHeaders[key] || key.charAt(0).toUpperCase() + key.slice(1),
          accessor: `${key}_field`,
          className: 'w-[150px]', // Fixed width instead of min/max
          render: (row) => formatCurrency(row.valor)
        };
      } else if (key === 'data_inicial' || key === 'data_final') {
        return {
          header: customHeaders[key] || key.charAt(0).toUpperCase() + key.slice(1),
          accessor: `${key}_field`,
          className: 'w-[120px]', // Fixed width for dates
          render: (row) => formatDate(row[key])
        };
      } else if (key === 'descricao') {
        return {
          header: customHeaders[key] || key.charAt(0).toUpperCase() + key.slice(1),
          accessor: `${key}_field`,
          className: 'w-[200px]', // Wider for description
          render: (row) => row.descricao || '-'
        };
      } else {
        return {
          header: customHeaders[key] || key.charAt(0).toUpperCase() + key.slice(1),
          accessor: `${key}_field`,
          className: 'w-[150px]', // Default width
          render: (row) => row[key]
        };
      }
    });

  // Add custom columns that don't directly map to model fields
  const customColumns = [
    {
      header: customHeaders['loja_nome'],
      accessor: 'loja_nome_custom',
      className: 'w-[150px]', // Fixed width
      render: (row) => row.loja?.nome || '-'
    }
  ];

  // Create status column (moved to just before actions)
  const statusColumn = {
    header: customHeaders['ativo'],
    accessor: 'ativo_status',
    cellClassName: 'text-center',
    className: 'w-[100px]', // Fixed width
    render: (row) => (
      <div className="flex items-center gap-2 justify-left">
        <span className={`px-2 py-1 rounded-full text-xs min-w-[60px] text-center ${row.ativo ? 'bg-success/20 text-success' : 'bg-error/20 text-error'}`}>
          {row.ativo ? 'Ativo' : 'Inativo'}
        </span>
        <input
          type="checkbox"
          className={`toggle ${row.ativo ? 'toggle-success' : 'toggle-error'}`}
          checked={row.ativo}
          onChange={() => handleActiveChange(row.id, row.ativo)}
          onClick={(e) => e.stopPropagation()}
          disabled={!hasEditPermission}
        />
      </div>
    )
  };

  // Add actions column
  const actionsColumn = {
    header: 'Ações',
    accessor: 'actions_custom',
    cellClassName: 'text-center',
    className: 'w-[100px]', // Fixed width
    render: (row) => (
      <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
        <button
          className="btn btn-xs btn-ghost tooltip bg-primary/20 text-primary"
          data-tip="Editar"
          onClick={() => onEdit(row.id)}
        >
          <FaEdit />
        </button>
        <button
          className={`btn btn-xs btn-ghost tooltip bg-error/20 text-error ${!hasDeletePermission ? 'opacity-50 cursor-not-allowed' : ''}`}
          data-tip="Deletar"
          onClick={() => onDelete(row.id, row.nome)}
          disabled={!hasDeletePermission}
        >
          <FaTrashAlt />
        </button>
      </div>
    )
  };

  // Return columns with status just before actions
  return [...dynamicColumns, ...customColumns, statusColumn, actionsColumn];
};