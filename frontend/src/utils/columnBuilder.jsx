import React from 'react';
import { FaEdit, FaTrashAlt } from 'react-icons/fa';
import { formatCurrency, formatDate } from './formattDateCurrency';
import ProfileImage from '../components/common/ProfileImage';

/**
 * Checks if a user has permission based on admin status and capabilities
 * @param {Object} options - Permission options
 * @param {boolean} options.isAdmin - Whether the user is an admin
 * @param {Array} options.userCapabilities - Array of user capabilities
 * @param {Array} options.requiredCapabilities - Array of required capabilities (any match grants permission)
 * @param {string} actionType - Optional action type to check specific permissions
 * @returns {boolean} - Whether the user has permission
 */
export function hasPermission({ isAdmin, userCapabilities = [], requiredCapabilities = [], actionCapabilities = {} }, actionType = null) {
  // Admin always has permission
  if (isAdmin) return true;

  // If action type is provided and action-specific capabilities exist, use those
  if (actionType && actionCapabilities && actionCapabilities[actionType]) {
    return actionCapabilities[actionType].some(cap => userCapabilities.includes(cap));
  }

  // Otherwise fall back to general required capabilities
  if (!requiredCapabilities.length) return false;

  // Check if user has any of the required capabilities
  return requiredCapabilities.some(cap => userCapabilities.includes(cap));
}

/**
 * Builds a currency column with proper formatting
 * @param {string} accessor - The property name in the data object
 * @param {string} header - The column header text
 * @param {string} className - Optional CSS class for the column
 * @returns {Object} - Column configuration
 */
export function buildCurrencyColumn(accessor, header, className = 'min-w-[130px]') {
  return {
    header,
    accessor,
    className,
    render: (row) => formatCurrency(row[accessor])
  };
}

/**
 * Builds a date column with proper formatting
 * @param {string} accessor - The property name in the data object
 * @param {string} header - The column header text
 * @param {string} className - Optional CSS class for the column
 * @returns {Object} - Column configuration
 */
export function buildDateColumn(accessor, header, className = 'min-w-[120px]') {
  return {
    header,
    accessor,
    className,
    render: (row) => formatDate(row[accessor])
  };
}

/**
* Builds a progress column with percentage and visual indicator
  * @param { string } realizadoField - Field name for the realized value
    * @param { string } metaField - Field name for the target value
      * @param { string } header - Column header text
        * @param { object } options - Additional options for the column
          * @returns { object } Column configuration
            */
export const buildProgressColumn = (realizadoField, metaField, header = 'Progresso', options = {}) => {
  return {
    header,
    accessor: `${realizadoField}_progress`,
    className: options.className || 'min-w-[120px]',
    cellClassName: options.cellClassName || '',
    render: (row) => {
      // Handle Brazilian currency format (1.000,00 -> 1000.00)
      const parseBrazilianCurrency = (value) => {
        if (typeof value !== 'string') return value;

        // Remove currency symbol and any non-numeric chars except comma and dot
        const cleanValue = value.replace(/[R$\s]/g, '').trim();

        // Replace dots (thousand separators) and convert comma to dot for decimal
        return parseFloat(cleanValue.replace(/\./g, '').replace(',', '.')) || 0;
      };

      const valorMeta = parseBrazilianCurrency(row[metaField]);
      const valorRealizado = parseBrazilianCurrency(row[realizadoField]);

      // Avoid division by zero
      if (valorMeta === 0) return '0%';

      // Calculate percentage
      const rawPercentage = (valorRealizado / valorMeta) * 100;
      const percentage = Math.min(Math.round(rawPercentage), 100);

      return (
        <div className="flex flex-col w-full">
          <div className="flex justify-between mb-1">
            <span className="text-xs font-medium">{percentage}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2.5">
            <div
              className={`h-2.5 rounded-full ${percentage < 30 ? 'bg-red-500' :
                percentage < 70 ? 'bg-yellow-500' : 'bg-green-500'
                }`}
              style={{ width: `${percentage}%` }}
            ></div>
          </div>
        </div>
      );
    }
  };
};


/**
 * Builds a status column with toggle functionality
 * @param {Function} handleActiveChange - Function to call when status is toggled
 * @param {Object} permissionOptions - Permission options
 * @returns {Object} - Column configuration
 */
