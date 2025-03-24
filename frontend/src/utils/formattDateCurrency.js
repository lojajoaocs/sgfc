// Format date from Date object to display format (dd-MM-yyyy)
export const formatDateForDisplay = (date) => {
    if (!date) return '';
    try {
      if (typeof date === 'string') {
        // If it's already in the right format, return it
        if (/^\d{2}-\d{2}-\d{4}$/.test(date)) {
          return date;
        }
        // Otherwise, parse it as a Date
        date = new Date(date);
      }
      
      // Format as dd-MM-yyyy
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      
      return `${day}-${month}-${year}`;
    } catch (error) {
      console.error('Error formatting date for display:', error);
      return '';
    }
  };
  
  // Format date from display format (dd-MM-yyyy) to backend format (yyyy-MM-dd)
  export const formatDateForBackend = (dateString) => {
    if (!dateString) return null;
    try {
      // If it's already in yyyy-MM-dd format, return it
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        return dateString;
      }
      
      // Parse from dd-MM-yyyy to Date object
      const parts = dateString.split('-');
      if (parts.length === 3) {
        // Convert to yyyy-MM-dd
        return `${parts[2]}-${parts[1]}-${parts[0]}`;
      }
      return dateString;
    } catch (error) {
      console.error('Error formatting date for backend:', error);
      return null;
    }
  };
  
  // Format currency for display (R$ 1.234,56)
  export const formatCurrencyForDisplay = (value) => {
    if (value === null || value === undefined || value === '') return '';
    
    try {
      // Ensure value is a number
      const numValue = typeof value === 'string' ? parseCurrencyForBackend(value) : value;
      
      return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(numValue);
    } catch (error) {
      console.error('Error formatting currency:', error);
      return '';
    }
  };
  
  // Parse currency string to number for backend
  export const parseCurrencyForBackend = (value) => {
    if (!value) return 0;
    
    try {
      // Remove all non-numeric characters except comma and dot
      const numericString = value.toString()
        .replace(/[^\d,.]/g, '')     // Remove all non-numeric characters except comma and dot
        .replace(/\./g, '')          // Remove dots (thousand separators)
        .replace(',', '.');          // Replace comma with dot for decimal
      
      return parseFloat(numericString) || 0;
    } catch (error) {
      console.error('Error parsing currency:', error);
      return 0;
    }
  };
  
  