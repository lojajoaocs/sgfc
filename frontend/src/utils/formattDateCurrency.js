import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// Currency formatting functions
export const formatCurrency = (value) => {
  // Handle null, undefined, NaN, and non-numeric strings
  if (value === null || value === undefined) return 'R$ 0,00';

  // If it's a string, try to parse it
  if (typeof value === 'string') {
    // Remove currency symbols and non-numeric characters except for comma and dot
    const cleanValue = value.replace(/[^\d,.]/g, '')
      .replace(/\./g, '')  // Remove dots (thousand separators)
      .replace(',', '.');  // Replace comma with dot for decimal

    // Parse the cleaned string
    value = parseFloat(cleanValue);
  }

  // If parsing failed or value is not a number, return zero
  if (isNaN(value)) return 'R$ 0,00';

  // Format the valid number
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
};

export const parseCurrencyForBackend = (currencyString) => {
  if (!currencyString) return 0;

  try {
    // If it's already a number, return it
    if (typeof currencyString === 'number') return currencyString;

    // Remove currency symbol, thousands separators, and convert decimal comma to dot
    const numericString = currencyString
      .replace(/[^\d,.-]/g, '') // Remove all non-numeric characters except comma, dot, and minus
      .replace(/\./g, '')       // Remove thousands separators (dots)
      .replace(',', '.');       // Convert decimal comma to dot

    // Parse as float
    const value = parseFloat(numericString);

    // Return 0 if parsing failed
    return isNaN(value) ? 0 : value;
  } catch (e) {
    console.error("Error parsing currency for backend:", e, currencyString);
    return 0;
  }
};
export const formatCurrencyForDisplay = (value) => {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};

export const formatCurrencyInput = (value) => {
  if (!value) return '';

  // Convert to string if it's a number
  const stringValue = typeof value === 'number' ? value.toString() : value;

  // Remove non-numeric characters
  const numericValue = stringValue.replace(/\D/g, '');

  // Convert to cents (divide by 100)
  const cents = parseInt(numericValue, 10) / 100;

  // Format with thousands separators and decimal comma
  return cents.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};

// Original date formatting functions - KEEPING FOR BACKWARD COMPATIBILITY
export const formatDate = (dateString) => {
  if (!dateString) return '';

  try {
    const date = new Date(dateString);
    return format(date, 'dd/MM/yyyy', { locale: ptBR });
  } catch (error) {
    console.error('Error formatting date:', error);
    return '';
  }
};

// ENHANCED DATE FORMATTING FUNCTIONS

/**
 * Safely formats a date value to display format (DD-MM-YYYY)
 * Handles various input formats including ISO strings, Date objects, and existing formatted strings
 * Enhanced version with better error handling and timezone management
 */
export const formatDateForDisplay = (dateValue) => {
  if (!dateValue) return '';

  try {
    // If it's already in DD-MM-YYYY format
    if (typeof dateValue === 'string' && /^\d{2}-\d{2}-\d{4}$/.test(dateValue)) {
      return dateValue;
    }

    // Handle ISO string or date object
    let date;
    if (dateValue instanceof Date) {
      date = dateValue;
    } else if (typeof dateValue === 'string') {
      // For ISO strings, create a new date with fixed time to avoid timezone issues
      date = new Date(dateValue.split('T')[0] + 'T12:00:00');
    } else {
      return '';
    }

    // Format as DD-MM-YYYY
    if (!isNaN(date.getTime())) {
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      return `${day}-${month}-${year}`;
    }

    return '';
  } catch (e) {
    console.error("Error formatting date for display:", e, dateValue);
    return '';
  }
};

/**
 * Safely formats a date value to HTML input format (YYYY-MM-DD)
 * Handles various input formats including display format, ISO strings, and Date objects
 * Enhanced version with better error handling and timezone management
 */
