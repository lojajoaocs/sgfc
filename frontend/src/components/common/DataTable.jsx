import React, { useState, useMemo } from 'react';
import { useDebounce } from '../../hooks/useDebounce';
import { buildStatusColumn, buildActionsColumn } from '../../utils/columnBuilder.jsx';
import { FaSearch, FaFilter, FaSort, FaSortUp, FaSortDown, FaEye } from 'react-icons/fa';

export default function DataTable({
  data = [],
  columns = [],
  searchable = false,
  searchFields = [],
  defaultSearchField = '',
  filterOptions = [],
  defaultFilter = null,
  onRowClick = null,
  emptyMessage = 'No data available',
  className = '',
  includeStatusColumn = false,
  statusColumnOptions = {},
  includeActionsColumn = false,
  actionsColumnOptions = {},
  hideFilters = false,
  expandableRowConfig = null,
  compact = false,
  title = '',
  subtitle = ''
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchField, setSearchField] = useState(defaultSearchField || (searchFields.length > 0 ? searchFields[0].value : ''));
  const [activeFilter, setActiveFilter] = useState(defaultFilter);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'none' });
  const [hoveredRow, setHoveredRow] = useState(null);

  // Combine provided columns with optional common columns
  const allColumns = useMemo(() => {
    // Move safety check inside useMemo
    const safeColumns = Array.isArray(columns) ? columns : [];

    let result = [...safeColumns];

    if (includeStatusColumn && statusColumnOptions.handleActiveChange) {
      result.push(buildStatusColumn(
        statusColumnOptions.handleActiveChange,
        statusColumnOptions.permissionOptions || {}
      ));
    }

    if (includeActionsColumn && actionsColumnOptions.handlers) {
      result.push(buildActionsColumn(
        actionsColumnOptions.handlers,
        actionsColumnOptions.permissionOptions || {},
        actionsColumnOptions.options || {}
      ));
    }

    return result;
  }, [columns, includeStatusColumn, statusColumnOptions, includeActionsColumn, actionsColumnOptions]);

  // Calculate filtered data directly in render phase with useMemo
  const filteredData = useMemo(() => {
    // Move safety check inside useMemo
    const safeData = Array.isArray(data) ? data : [];

    if (safeData.length === 0) return [];

    let result = [...safeData];

    // Apply active filter if any
    if (activeFilter && activeFilter.filterFn) {
      result = result.filter(activeFilter.filterFn);
    }

    // Apply search if query exists
    if (searchQuery && searchField) {
      result = result.filter(item =>
        String(item[searchField] || '').toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply sorting if configured
    if (sortConfig.key && sortConfig.direction !== 'none') {
      result.sort((a, b) => {
        // Get values to compare
        const aValue = a[sortConfig.key];
        const bValue = b[sortConfig.key];

        // Handle null or undefined values
        if (aValue == null) return sortConfig.direction === 'ascending' ? -1 : 1;
        if (bValue == null) return sortConfig.direction === 'ascending' ? 1 : -1;

        // Compare based on type
        if (typeof aValue === 'string') {
          return sortConfig.direction === 'ascending'
            ? aValue.localeCompare(bValue)
            : bValue.localeCompare(aValue);
        } else {
          return sortConfig.direction === 'ascending'
            ? aValue - bValue
            : bValue - aValue;
        }
      });
    }

    return result;
  }, [data, activeFilter, searchQuery, searchField, sortConfig]);

  // Debounced search handler
  const debouncedSearch = useDebounce((query) => {
    setSearchQuery(query);
  }, 300);

  const handleSearchChange = (e) => {
    const query = e.target.value;
    debouncedSearch(query);
  };

  const handleSearchFieldChange = (e) => {
    setSearchField(e.target.value);
  };

  const handleFilterChange = (filter) => {
    setActiveFilter(filter === activeFilter ? null : filter);
  };

  // Handle sorting
  const requestSort = (key) => {
    let direction = 'ascending';
    if (sortConfig.key === key) {
      if (sortConfig.direction === 'ascending') {
        direction = 'descending';
      } else if (sortConfig.direction === 'descending') {
        direction = 'none';
      }
    }
    setSortConfig({ key, direction });
  };

  // Render cell content based on column configuration
  const renderCell = (row, column) => {
    if (column.render) {
      return column.render(row);
    }
    return row[column.accessor] || '';
  };

  // Handle row click with expandable row support
  const handleRowClick = (row) => {
    // If expandableRowConfig is provided and has onRowClick, call it
    if (expandableRowConfig && expandableRowConfig.onRowClick) {
      expandableRowConfig.onRowClick(row);
    }
    // Otherwise, use the default onRowClick if provided
    else if (onRowClick) {
      onRowClick(row);
    }
  };

  // Get row class name with expandable row support
  const getRowClassName = (row, index) => {
    let className = onRowClick || expandableRowConfig ? 'cursor-pointer hover:bg-base-200' : '';

    // Add compact class if compact prop is true
    if (compact) {
      className += ' h-8';
    }

    // Add zebra striping
    className += index % 2 === 0 ? ' bg-base-100' : ' bg-base-200/30';

    // Add hover effect
    if (hoveredRow === index) {
      className += ' bg-primary/10 shadow-sm';
    }

    // If expandableRowConfig is provided and has rowClassName, call it
    if (expandableRowConfig && expandableRowConfig.rowClassName) {
      const customClassName = expandableRowConfig.rowClassName(row);
      className = `${className} ${customClassName}`;
    }

    return className;
  };

  // Get row props with expandable row support
  const getRowProps = (row) => {
    const props = {};

    // If expandableRowConfig is provided and has rowProps, call it
    if (expandableRowConfig && expandableRowConfig.rowProps) {
      Object.assign(props, expandableRowConfig.rowProps(row));
    }

    return props;
  };

  // Check if a row is expanded
  const isRowExpanded = (row) => {
    return expandableRowConfig &&
      expandableRowConfig.isRowExpanded &&
      expandableRowConfig.isRowExpanded(row);
  };

  // Get sort icon for column header
  const getSortIcon = (key) => {
    if (sortConfig.key !== key) return <FaSort className="text-gray-300 ml-1" size={12} />;
    if (sortConfig.direction === 'ascending') return <FaSortUp className="text-primary ml-1" size={12} />;
    if (sortConfig.direction === 'descending') return <FaSortDown className="text-primary ml-1" size={12} />;
    return <FaSort className="text-gray-300 ml-1" size={12} />;
  };

  return (
    <div className="w-full bg-base-100 rounded-lg shadow-md overflow-hidden">
      {/* Optional Title Section */}
      {(title || subtitle) && (
        <div className="px-4 py-3 bg-base-200/50 border-b border-base-300">
          {title && <h3 className="text-lg font-semibold text-base-content">{title}</h3>}
          {subtitle && <p className="text-sm text-base-content/70">{subtitle}</p>}
        </div>
      )}

      {/* Search and Filter Controls - Only show if hideFilters is false */}
      {!hideFilters && (searchable || filterOptions.length > 0) && (
        <div className="bg-base-100 p-3 border-b border-base-200">
          <div className="flex flex-wrap gap-2 items-center">
            {searchable && (
              <div className="flex flex-1 gap-2">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FaSearch className="text-gray-400" size={14} />
                  </div>
                  <input
                    type="text"
                    placeholder="Pesquisar..."
                    className="input input-bordered input-sm w-full pl-10 pr-4 focus:outline-primary"
                    onChange={handleSearchChange}
                  />
                </div>

                {searchFields.length > 0 && (
                  <select
                    className="select select-bordered select-sm"
                    value={searchField}
                    onChange={handleSearchFieldChange}
                  >
                    {searchFields.map(field => (
                      <option key={field.value} value={field.value}>
                        {field.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {filterOptions.length > 0 && (
              <div className="flex gap-1 flex-wrap">
                <span className="flex items-center text-xs font-medium text-base-content/70 mr-1">
                  <FaFilter className="mr-1" size={10} /> Filtros:
                </span>
                {filterOptions.map(filter => (
                  <button
                    key={filter.id}
                    className={`btn btn-xs ${activeFilter === filter ? 'btn-primary' : 'btn-outline'} rounded-full`}
                    onClick={() => handleFilterChange(filter)}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        {filteredData.length > 0 ? (
          <table className={`table w-full ${compact ? 'table-compact' : ''} ${className}`}>
            <thead>
              <tr className="bg-base-200/70 border-b border-base-300">
                {allColumns.map((column, index) => (
                  <th
                    key={index}
                    className={`${column.className || ''} text-base-content/80 font-semibold text-sm`}
                    onClick={() => column.accessor ? requestSort(column.accessor) : null}
                    style={{ cursor: column.accessor ? 'pointer' : 'default' }}
                  >
                    <div className="flex items-center">
                      {column.header}
                      {column.accessor && getSortIcon(column.accessor)}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredData.map((row, rowIndex) => (
                <React.Fragment key={row.id || rowIndex}>
                  <tr
                    className={getRowClassName(row, rowIndex)}
                    onClick={() => handleRowClick(row)}
                    onMouseEnter={() => setHoveredRow(rowIndex)}
                    onMouseLeave={() => setHoveredRow(null)}
                    {...getRowProps(row)}
                  >
                    {allColumns.map((column, colIndex) => (
                      <td
                        key={colIndex}
                        className={`${column.cellClassName || ''} border-b border-base-200 py-3`}
                      >
                        {renderCell(row, column)}
                      </td>
                    ))}
                  </tr>
                  {/* Expandable content row */}
                  {isRowExpanded(row) && expandableRowConfig.expandedContentRender && (
                    <tr className="expanded-content">
                      <td colSpan={allColumns.length} className="p-0 border-t-0 bg-base-100/50">
                        <div className="p-3 border-l-4 border-primary/50 ml-4">
                          {expandableRowConfig.expandedContentRender(row)}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="flex flex-col items-center justify-center text-center py-8">
            <div className="mb-4">
              <FaEye size={32} className="text-base-content/30" />
            </div>
            <h3 className="font-semibold text-lg text-base-content mb-2">
              Nenhum dado encontrado
            </h3>
            <p className="text-base-content/70 text-sm max-w-md">
              {emptyMessage}
            </p>
          </div>
        )}
      </div>

      {/* Footer with pagination or summary */}
      {filteredData.length > 0 && (
        <div className="px-4 py-2 bg-base-200/30 border-t border-base-200 text-xs text-base-content/70">
          Exibindo {filteredData.length} de {data.length} registros
        </div>
      )}
    </div>
  );
}
