import React, { useState, useCallback, useMemo } from 'react';
import { FaSearch, FaPlus, FaToggleOn, FaToggleOff, FaEdit, FaTrash, FaTag, FaInfoCircle } from 'react-icons/fa';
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

  // New props for styling
  titleIcon = null,
  primaryColor = 'primary',
  secondaryColor = 'secondary',

  // New props for custom layout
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
  const expandableRowConfig = expandableConfig ? {
    isRowExpanded: expandableConfig.isRowExpanded,
    onRowClick: expandableConfig.onRowClick || onRowClick,
    expandedContentRender: expandableConfig.renderExpandedContent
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

    const isActive = item[activeField];

    return (
      <div className="flex justify-end gap-2">
        {/* Toggle active status button */}
        {canToggleActive && onToggleActive && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleActive(item);
            }}
            className="btn btn-ghost btn-xs p-0"
            title={isActive ? 'Ativo' : 'Inativo'}
            disabled={isUpdatingStatus}
          >
            {isActive ? (
              <FaToggleOn className={`text-success text-xl`} />
            ) : (
              <FaToggleOff className={`text-error text-xl`} />
            )}
          </button>
        )}

        {/* Edit button */}
        {canEdit && onEdit && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(item);
            }}
            className={`btn btn-xs btn-${primaryColor}`}
            title={editLabel}
          >
            <FaEdit className="mr-1" size={12} />
            {editLabel}
          </button>
        )}

        {/* Delete button */}
        {canDelete && onDelete && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(item);
            }}
            className="btn btn-xs btn-error"
            title={deleteLabel}
            disabled={isDeleting}
          >
            <FaTrash className="mr-1" size={12} />
            {deleteLabel}
          </button>
        )}

        {/* Custom actions */}
        {customActions && customActions(item)}
      </div>
    );
  }, [actions, primaryColor]);

  // Add actions column if actions are provided
  const columnsWithActions = useMemo(() => {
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
        className={`btn btn-sm btn-${primaryColor}`}
        onClick={onCreateClick}
      >
        <FaPlus className="mr-1" />
        {createButtonLabel}
      </button>
    );
  };

  // Render title with icon if provided
  const renderTitle = () => {
    return (
      <h1 className="text-2xl font-bold mb-1 flex items-center">
        {titleIcon && <span className={`mr-2 text-${primaryColor}`}>{titleIcon}</span>}
        {title}
      </h1>
    );
  };

  return (
    <div className={`${containerWidth} ${className}`}>
      {/* Header with title and actions */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          {renderTitle()}
          {subtitle && <p className={`text-${secondaryColor}/70`}>{subtitle}</p>}
        </div>

        {/* Create button at top position if specified */}
        {createButtonPosition === 'top' && (
          <div>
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
          {/* Custom search and filters or default search bar */}
          <div className="p-4 border-b border-base-200">
            {customSearchAndFilters ? (
              // Use the custom search and filters provided by the parent component
              customSearchAndFilters
            ) : (
              // Default search and filters layout - make this responsive
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                {/* Default search bar */}
                <div className="relative flex-grow w-full sm:w-auto">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FaSearch className={`text-${primaryColor}/70`} />
                  </div>
                  <input
                    type="text"
                    placeholder={searchPlaceholder}
                    className={`input input-sm input-bordered w-full pl-10 focus:border-${secondaryColor}`}
                    onChange={handleSearchChange}
                  />
                </div>

                <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                  {/* Loja filter dropdown */}
                  {lojaFilterOptions && (
                    <select
                      className={`select select-sm select-bordered focus:border-${secondaryColor} w-full sm:w-auto`}
                      value={lojaFilterValue}
                      onChange={(e) => onLojaFilterChange(e.target.value)}
                    >
                      <option value="">Todas as Lojas</option>
                      {lojaFilterOptions.map(loja => (
                        <option key={loja.id} value={loja.id}>{loja.nome}</option>
                      ))}
                    </select>
                  )}

                  {/* Active filter toggle */}
                  {showActiveFilter && onActiveFilterChange && (
                    <button
                      className={`btn btn-sm ${activeFilterValue ? `btn-${primaryColor}` : `btn-outline hover:bg-${secondaryColor}/10`} whitespace-nowrap`}
                      onClick={() => onActiveFilterChange(!activeFilterValue)}
                    >
                      {activeFilterValue ? 'Somente Ativos' : 'Todos'}
                    </button>
                  )}

                  {/* Additional custom filters */}
                  {additionalFilters}

                  {/* Create button in default position */}
                  {createButtonPosition === 'default' && renderCreateButton()}
                </div>
              </div>
            )}
          </div>

          {/* Add a responsive wrapper for the DataTable */}
          <div className="overflow-x-auto">
            <DataTable
              data={onSearch ? data : filteredData()}
              columns={columnsWithActions}
              expandableRowConfig={expandableRowConfig}
              emptyMessage={emptyMessage}
              title={title}
              subtitle={subtitle ? subtitle : `Total: ${(onSearch ? data : filteredData()).length} itens`}
              onRowClick={!expandableConfig ? onRowClick : undefined}
            />
          </div>
        </div>
      )}
    </div>
  );
}