export const formatDateForDateInput = (dateValue) => {
  if (!dateValue) return '';

  try {
    // If it's already in YYYY-MM-DD format
    if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
      return dateValue;
    }

    // If it's in DD-MM-YYYY format
    if (typeof dateValue === 'string' && /^\d{2}-\d{2}-\d{4}$/.test(dateValue)) {
      const [day, month, year] = dateValue.split('-');
      return `${year}-${month}-${day}`;
    }

    // Handle ISO string or date object
    let date;
    if (dateValue instanceof Date) {
      date = dateValue;
    } else if (typeof dateValue === 'string') {
      // For ISO strings, create a new date with fixed time
      date = new Date(dateValue.split('T')[0] + 'T12:00:00');
    } else {
      return '';
    }

    // Format as YYYY-MM-DD for input
    if (!isNaN(date.getTime())) {
      return date.toISOString().split('T')[0];
    }

    return '';
  } catch (e) {
    console.error("Error formatting date for input:", e, dateValue);
    return '';
  }
};

/**
 * Safely formats a date value to backend format (YYYY-MM-DD)
 * Handles various input formats and ensures consistent output
 * Enhanced version with better error handling and timezone management
 */
export const formatDateForBackend = (dateValue) => {
  if (!dateValue) return null;

  try {
    // If it's already in YYYY-MM-DD format
    if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
      return dateValue;
    }

    // If it's in DD-MM-YYYY format
    if (typeof dateValue === 'string' && /^\d{2}-\d{2}-\d{4}$/.test(dateValue)) {
      const [day, month, year] = dateValue.split('-');
      return `${year}-${month}-${day}`;
    }

    // Handle ISO string or date object
    let date;
    if (dateValue instanceof Date) {
      date = dateValue;
    } else if (typeof dateValue === 'string') {
      // For ISO strings, create a new date with fixed time
      date = new Date(dateValue.split('T')[0] + 'T12:00:00');
    } else {
      return null;
    }

    // Format as YYYY-MM-DD for backend
    if (!isNaN(date.getTime())) {
      return date.toISOString().split('T')[0];
    }

    return null;
  } catch (e) {
    console.error("Error formatting date for backend:", e, dateValue);
    return null;
  }
};

// Additional safe date functions that can be used for specific cases

/**
 * Safely formats a date value to display format with slashes (DD/MM/YYYY)
 * Useful for display in tables and reports
 */
export const formatDateWithSlashes = (dateValue) => {
  if (!dateValue) return '';

  try {
    // First get the standard format
    const formattedDate = formatDateForDisplay(dateValue);
    if (!formattedDate) return '';

    // Replace hyphens with slashes
    return formattedDate.replace(/-/g, '/');
  } catch (e) {
    console.error("Error formatting date with slashes:", e, dateValue);
    return '';
  }
};

/**
 * Parses a date string in any common format and returns a Date object
 * Useful for date calculations and comparisons
 */
export const parseDateSafely = (dateValue) => {
  if (!dateValue) return null;

  try {
    // If it's already a Date object
    if (dateValue instanceof Date) {
      return !isNaN(dateValue.getTime()) ? dateValue : null;
    }

    // If it's in DD-MM-YYYY format
    if (typeof dateValue === 'string' && /^\d{2}-\d{2}-\d{4}$/.test(dateValue)) {
      const [day, month, year] = dateValue.split('-');
      const date = new Date(`${year}-${month}-${day}T12:00:00`);
      return !isNaN(date.getTime()) ? date : null;
    }

    // If it's in YYYY-MM-DD format
    if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
      const date = new Date(`${dateValue}T12:00:00`);
      return !isNaN(date.getTime()) ? date : null;
    }

    // If it's an ISO string or other format
    const date = new Date(dateValue);
    return !isNaN(date.getTime()) ? date : null;
  } catch (e) {
    console.error("Error parsing date:", e, dateValue);
    return null;
  }
};

/**
 * Checks if a date is valid in any common format
 * Useful for validation
 */
export const isValidDate = (dateValue) => {
  return parseDateSafely(dateValue) !== null;
};

// Add these robust date handling functions to formattDateCurrency.js

