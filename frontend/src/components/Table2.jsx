import React from 'react'

export const Table2 = React.memo(function Table({ columns, data, className = '', onRowClick }) {    // Ensure we have valid data to display
    if (!columns || !data || columns.length === 0) { 
      return
    }
    const formatCellValue = (value) => {
      // Handle capacidades array
     /*  if (Array.isArray(value) && value.length > 0 && value[0].codigo) {
        return value.map(cap => cap.codigo).join(', ');
      } */
      if (Array.isArray(value)) {
        return value.join(', ');
      }
      // Handle date strings
      if (value && typeof value === 'string' && value.includes('T')) {
        const date = new Date(value);
        if (date.toString() !== 'Invalid Date') {
          return date.toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
          });
        }
      }
  
      // Handle nested objects (like funcao)
      if (value && typeof value === 'object' && value.codigo) {
        return value.codigo;
      }
  
      // Handle other values
      if (value === null || value === undefined) return '—';
      if (typeof value === 'boolean') return value ? 'Sim' : 'Não';
      
      return value;
    };

    const handleRowDoubleClick  = (row) => {
      //if (onRowClick) onRowClick(row);
      console.log('Row clicked:', row);
      onRowClick && onRowClick(row);
    };
  
    return (
      <div className="overflow-x-auto">
         {/* <div className="overflow-hidden"> */}
        <table className={`table table-xs ${className}`}>
          <thead>
            <tr>
              {columns.map((column, index) => (
                <th key={index} className={column.className || ''}>
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, rowIndex) => (
              <tr 
              key={rowIndex} 
              onDoubleClick={() => handleRowDoubleClick(row)}
              className="hover:bg-blue-950 cursor-pointer transition-colors duration-200"
              >
                {columns.map((column, colIndex) => (
                  <td key={colIndex} className={column.cellClassName || ''}>
                    {column.render 
                      ? column.render(row)
                      : formatCellValue(row[column.accessor])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
);

export default Table2;
  