export function buildStatusColumn(handleActiveChange, permissionOptions) {
  return {
    header: 'Status',
    accessor: 'ativo',
    cellClassName: 'text-center',
    className: 'w-[80px]',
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
          disabled={!hasPermission(permissionOptions, 'status')}
          title={!hasPermission(permissionOptions, 'status') ? 'Você não tem permissão para alterar o status' : ''}
        />
      </div>
    )
  };
}

/**
 * Builds an actions column with edit and delete buttons
 * @param {Object} handlers - Handler functions
 * @param {Function} handlers.onEdit - Function to call when edit button is clicked
 * @param {Function} handlers.onDelete - Function to call when delete button is clicked
 * @param {Object} permissionOptions - Permission options
 * @param {Object} options - Additional options
 * @returns {Object} - Column configuration
 */
export function buildActionsColumn(
  { onEdit, onDelete },
  permissionOptions,
  options = { showEdit: true, showDelete: true, nameField: 'nome' }
) {
  const { showEdit, showDelete, nameField } = options;

  return {
    header: 'Ações',
    accessor: 'actions',
    cellClassName: 'text-center',
    className: 'w-[80px]',
    render: (row) => (
      <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
        {showEdit && (
          <button
            className={`btn btn-xs btn-ghost tooltip bg-primary/20 text-primary ${!hasPermission(permissionOptions, 'edit') ? 'opacity-50 cursor-not-allowed' : ''}`}
            data-tip="Editar"
            onClick={() => onEdit(row.id)}
            disabled={!hasPermission(permissionOptions, 'edit')}
            title={!hasPermission(permissionOptions, 'edit') ? 'Você não tem permissão para editar' : 'Editar'}
          >
            <FaEdit />
          </button>
        )}
        {showDelete && (
          <button
            className={`btn btn-xs btn-ghost tooltip bg-error/20 text-error ${!hasPermission(permissionOptions, 'delete') ? 'opacity-50 cursor-not-allowed' : ''}`}
            data-tip="Deletar"
            onClick={() => onDelete(row.id, row[nameField] || row.username || row.email || 'Item')}
            disabled={!hasPermission(permissionOptions, 'delete')}
            title={!hasPermission(permissionOptions, 'delete') ? 'Você não tem permissão para excluir' : 'Deletar'}
          >
            <FaTrashAlt />
          </button>
        )}
      </div>
    )
  };
}

/**
 * Builds base columns from data object
 * @param {Array} data - Array of data objects
 * @param {Array} hiddenFields - Array of field names to exclude
 * @param {Object} customHeaders - Object mapping field names to custom headers
 * @returns {Array} - Array of column configurations
 */
export function buildBaseColumns(data, hiddenFields = [], customHeaders = {}) {
  if (!data || !data.length) return [];

  return Object.keys(data[0])
    .filter(key => !hiddenFields.includes(key))
    .map(key => ({
      header: customHeaders[key] || key.charAt(0).toUpperCase() + key.slice(1),
      accessor: key,
      className: 'min-w-[50px]',
      render: (row) => row[key]
    }));
}

/**
 * Builds a column for displaying multiple related items (like stores and functions)
 * @param {string} accessor - The property name in the data object that contains the array
 * @param {string} header - The column header text
 * @param {Object} options - Configuration options
 * @returns {Object} - Column configuration
 */
export function buildRelatedItemsColumn(accessor, header, options = {}) {
  const {
    nameField = 'nome',
    codeField = 'codigo',
    maxItems = 6,
    className = 'min-w-[100px]',
    emptyText = 'None assigned',
    showCode = true,
    relationField = null, // Optional field to access a nested relation
    badgeColorClass = 'badge-primary'
  } = options;

  return {
    header,
    accessor,
    className,
    render: (row) => {
      // Get the array of items, handling possible nested relations
      let items = row[accessor] || [];

      if (!items || items.length === 0) {
        return <span className="text-gray-400 text-xs italic">{emptyText}</span>;
      }

      // Display the first few items with badges
      const displayItems = items.slice(0, maxItems);
      const remainingCount = items.length - maxItems;

      return (
        <div className="flex flex-wrap gap-1">
          {displayItems.map((item, index) => {
            // Handle nested property paths (e.g., 'campanha.nome')
            let displayName;
            let displayCode;

            // If relationField is provided, access the nested relation
            const relatedItem = relationField ? item[relationField] : item;

            // Handle nested property paths for name field
            if (nameField.includes('.')) {
              // Handle dot notation for nested properties
              const parts = nameField.split('.');
              let value = item; // Start with the original item
              
              for (const part of parts) {
                value = value?.[part];
                if (value === undefined) break;
              }
              displayName = value || 'N/A';
            } else {
              displayName = relatedItem?.[nameField] || 'N/A';
            }

            // Handle nested property paths for code field
            if (showCode && codeField) {
              if (codeField.includes('.')) {
                // Handle dot notation for nested properties
                const parts = codeField.split('.');
                let value = item; // Start with the original item
                
                for (const part of parts) {
                  value = value?.[part];
                  if (value === undefined) break;
                }
                displayCode = value;
              } else {
                displayCode = relatedItem?.[codeField];
              }
            }

            return (
              <span
                key={index}
                className={`badge ${badgeColorClass} badge-xs`}
                title={displayName}
              >
                {displayName}
                {showCode && displayCode && ` (${displayCode})`}
              </span>
            );
          })}
          {remainingCount > 0 && (
            <span className="badge badge-neutral badge-sm">
              +{remainingCount} more
            </span>
          )}
        </div>
      );
    }
  };
}