/**
 * Safely formats a date value to display format (DD-MM-YYYY)
 * Handles various input formats including ISO strings, Date objects, and existing formatted strings
 */
export const safeFormatDateForDisplay = (dateValue) => {
  if (!dateValue) return '';

  try {
    // If it's already in DD-MM-YYYY format
    if (typeof dateValue === 'string' && /^\d{2}-\d{2}-\d{4}$/.test(dateValue)) {
      return dateValue;
    }

    // Handle ISO string or date object
    let date;
    if (dateValue instanceof Date) {
      date = dateValue;
    } else if (typeof dateValue === 'string') {
      // For ISO strings, create a new date with fixed time to avoid timezone issues
      date = new Date(dateValue.split('T')[0] + 'T12:00:00');
    } else {
      return '';
    }

    // Format as DD-MM-YYYY
    if (!isNaN(date.getTime())) {
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      return `${day}-${month}-${year}`;
    }

    return '';
  } catch (e) {
    console.error("Error formatting date for display:", e, dateValue);
    return '';
  }
};

/**
 * Safely formats a date value to HTML input format (YYYY-MM-DD)
 * Handles various input formats including display format, ISO strings, and Date objects
 */
export const safeFormatDateForInput = (dateValue) => {
  if (!dateValue) return '';

  try {
    // If it's already in YYYY-MM-DD format
    if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
      return dateValue;
    }

    // If it's in DD-MM-YYYY format
    if (typeof dateValue === 'string' && /^\d{2}-\d{2}-\d{4}$/.test(dateValue)) {
      const [day, month, year] = dateValue.split('-');
      return `${year}-${month}-${day}`;
    }

    // Handle ISO string or date object
    let date;
    if (dateValue instanceof Date) {
      date = dateValue;
    } else if (typeof dateValue === 'string') {
      // For ISO strings, create a new date with fixed time
      date = new Date(dateValue.split('T')[0] + 'T12:00:00');
    } else {
      return '';
    }

    // Format as YYYY-MM-DD for input
    if (!isNaN(date.getTime())) {
      return date.toISOString().split('T')[0];
    }

    return '';
  } catch (e) {
    console.error("Error formatting date for input:", e, dateValue);
    return '';
  }
};

/**
 * Safely formats a date value to backend format (YYYY-MM-DD)
 * Handles various input formats and ensures consistent output
 */
export const safeFormatDateForBackend = (dateValue) => {
  if (!dateValue) return null;

  try {
    // If it's already in YYYY-MM-DD format
    if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
      return dateValue;
    }

    // If it's in DD-MM-YYYY format
    if (typeof dateValue === 'string' && /^\d{2}-\d{2}-\d{4}$/.test(dateValue)) {
      const [day, month, year] = dateValue.split('-');
      return `${year}-${month}-${day}`;
    }

    // Handle ISO string or date object
    let date;
    if (dateValue instanceof Date) {
      date = dateValue;
    } else if (typeof dateValue === 'string') {
      // For ISO strings, create a new date with fixed time
      date = new Date(dateValue.split('T')[0] + 'T12:00:00');
    } else {
      return null;
    }

    // Format as YYYY-MM-DD for backend
    if (!isNaN(date.getTime())) {
      return date.toISOString().split('T')[0];
    }

    return null;
  } catch (e) {
    console.error("Error formatting date for backend:", e, dateValue);
    return null;
  }
};

/**
 * Get today's date in YYYY-MM-DD format
 * @returns {string} Today's date in YYYY-MM-DD format
 */
export const getTodayFormatted = () => {
  return new Date().toISOString().split('T')[0];
};

/**
* Normalize date to local timezone without time component
* @param {string|Date} dateString Date to normalize
* @returns {Date} Normalized date
*/
export const normalizeDate = (dateString) => {
  if (!dateString) return null;

  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return null;
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  } catch (e) {
    console.error("Error normalizing date:", e, dateString);
    return null;
  }
};

