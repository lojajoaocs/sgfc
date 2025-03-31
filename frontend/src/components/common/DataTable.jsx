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
  actionsColumnOptions = {}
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

  return (
    <div className="w-full">
      {/* Search and Filter Controls */}
      {(searchable || filterOptions.length > 0) && (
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
        <table className={`table w-full ${className}`}>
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
                <tr
                  key={row.id || rowIndex}
                  className={onRowClick ? 'cursor-pointer hover:bg-base-200' : ''}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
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
