import * as XLSX from 'xlsx';

/**
 * Exports data to an Excel file
 * @param {Array} data - Array of objects to export
 * @param {string} filename - Name of the file without extension
 * @param {string} sheetName - Name of the worksheet (optional)
 */
export const exportToExcel = (data, filename, sheetName = 'Sheet1') => {
  try {
    // Create a new workbook
    const workbook = XLSX.utils.book_new();
    
    // Convert data to worksheet
    const worksheet = XLSX.utils.json_to_sheet(data);
    
    // Add the worksheet to the workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    
    // Generate the Excel file and trigger download
    XLSX.writeFile(workbook, `${filename}.xlsx`);
    
    return true;
  } catch (error) {
    console.error('Error exporting to Excel:', error);
    throw error;
  }
};

/**
 * Formats date objects or date strings for Excel export
 * @param {Date|string} date - Date to format
 * @param {string} format - Format string (optional)
 * @returns {string} Formatted date string
 */
export const formatDateForExport = (date, format = 'dd/MM/yyyy') => {
  if (!date) return '';
  
  const d = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(d.getTime())) return '';
  
  const day = d.getDate().toString().padStart(2, '0');
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const year = d.getFullYear();
  
  return format
    .replace('dd', day)
    .replace('MM', month)
    .replace('yyyy', year);
};

/**
 * Formats currency values for Excel export
 * @param {number} value - Value to format
 * @param {string} locale - Locale for formatting (optional)
 * @param {string} currency - Currency code (optional)
 * @returns {string} Formatted currency string
 */
export const formatCurrencyForExport = (value, locale = 'pt-BR', currency = 'BRL') => {
  if (value === null || value === undefined) return '';
  
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
};

export const formatDateForFilename = (date) => {
  if (!date) return '';
  const d = new Date(date);
  return d.toISOString().split('T')[0]; // Returns YYYY-MM-DD
};