/**
 * Get date range for a specific filter
 * @param {string} filter Filter type ('today', 'yesterday', 'thisWeek', 'thisMonth', 'all')
 * @returns {Object} Object with startDate and endDate properties
 */
export const getDateRangeForFilter = (filter) => {
  // Get current date in local timezone
  const now = new Date();

  // Format a date as YYYY-MM-DD, ensuring we use local timezone
  const formatDateYMD = (date) => {
    // Get year, month, day in local timezone
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const today = formatDateYMD(now);

  switch (filter) {
    case 'all':
      return { startDate: '', endDate: '' };

    case 'today':
      return { startDate: today, endDate: today };

    case 'yesterday': {
      // Create a new date object for yesterday (current date - 1 day)
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      const formattedYesterday = formatDateYMD(yesterday);

      console.log(`Yesterday date: ${formattedYesterday}`);

      return {
        startDate: formattedYesterday,
        endDate: formattedYesterday
      };
    }

    case 'thisWeek': {
      // Get the first day of the current week (Sunday)
      const firstDayOfWeek = new Date(now);
      const dayOfWeek = now.getDay(); // 0 for Sunday, 1 for Monday, etc.

      // If today is Sunday (0), we don't need to go back
      // Otherwise, go back to the previous Sunday
      if (dayOfWeek > 0) {
        firstDayOfWeek.setDate(now.getDate() - dayOfWeek);
      }

      const formattedFirstDay = formatDateYMD(firstDayOfWeek);
      console.log(`Week start: ${formattedFirstDay}, Week end: ${today}`);

      return {
        startDate: formattedFirstDay,
        endDate: today
      };
    }

    case 'lastWeek': {
      // Get the last day of the previous week (Saturday)
      const lastDayOfLastWeek = new Date(now);
      const dayOfWeek = now.getDay(); // 0 for Sunday, 1 for Monday, etc.
      
      // Go back to last Saturday (last day of previous week)
      lastDayOfLastWeek.setDate(now.getDate() - dayOfWeek - 1);
      
      // Get the first day of the previous week (Sunday)
      const firstDayOfLastWeek = new Date(lastDayOfLastWeek);
      firstDayOfLastWeek.setDate(lastDayOfLastWeek.getDate() - 6);

      const formattedFirstDay = formatDateYMD(firstDayOfLastWeek);
      const formattedLastDay = formatDateYMD(lastDayOfLastWeek);
      
      console.log(`Last week start: ${formattedFirstDay}, Last week end: ${formattedLastDay}`);

      return {
        startDate: formattedFirstDay,
        endDate: formattedLastDay
      };
    }

    case 'thisMonth': {
      // Get the first day of the current month
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const formattedFirstDay = formatDateYMD(firstDayOfMonth);

      console.log(`Month start: ${formattedFirstDay}, Month end: ${today}`);

      return {
        startDate: formattedFirstDay,
        endDate: today
      };
    }

    case 'lastMonth': {
      // Get the first day of the previous month
      const firstDayOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      
      // Get the last day of the previous month
      const lastDayOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

      const formattedFirstDay = formatDateYMD(firstDayOfLastMonth);
      const formattedLastDay = formatDateYMD(lastDayOfLastMonth);
      
      console.log(`Last month start: ${formattedFirstDay}, Last month end: ${formattedLastDay}`);

      return {
        startDate: formattedFirstDay,
        endDate: formattedLastDay
      };
    }

    case 'last10': {
      // Create a new date object for 10 days ago
      const tenDaysAgo = new Date(now);
      tenDaysAgo.setDate(now.getDate() - 10);
      const formattedTenDaysAgo = formatDateYMD(tenDaysAgo);

      console.log(`Ten days ago: ${formattedTenDaysAgo}, Today: ${today}`);

      return {
        startDate: formattedTenDaysAgo,
        endDate: today
      };
    }
    
    // Support for last30 option (used in other parts of the code)
    case 'last30': {
      // Create a new date object for 30 days ago
      const thirtyDaysAgo = new Date(now);
      thirtyDaysAgo.setDate(now.getDate() - 30);
      const formattedThirtyDaysAgo = formatDateYMD(thirtyDaysAgo);

      console.log(`Thirty days ago: ${formattedThirtyDaysAgo}, Today: ${today}`);

      return {
        startDate: formattedThirtyDaysAgo,
        endDate: today
      };
    }
    

    case 'custom':
      // For custom date range, return the current values
      return { startDate: '', endDate: '' };

    default:
      return { startDate: '', endDate: '' };
  }
};

/**
* Calculate date-based summaries from a list of records
* @param {Array} records Array of records with date and valor properties
* @returns {Object} Object with today, week, and month totals
*/
export const calculateDateSummaries = (records) => {
  if (!records || !Array.isArray(records) || records.length === 0) {
      return { today: 0, week: 0, month: 0 };
  }

  // Get current date in local timezone, without time component
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  // Helper function to calculate total from records
  const calculateTotal = (filteredRecords) => {
      return filteredRecords.reduce((total, record) => {
          // Use the existing parseCurrencyForBackend function for consistency
          let valorNumerico = 0;
          if (typeof record.valor === 'string') {
              valorNumerico = parseFloat(record.valor.replace(/\./g, '').replace(',', '.')) || 0;
          } else {
              valorNumerico = record.valor || 0;
          }
          return total + valorNumerico;
      }, 0);
  };

  // Helper function to normalize date for comparison
  const normalizeDate = (dateString) => {
      if (!dateString) return null;
      
      // Extract just the date part from the ISO string
      const datePart = dateString.split('T')[0];
      
      // Create a date object with noon time to avoid timezone issues
      const date = new Date(`${datePart}T12:00:00`);
      
      // Return a new date with just the year, month, and day components
      return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  };

  // Today's records - using normalized dates for comparison
  const todayRecords = records.filter(record => {
      const recordDate = normalizeDate(record.data);
      return recordDate && recordDate.getTime() === today.getTime();
  });

  // This week's records
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - today.getDay()); // Start of week (Sunday)
  
  const weekRecords = records.filter(record => {
      const recordDate = normalizeDate(record.data);
      return recordDate && recordDate >= weekStart && recordDate <= today;
  });

  // This month's records
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  
  const monthRecords = records.filter(record => {
      const recordDate = normalizeDate(record.data);
      return recordDate && recordDate >= monthStart && recordDate <= today;
  });

  return {
      today: calculateTotal(todayRecords),
      week: calculateTotal(weekRecords),
      month: calculateTotal(monthRecords)
  };
};


