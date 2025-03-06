import React from 'react'

export const Table = React.memo(function Table({ columns, data, className = '', onRowClick }) {    // Ensure we have valid data to display
    if (!columns || !data || columns.length === 0) { 
      return;
    }
    const formatCellValue = (value) => {
      //console.log('TAbel Value:', value);
      // Handle capacidades array
      if (Array.isArray(value)) {
        return value
          .filter(Boolean)
          .map(item => {
            if (typeof item === 'object' && item.codigo) {
              return item.codigo.charAt(0).toUpperCase() + item.codigo.slice(1).toLowerCase();
            }
            if (typeof item === 'string') {
              return item.charAt(0).toUpperCase() + item.slice(1).toLowerCase();
            }
            return item;
          })
          .join(', ');
      }
   
    /*   if (Array.isArray(value)) {
        console.log('Array of capacidades:', value);
        return value
        .filter(Boolean) // Remove any null/undefined values
        .map(str => typeof str === 'string' 
          ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
          : str)
        .join(', ');
      } */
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
        return value.codigo.charAt(0).toUpperCase() + value.codigo.slice(1).toLowerCase();
      }
  
      // Handle other values
      if (value === null || value === undefined) return '—';
      if (typeof value === 'boolean') {
        return (
          <span className={`px-2 py-1 rounded-full text-xs ${value ? 'bg-success/20 text-success' : 'bg-error/20 text-error'}`}>
            {value ? 'Sim' : 'Não'}
          </span>
        );
      }
      
      return value;
    };

    const handleRowDoubleClick  = (row) => {
      //if (onRowClick) onRowClick(row);
      console.log('Row clicked:', row);
      onRowClick && onRowClick(row);
    };
  
    return(
      
    <div className="overflow-hidden">
      {data.length === 0 && (
        <div className="text-center py-8">
          <div className="text-gray-500">Nenhum dado para mostrar</div>
        </div>
      )}
      {data.length > 0 && (

        <table className={`w-full ${className}`}>
          <thead>
            <tr className="border-b h-8">
              {columns.map((column, index) => (
                <th
                  key={index}
                  className={`text-left px-4 py-2 text-xs font-medium text-gray-600 ${column.className || ''}`}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                onDoubleClick={() => onRowClick && onRowClick(row)}
                className="border-b h-8 hover:bg-blue-950 transition-colors duration-200 cursor-pointer"
              >
                {columns.map((column, colIndex) => (
                  <td
                    key={colIndex}
                    className={`px-4 py-2 text-sm ${column.cellClassName || ''}`}
                  >
                    {column.render
                      ? column.render(row)
                      : formatCellValue(row[column.accessor])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      </div>
  )
});

export default Table;
  