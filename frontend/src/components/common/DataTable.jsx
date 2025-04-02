import React, { useState, useMemo } from 'react';
import { useDebounce } from '../../hooks/useDebounce';
import { buildStatusColumn, buildActionsColumn } from '../../utils/columnBuilder.jsx';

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
  hideFilters = false, // New prop to hide filters
  expandableRowConfig = null, // New prop for expandable row configuration
  compact = false // New prop for compact table style
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchField, setSearchField] = useState(defaultSearchField || (searchFields.length > 0 ? searchFields[0].value : ''));
  const [activeFilter, setActiveFilter] = useState(defaultFilter);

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
   
    return result;
  }, [data, activeFilter, searchQuery, searchField]);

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
  const getRowClassName = (row) => {
    let className = onRowClick || expandableRowConfig ? 'cursor-pointer hover:bg-base-200' : '';
    
    // Add compact class if compact prop is true
    if (compact) {
      className += ' h-8';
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

  return (
    <div className="w-full">
      {/* Search and Filter Controls - Only show if hideFilters is false */}
      {!hideFilters && (searchable || filterOptions.length > 0) && (
        <div className="flex flex-wrap gap-2 mb-4">
          {searchable && (
            <div className="flex flex-1 gap-2">
              <input
                type="text"
                placeholder="Pesquisar..."
                className="input input-bordered w-full max-w-xs"
                onChange={handleSearchChange}
              />
             
              {searchFields.length > 0 && (
                <select
                  className="select select-bordered"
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
            <div className="flex gap-2">
              {filterOptions.map(filter => (
                <button
                  key={filter.id}
                  className={`btn btn-sm ${activeFilter === filter ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => handleFilterChange(filter)}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className={`table w-full ${compact ? 'table-compact' : ''} ${className}`}>
          <thead>
            <tr>
              {allColumns.map((column, index) => (
                <th
                  key={index}
                  className={column.className || ''}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredData.length > 0 ? (
              filteredData.map((row, rowIndex) => (
                <React.Fragment key={row.id || rowIndex}>
                  <tr
                    className={getRowClassName(row)}
                    onClick={() => handleRowClick(row)}
                    {...getRowProps(row)}
                  >
                    {allColumns.map((column, colIndex) => (
                      <td
                        key={colIndex}
                        className={column.cellClassName || ''}
                      >
                        {renderCell(row, column)}
                      </td>
                    ))}
                  </tr>
                  {/* Expandable content row */}
                  {isRowExpanded(row) && expandableRowConfig.expandedContentRender && (
                    <tr className="expanded-content">
                      <td colSpan={allColumns.length} className="p-0 border-t-0">
                        {expandableRowConfig.expandedContentRender(row)}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            ) : (
              <tr>
                <td colSpan={allColumns.length} className="text-center py-4">
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