/**
 * Safely parses a currency value from various formats
 * @param {string|number} value - The value to parse
 * @returns {number} The parsed numeric value
 */
export const parseCurrencyValue = (value) => {
  if (typeof value === 'number') return value;
  if (!value) return 0;
  
  try {
    // Remove thousand separators and replace comma with dot
    return parseFloat(value.toString().replace(/\./g, '').replace(',', '.')) || 0;
  } catch (e) {
    console.error("Error parsing currency value:", e, value);
    return 0;
  }
};

/*
export const safeFormatDateForDisplay = (dateString) => {
  if (!dateString) return formatDateForDisplay(new Date());
  
  try {
    // Handle different date formats
    let date;
    if (typeof dateString === 'string') {
      // Check if it's in DD-MM-YYYY format
      if (/^\d{2}-\d{2}-\d{4}/.test(dateString)) {
        const [day, month, year] = dateString.split('-');
        date = new Date(`${year}-${month}-${day}T12:00:00`);
      } else {
        // Assume it's in a format Date can parse
        date = new Date(dateString);
      }
    } else {
      date = new Date(dateString);
    }
    
    // Check if date is valid
    if (isNaN(date.getTime())) {
      console.warn("Invalid date:", dateString);
      return formatDateForDisplay(new Date());
    }
    
    return formatDateForDisplay(date);
  } catch (e) {
    console.error("Error formatting date:", e, dateString);
    return formatDateForDisplay(new Date());
  }
}; */