/**
 * Builds a column for displaying store information
 * @param {string} header - The column header text
 * @param {Object} options - Additional options
 * @returns {Object} - Column configuration
 */
export function buildStoreColumn(header = 'Lojas', options = {}) {
  const {
    className = 'min-w-[150px]',
    maxItems = 2,
    showDefault = true
  } = options;

  // Define position-based color classes
  const positionColors = [
    'bg-blue-100 text-blue-800 border-blue-200',    // First item
    'bg-green-100 text-green-800 border-green-200', // Second item
    'bg-purple-100 text-purple-800 border-purple-200' // Third item
  ];

  return {
    header,
    accessor: 'colaboradores',
    className,
    render: (row) => {
      const colaboradores = row.colaboradores || [];

      if (!colaboradores || colaboradores.length === 0) {
        return <span className="text-gray-400 text-xs italic">Sem lojas</span>;
      }

      // Get default store ID
      const defaultStoreId = row.loja_padrao_id;

      // Sort colaboradores to put default store first
      const sortedColaboradores = [...colaboradores].sort((a, b) => {
        if (a.loja && a.loja.id === defaultStoreId) return -1;
        if (b.loja && b.loja.id === defaultStoreId) return 1;
        return 0;
      });

      // Display the first few items
      const displayItems = sortedColaboradores.slice(0, maxItems);
      const remainingCount = colaboradores.length - maxItems;

      return (
        <div className="flex flex-col gap-1">
          {displayItems.map((col, index) => {
            // Check if loja exists before accessing its properties
            if (!col.loja) {
              return null;
            }

            const isDefault = showDefault && col.loja.id === defaultStoreId;
            // Get color classes based on position (use the last defined color if index exceeds array length)
            const colorClasses = positionColors[index] || positionColors[positionColors.length - 1];

            // Extract the background and text color classes
            const bgColorClass = colorClasses.split(' ').find(cls => cls.startsWith('bg-'));
            const textColorClass = colorClasses.split(' ').find(cls => cls.startsWith('text-'));

            return (
              <div key={index} className="flex items-center text-left">
                <span className={`badge ${colorClasses} badge-sm opacity-80 text-xs text-left`}>
                  {col.loja.nome || 'Unknown'}
                  {col.loja.codigo && ` (${col.loja.codigo})`}
                </span>
                {isDefault && (
                  <span className={`badge ${bgColorClass} ${textColorClass} badge-xs text-[10px] px-1 ml-1`}>
                    Default
                  </span>
                )}
              </div>
            );
          })}

          {remainingCount > 0 && (
            <span className="badge badge-neutral badge-sm opacity-70 text-xs">
              +{remainingCount} mais
            </span>
          )}
        </div>
      );
    }
  };
}


/**
 * Builds a column for displaying function information
 * @param {string} header - The column header text
 * @param {Object} options - Additional options
 * @returns {Object} - Column configuration
 */
