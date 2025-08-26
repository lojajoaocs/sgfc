import React, { useState, useCallback } from 'react';
import { FaSearch, FaPlus, FaStore, FaToggleOn, FaToggleOff, FaInfoCircle } from 'react-icons/fa';
import DataTable from './DataTable';
import Loading from '../Loading';
import { useDebounce } from '../../hooks/useDebounce';

/**
 * Enhanced DataTable component with consistent UI, search, filters, and expandable rows
 */
export default function EnhancedDataTable({
  data = [],
  columns = [],
  isLoading = false,
  title = '',
  subtitle = '',
  emptyMessage = 'Nenhum item encontrado',
  onSearch = null,
  onRowClick = null,
  showActiveFilter = false,
  activeFilterValue = false,
  onActiveFilterChange = null,
  lojaFilterOptions = null,
  lojaFilterValue = '',
  onLojaFilterChange = null,
  canCreate = false,
  onCreateClick = null,
  createButtonLabel = 'Novo Item',
  expandableConfig = null,
  searchPlaceholder = 'Buscar...',
  additionalFilters = null,
  className = '',
  containerWidth = 'w-full max-w-6xl',

  // Props for styling
  titleIcon = null,
  primaryColor = 'primary',
  secondaryColor = 'secondary',

  // Props for custom layout
  customSearchAndFilters = null,
  createButtonPosition = 'default', // 'top', 'default', or 'none'

  // Action button handlers and permissions
  actions = {
    canToggleActive: false,
    onToggleActive: null,
    isUpdatingStatus: false,
    activeField: 'ativo',

    canEdit: false,
    onEdit: null,
    editLabel: 'Editar',

    canDelete: false,
    onDelete: null,
    isDeleting: false,
    deleteLabel: 'Excluir',

    customActions: null
  }
}) {
  // Local search state if no external handler is provided
  const [localSearchQuery, setLocalSearchQuery] = useState('');

  // Debounced search handler
  const debouncedSearch = useDebounce((value) => {
    if (onSearch) {
      onSearch(value);
    } else {
      setLocalSearchQuery(value);
    }
  }, 300);

  // Handle search input change
  const handleSearchChange = useCallback((e) => {
    debouncedSearch(e.target.value);
  }, [debouncedSearch]);

  // Prepare expandable row configuration for DataTable
  /* const expandableRowConfig = expandableConfig ? {
    isRowExpanded: expandableConfig.isRowExpanded,
    onRowClick: expandableConfig.onRowClick || onRowClick,
    expandedContentRender: expandableConfig.renderExpandedContent //|| expandableConfig.expandedContentRender,
  } : null; */

  const expandableRowConfig = expandableConfig ? {
    isRowExpanded: expandableConfig.isRowExpanded || (() => false),
    onRowClick: expandableConfig.onRowClick || onRowClick || (() => {}),
    expandedContentRender: expandableConfig.renderExpandedContent || expandableConfig.expandedContentRender || (() => null)
  } : null;
  

  // Filter data locally if no external search handler is provided
  const filteredData = useCallback(() => {
    if (!onSearch && localSearchQuery) {
      return data.filter(item => {
        // Basic search across all string properties
        return Object.values(item).some(value =>
          typeof value === 'string' &&
          value.toLowerCase().includes(localSearchQuery.toLowerCase())
        );
      });
    }
    return data;
  }, [data, localSearchQuery, onSearch]);

  // Generate action buttons for a row
  const generateActionButtons = useCallback((item) => {
    if (!actions) return null;

    const {
      canToggleActive, onToggleActive, isUpdatingStatus, activeField,
      canEdit, onEdit, editLabel,
      canDelete, onDelete, isDeleting, deleteLabel,
      customActions
    } = actions;

    // Check if function or boolean for permissions
    const canToggleActiveForItem = typeof canToggleActive === 'function' ? canToggleActive(item) : canToggleActive;
    const canEditForItem = typeof canEdit === 'function' ? canEdit(item) : canEdit;
    const canDeleteForItem = typeof canDelete === 'function' ? canDelete(item) : canDelete;

    const isActive = item[activeField];

    return (
      <div className="flex justify-end gap-1">
        {/* Toggle active status button */}
        {canToggleActiveForItem && onToggleActive && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleActive(item);
            }}
            className="btn btn-ghost btn-xs p-0 min-h-0 h-6"
            title={isActive ? 'Ativo' : 'Inativo'}
            disabled={isUpdatingStatus}
          >
            {isActive ? (
              <FaToggleOn className={`text-success text-sm`} />
            ) : (
              <FaToggleOff className={`text-error text-sm`} />
            )}
          </button>
        )}

        {/* Edit button */}
        {canEditForItem && onEdit && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(item);
            }}
            className={`btn btn-xs btn-${primaryColor} min-h-0 h-6 px-2 text-xs`}
            title={editLabel}
          >
            {editLabel}
          </button>
        )}

        {/* Delete button */}
        {canDeleteForItem && onDelete && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(item);
            }}
            className="btn btn-xs btn-error min-h-0 h-6 px-2 text-xs"
            title={deleteLabel}
            disabled={isDeleting}
          >
            {deleteLabel}
          </button>
        )}

        {/* Custom actions */}
        {customActions && typeof customActions === 'function' && customActions(item)}
      </div>
    );
  }, [actions, primaryColor]);

  // Add actions column if actions are provided
  const columnsWithActions = React.useMemo(() => {
    if (actions && (actions.canToggleActive || actions.canEdit || actions.canDelete || actions.customActions)) {
      // Check if actions column already exists
      const hasActionsColumn = columns.some(col => col.header === 'Ações');

      if (!hasActionsColumn) {
        return [
          ...columns,
          {
            header: 'Ações',
            className: 'w-1/6 text-right',
            render: (item) => generateActionButtons(item)
          }
        ];
      }
    }

    return columns;
  }, [columns, actions, generateActionButtons]);

  // Render create button
  const renderCreateButton = () => {
    if (!canCreate || !onCreateClick) return null;

    return (
      <button
        className={`btn btn-xs btn-${primaryColor}`}
        onClick={onCreateClick}
      >
        <FaPlus size={10} className="mr-1" />
        {createButtonLabel}
      </button>
    );
  };

  // Custom search and filters component
  const renderSearchAndFilters = () => {
    if (customSearchAndFilters) {
      return customSearchAndFilters;
    }

    return (
      <div className="flex flex-col md:flex-row gap-2 items-start md:items-center">
        {/* Search input */}
        {onSearch && (
          <div className="relative w-full md:w-auto md:flex-1">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaSearch className="text-gray-400" />
            </div>
            <input
              type="text"
              placeholder={searchPlaceholder}
              className="input input-bordered input-sm w-full pl-10"
              onChange={handleSearchChange}
            />
          </div>
        )}

        <div className="flex flex-wrap gap-2 w-full md:w-auto">
          {/* Loja filter dropdown */}
          {lojaFilterOptions && (
            <div className="w-full md:w-auto">
              <select
                className="select select-bordered select-sm w-full"
                value={lojaFilterValue}
                onChange={(e) => onLojaFilterChange(e.target.value)}
              >
                <option value="">Todas as Lojas</option>
                {lojaFilterOptions.map(loja => (
                  <option key={loja.id} value={loja.id}>
                    {loja.nome}
                  </option>
                ))}
              </select>
            </div>
          )}
          {/* Active filter toggle */}
          {showActiveFilter && onActiveFilterChange && (
            <button
              className={`btn btn-sm ${activeFilterValue ? 'btn-primary' : 'btn-outline'} w-full md:w-auto`}
              onClick={() => onActiveFilterChange(!activeFilterValue)}
            >
              {activeFilterValue ? 'Somente Ativos' : 'Todos'}
            </button>
          )}

          {/* Additional custom filters */}
          {additionalFilters}

          {/* Create button in default position */}
          {createButtonPosition === 'default' && (
            <div className="w-full md:w-auto md:ml-auto">
              {renderCreateButton()}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={`${containerWidth} ${className}`}>
      {/* Header with title and actions */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 gap-2">
        <div>
          {title && (
            <h1 className="text-xl md:text-2xl font-bold mb-1 flex items-center">
              {titleIcon && <span className={`mr-2 text-${primaryColor}`}>{titleIcon}</span>}
              {title}
            </h1>
          )}
          {subtitle && <p className={`text-${secondaryColor}/70 text-sm`}>{subtitle}</p>}
        </div>

        {/* Create button at top position if specified */}
        {createButtonPosition === 'top' && (
          <div className="w-full md:w-auto flex justify-end">
            {renderCreateButton()}
          </div>
        )}
      </div>

      {/* Table content */}
      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <Loading />
        </div>
      ) : (
        <div className={`bg-base-100 rounded-lg shadow-md overflow-hidden border-t-2 border-${secondaryColor}`}>
          {/* Search and filters section */}
          <div className="p-3 border-b border-base-200">
            {renderSearchAndFilters()}
          </div>

          {/* Data table or empty state */}
          {data.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <FaInfoCircle className={`text-${secondaryColor}/50 text-4xl mb-3`} />
              <p className="text-base-content/70">{emptyMessage}</p>
              {createButtonPosition === 'none' && canCreate && onCreateClick && (
                <div className="mt-4">
                  {renderCreateButton()}
                </div>
              )}
            </div>
          ) : (
           <DataTable
              data={onSearch ? data : filteredData()}
              columns={columnsWithActions}
              expandableRowConfig={expandableRowConfig}
              onRowClick={onRowClick || (expandableConfig ? expandableConfig.onRowClick : null)}
              emptyMessage={emptyMessage}
              mobileCardView={true}
              title=""
              subtitle=""
            />
          )}
        </div>
      )}
    </div>
  );
}