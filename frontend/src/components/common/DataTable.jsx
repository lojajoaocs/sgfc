import React, { useState, useMemo } from 'react';
import { useDebounce } from '../../hooks/useDebounce';
import { buildStatusColumn, buildActionsColumn } from '../../utils/columnBuilder.jsx';
import { FaSearch, FaFilter, FaSort, FaSortUp, FaSortDown, FaEye, FaChevronRight, FaChevronDown } from 'react-icons/fa';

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
  subtitle = '',
  mobileCardView = true // New prop to enable mobile card view
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchField, setSearchField] = useState(defaultSearchField || (searchFields.length > 0 ? searchFields[0].value : ''));
  const [activeFilter, setActiveFilter] = useState(defaultFilter);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'none' });
  const [hoveredRow, setHoveredRow] = useState(null);
  const [isMobileView, setIsMobileView] = useState(window.innerWidth < 768);

  // Add state for mobile card expanded rows
  const [expandedCardRows, setExpandedCardRows] = useState({});

  const safeExpandableConfig = expandableRowConfig || {
    isRowExpanded: () => false,
    onRowClick: () => { },
    expandedContentRender: () => null
  };

  // Update mobile view state on window resize
  React.useEffect(() => {
    const handleResize = () => {
      setIsMobileView(window.innerWidth < 768);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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
    // If safeExpandableConfig has onRowClick, call it
    if (safeExpandableConfig.onRowClick) {
      safeExpandableConfig.onRowClick(row);
    }
    // Otherwise, use the default onRowClick if provided
    else if (onRowClick) {
      onRowClick(row);
    }
  
    // For mobile card view, toggle expanded state
    if (isMobileView && mobileCardView) {
      setExpandedCardRows(prev => ({
        ...prev,
        [row.id]: !prev[row.id]
      }));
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
  /* const isRowExpanded = (row) => {
    return expandableRowConfig &&
      expandableRowConfig.isRowExpanded &&
      expandableRowConfig.isRowExpanded(row);
  }; */
  const isRowExpanded = (row) => {
    return safeExpandableConfig.isRowExpanded(row);
  };


  // Get sort icon for column header
  const getSortIcon = (key) => {
    if (sortConfig.key !== key) return <FaSort className="text-gray-300 ml-1" size={12} />;
    if (sortConfig.direction === 'ascending') return <FaSortUp className="text-primary ml-1" size={12} />;
    if (sortConfig.direction === 'descending') return <FaSortDown className="text-primary ml-1" size={12} />;
    return <FaSort className="text-gray-300 ml-1" size={12} />;
  };

  // Mobile card view renderer
  const renderMobileCardView = () => {
    return (
      <div className="grid grid-cols-1 gap-3 p-2">
        {filteredData.length > 0 ? (
          filteredData.map((row, rowIndex) => {
            const isExpanded = expandedCardRows[row.id] || isRowExpanded(row);

            return (
              <div
                key={row.id || rowIndex}
                className={`card bg-base-100 shadow-sm border ${isExpanded ? 'border-primary' : 'border-base-200'}`}
              >
                <div
                  className="card-body p-3 cursor-pointer"
                  onClick={() => handleRowClick(row)}
                >
                  {/* Card header with first column as title */}
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-medium text-primary">
                      {renderCell(row, allColumns[0])}
                    </h3>
                    <div className="flex items-center">
                      {/* If there are actions in the last column, show them */}
                      {allColumns[allColumns.length - 1].header === 'Ações' && (
                        <div onClick={(e) => e.stopPropagation()}>
                          {renderCell(row, allColumns[allColumns.length - 1])}
                        </div>
                      )}
                      {/* Expand/collapse indicator */}
                      {(onRowClick || expandableRowConfig) && (
                        <div className="ml-2">
                          {isExpanded ? <FaChevronDown size={14} /> : <FaChevronRight size={14} />}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card content with other columns */}
                  <div className="grid grid-cols-1 gap-1">
                    {allColumns.slice(1, -1).map((column, colIndex) => (
                      <div key={colIndex} className="flex justify-between items-start text-sm">
                        <span className="text-xs font-medium text-base-content/70">{column.header}:</span>
                        <div className="text-right ml-2">{renderCell(row, column)}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Expandable content */}
                {isExpanded && expandableRowConfig && expandableRowConfig.expandedContentRender && (
                  <div className="px-3 pb-3 border-t border-base-200">
                    {expandableRowConfig.expandedContentRender(row)}
                  </div>
                )}
              </div>
            );
          })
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
    );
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
              <div className="flex flex-1 gap-2 flex-wrap">
                <div className="relative flex-1 min-w-[200px]">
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
                    className="select select-bordered select-sm min-w-[150px]"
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

      {/* Table or Mobile Card View */}
      <div className="overflow-x-auto">
        {filteredData.length > 0 ? (
          isMobileView && mobileCardView ? (
            // Mobile card view
            renderMobileCardView()
          ) : (
            // Desktop table view
            <table className={`table w-full ${compact ? 'table-compact' : ''} ${className}`}>
              <thead>
                <tr>
                  {allColumns.map((column, index) => (
                    <th
                      key={index}
                      className={`${column.className || ''} ${column.sortable ? 'cursor-pointer' : ''}`}
                      onClick={() => column.sortable && requestSort(column.accessor)}
                    >
                      <div className="flex items-center">
                        <span>{column.header}</span>
                        {column.sortable && getSortIcon(column.accessor)}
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
                          className={column.cellClassName || ''}
                        >
                          {renderCell(row, column)}
                        </td>
                      ))}
                    </tr>
                    {isRowExpanded(row) && safeExpandableConfig.expandedContentRender && (
                      <tr className="expanded-row">
                        <td colSpan={allColumns.length} className="p-0 border-t-0">
                          <div className="p-3 bg-base-200/30">
                            {safeExpandableConfig.expandedContentRender(row)}
                          </div>
                        </td>
                      </tr>
                    )}
                    {/* {isRowExpanded(row) && expandableRowConfig && expandableRowConfig.expandedContentRender && (
                      <tr className="expanded-row">
                        <td colSpan={allColumns.length} className="p-0 border-t-0">
                          <div className="p-3 bg-base-200/30">
                            {expandableRowConfig.expandedContentRender(row)}
                          </div>
                        </td>
                      </tr>
                    )} */}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          )
        ) : (
          <div className="flex flex-col items-center justify-center text-center py-12">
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
    </div>
  );
}