export function buildFunctionColumn(header = 'Funções', options = {}) {
  const {
    className = 'min-w-[100px]',
    maxItems = 2
  } = options;

  // Define position-based color classes - SAME as in buildStoreColumn
  const positionColors = [
    'bg-blue-100 text-blue-800 border-blue-200',    // First item
    'bg-green-100 text-green-800 border-green-200', // Second item
    'bg-purple-100 text-purple-800 border-purple-200' // Third item
  ];

  return {
    header,
    accessor: 'colaboradores',
    className,
    render: (row) => {
      const colaboradores = row.colaboradores || [];

      if (!colaboradores || colaboradores.length === 0) {
        return <span className="text-gray-400 text-xs italic">Sem funções</span>;
      }

      // Get default store ID to match sorting with store column
      const defaultStoreId = row.loja_padrao_id;

      // Sort colaboradores to match the order in the store column
      const sortedColaboradores = [...colaboradores].sort((a, b) => {
        if (a.loja && a.loja.id === defaultStoreId) return -1;
        if (b.loja && b.loja.id === defaultStoreId) return 1;
        return 0;
      });

      // Display the first few items
      const displayItems = sortedColaboradores.slice(0, maxItems);
      const remainingCount = colaboradores.length - maxItems;

      return (
        <div className="flex flex-col gap-1">
          {displayItems.map((col, index) => {
            // Check if funcao exists before accessing its properties
            if (!col.funcao) {
              return null;
            }

            // Get color classes based on position (use the last defined color if index exceeds array length)
            const colorClasses = positionColors[index] || positionColors[positionColors.length - 1];

            return (
              <div key={index} className="flex items-center">
                <div className="w-full inline-block">
                  <span className={`badge ${colorClasses} badge-sm opacity-80 text-xs w-full truncate text-left justify-start`}>
                    {col.funcao.nome || 'Unknown'}
                    {col.funcao.codigo && ` (${col.funcao.codigo})`}
                  </span>
                </div>
              </div>
            );
          })}

          {remainingCount > 0 && (
            <span className="badge badge-neutral badge-sm opacity-70 text-xs">
              +{remainingCount} mais
            </span>
          )}
        </div>
      );
    }
  };
}

/**
 * Builds a summary card component for displaying totals
 * @param {Object} options - Configuration options
 * @param {Function} options.calculateTotals - Function to calculate totals from data
 * @param {Array} options.summaryFields - Fields to display in summary
 * @param {String} options.className - Additional CSS classes
 * @returns {Function} - Render function for summary component
 */
export function buildSummaryCard(options = {}) {
  const {
    // This is actually used when calling calculateTotals(data) below
    // eslint-disable-next-line no-unused-vars
    calculateTotals = (data) => ({}),
    summaryFields = [],
    className = '',
    icon = null
  } = options;

  return function SummaryCard({ data }) {
    // Here calculateTotals is used with the data parameter
    const totals = calculateTotals(data);

    return (
      <div className={`card bg-base-200 shadow-sm p-2 ${className}`}>
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-1">
            {icon || <FaCalculator size={12} className="text-primary" />}
            <span className="text-xs font-medium">Resumo</span>
          </div>
          <div className="flex flex-col items-end">
            {summaryFields.map((field, index) => (
              <div key={index} className="flex items-center gap-1">
                <span className="text-xs">{field.label}:</span>
                <span className={`${field.valueClassName || 'text-sm font-bold'}`}>
                  {field.format ? field.format(totals[field.key]) : totals[field.key]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };
}

/**
 * Builds an expandable/editable row configuration
 * @param {Object} options - Configuration options
 * @param {Function} options.onEdit - Function to call when edit is requested
 * @param {Function} options.onDelete - Function to call when delete is requested (unused but kept for API consistency)
 * @param {Boolean} options.doubleClickToEdit - Whether double-click triggers edit
 * @returns {Object} - Row configuration object
 */
export function buildExpandableRowConfig(options = {}) {
  const {
    onEdit,
    // onDelete is declared but not used in this function
    // keeping it in the parameters for API consistency
    doubleClickToEdit = true,
    expandedContentRender = null
  } = options;

  return {
    onRowClick: doubleClickToEdit ? (row) => onEdit(row.id) : null,
    // Fix: Use the row parameter or remove it if not needed
    rowClassName: () => `hover:bg-base-200 cursor-pointer transition-colors duration-150`,
    rowProps: () => ({
      title: doubleClickToEdit ? "Duplo clique para editar" : "",
      "data-expandable": expandedContentRender ? "true" : "false"
    }),
    expandedContentRender
  };
}

/**
 * Builds a column for displaying user profile images
 * @param {string} header - The column header text
 * @param {Object} options - Additional options
 * @returns {Object} - Column configuration
 */
export function buildProfileImageColumn(header = '', options = {}) {
  const {
    className = 'w-[50px]',
    size = 'w-8 h-8'
  } = options;

  return {
    header,
    accessor: 'profile_img',
    className,
    render: (row) => (
      <ProfileImage 
        publicId={row.profile_img || ''} 
        size={size} 
      />
    )
  };
}