import React, { memo } from 'react';

const formatCellValue = (value) => {
  if (value === null || value === undefined) return '—';

  if (Array.isArray(value)) {
    return value
      .filter(Boolean)
      .map(item => {
        if (typeof item === 'object' && item.codigo) {
          return item.codigo.charAt(0).toUpperCase() + item.codigo.slice(1).toLowerCase();
        }
        return typeof item === 'string'
          ? item.charAt(0).toUpperCase() + item.slice(1).toLowerCase()
          : item;
      })
      .join(', ');
  }

  if (typeof value === 'boolean') {
    return (
      <span className={`px-2 py-1 rounded-full text-xs ${value ? 'bg-success/20 text-success' : 'bg-error/20 text-error'}`}>
        {value ? 'Sim' : 'Não'}
      </span>
    );
  }

  if (typeof value === 'object' && value !== null) {
    return value.name || value.codigo || value.id || JSON.stringify(value);
  }

  return value;
};

const MemoizedTableRow = memo(({ row, columns, onRowClick, rowId }) => (
  <tr
    onDoubleClick={() => onRowClick?.(row)}
    className="border-b h-8 hover:bg-blue-950 transition-colors duration-200 cursor-pointer"
  >
    {columns.map((column, colIndex) => (
      <td
        key={`cell-${rowId}-${column.accessor || colIndex}`}
        className={`px-4 py-2 text-sm ${column.cellClassName || ''}`}
      >
        {column.render ? column.render(row) : formatCellValue(row[column.accessor])}
      </td>
    ))}
  </tr>
));

// Add displayName for better debugging
MemoizedTableRow.displayName = 'MemoizedTableRow';

export const Table = memo(function Table({ 
  columns = [], 
  data = [], 
  className = '', 
  onRowClick,
  emptyMessage = "No data to display" 
}) {
  // Check if we have data to display
  if (!data || data.length === 0) {
    return (
      <div className="text-center py-8 bg-base-200 rounded-lg w-full">
        <div className="text-gray-500">{emptyMessage}</div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden">
      <table className={`w-full ${className}`}>
        <thead>
          <tr className="border-b h-8">
            {columns.map((column, index) => (
              <th
                key={`header-${column.accessor || index}`}
                className={`text-left px-4 py-2 text-xs font-medium text-gray-600 ${column.className || ''}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, rowIndex) => {
            // Create a stable, unique ID for each row
            const rowId = row.id !== undefined ? row.id : `row-${rowIndex}`;
            
            return (
              <MemoizedTableRow
                key={rowId}
                rowId={rowId}
                row={row}
                columns={columns}
                onRowClick={onRowClick}
              />
            );
          })}
        </tbody>
      </table>
    </div>
  );
});

// Add displayName for better debugging
Table.displayName = 'Table';

export default Table;

