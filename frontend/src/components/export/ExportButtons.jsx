import React from 'react';
import { FaFileExcel, FaFilePdf, FaDownload } from 'react-icons/fa';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable'; // Changed import
import { toast } from 'react-toastify';
import { getFormatter } from '../../utils/exportFormatters';

export default function ExportButtons ({ 
  data, 
  fileName = 'export', 
  title = 'Relatório',
  type = 'default', // 'caixa', 'pontoExtra', 'vendaCorporativa', 'despesa'
  disabled = false,
  className = ''
}) {
  // Get the appropriate formatter based on data type
  const formatData = getFormatter(type);

  // Export to Excel
  const handleExportExcel = () => {
    try {
      if (!data || data.length === 0) {
        toast.warning('Não há dados para exportar');
        return;
      }

      const formattedData = formatData(data);
      
      const worksheet = XLSX.utils.json_to_sheet(formattedData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Dados');
      
      // Auto-size columns
      const colWidths = formattedData.reduce((acc, row) => {
        Object.keys(row).forEach(key => {
          const length = (row[key] || '').toString().length;
          acc[key] = Math.max(acc[key] || 0, length, key.length);
        });
        return acc;
      }, {});
      
      worksheet['!cols'] = Object.keys(colWidths).map(key => ({ wch: colWidths[key] + 2 }));
      
      // Generate Excel file
      XLSX.writeFile(workbook, `${fileName}.xlsx`);
      
      toast.success('Arquivo Excel exportado com sucesso!');
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      toast.error('Erro ao exportar para Excel');
    }
  };

  // Export to PDF
  const handleExportPDF = () => {
    try {
      if (!data || data.length === 0) {
        toast.warning('Não há dados para exportar');
        return;
      }

      const formattedData = formatData(data);
      
      const doc = new jsPDF('landscape');
      
      // Add title
      doc.setFontSize(18);
      doc.text(title, 14, 22);
      
      // Add date
      doc.setFontSize(11);
      doc.text(`Exportado em: ${new Date().toLocaleDateString('pt-BR')}`, 14, 30);
      
      // Prepare table data
      const headers = Object.keys(formattedData[0]);
      const rows = formattedData.map(item => Object.values(item));
      
      // Generate table - using autoTable directly instead of doc.autoTable
      autoTable(doc, {
        head: [headers],
        body: rows,
        startY: 35,
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [66, 66, 66] },
        alternateRowStyles: { fillColor: [240, 240, 240] },
        margin: { top: 35 }
      });
      
      // Save PDF
      doc.save(`${fileName}.pdf`);
      
      toast.success('Arquivo PDF exportado com sucesso!');
    } catch (error) {
      console.error('Error exporting to PDF:', error);
      toast.error('Erro ao exportar para PDF');
    }
  };

  // Export dropdown
  return (
    <div className={`dropdown dropdown-end ${className}`}>
      <label 
        tabIndex={0} 
        className={`btn btn-sm ${disabled ? 'btn-disabled' : 'btn-outline'}`}
        disabled={disabled}
      >
        <FaDownload className="mr-1" />
        Exportar
      </label>
      <ul 
        tabIndex={0} 
        className="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-52"
      >
        <li>
          <a onClick={handleExportExcel}>
            <FaFileExcel className="text-success" />
            Excel
          </a>
        </li>
        <li>
          <a onClick={handleExportPDF}>
            <FaFilePdf className="text-error" />
            PDF
          </a>
        </li>
      </ul>
    </div>
  );
};
