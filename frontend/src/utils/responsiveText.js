// Utility function to get responsive text size classes based on text length
export const getResponsiveTextSize = (value, baseSize = 'text-2xl') => {
  // Convert value to string to count characters
  const text = String(value || '');
  const length = text.length;
  
  // Define size mappings based on character count
  const sizeMappings = {
    'text-4xl': {
      small: 'text-2xl',
      medium: 'text-xl', 
      large: 'text-lg',
      xlarge: 'text-base'
    },
    'text-3xl': {
      small: 'text-xl',
      medium: 'text-lg',
      large: 'text-base',
      xlarge: 'text-sm'
    },
    'text-2xl': {
      small: 'text-lg',
      medium: 'text-base',
      large: 'text-sm', 
      xlarge: 'text-xs'
    },
    'text-xl': {
      small: 'text-base',
      medium: 'text-sm',
      large: 'text-xs',
      xlarge: 'text-xs'
    }
  };
  
  // Get the mapping for the base size
  const mapping = sizeMappings[baseSize] || sizeMappings['text-2xl'];
  
  // Return appropriate size based on character count
  if (length <= 8) return baseSize;        // Short numbers (up to 99,999.99)
  if (length <= 12) return mapping.small;  // Medium numbers (up to 999,999,999.99) 
  if (length <= 16) return mapping.medium; // Large numbers (up to 9,999,999,999,999.99)
  if (length <= 20) return mapping.large;  // Very large numbers
  return mapping.xlarge;                   // Extremely large numbers
};

// Utility function to get responsive text for currency values
export const getResponsiveCurrencySize = (value, baseSize = 'text-2xl') => {
  // For currency, we need to consider R$ prefix and formatting
  const numericValue = typeof value === 'string' ? 
    parseFloat(value.replace(/[^\d,-]/g, '').replace(',', '.')) || 0 : 
    (value || 0);
    
  // Use the actual formatted display length
  const formattedText = Math.abs(numericValue).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
  
  return getResponsiveTextSize(formattedText, baseSize);
};

// Component for responsive currency display
export const ResponsiveCurrencyText = ({ 
  value, 
  baseSize = 'text-2xl', 
  className = '', 
  formatCurrency = null,
  ...props 
}) => {
  const responsiveSize = getResponsiveCurrencySize(value, baseSize);
  const combinedClassName = `${responsiveSize} ${className}`.trim();
  
  let displayValue;
  if (formatCurrency && typeof value === 'number') {
    displayValue = `R$ ${formatCurrency(value)}`;
  } else if (typeof value === 'number') {
    displayValue = value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  } else {
    displayValue = value || 'R$ 0,00';
  }
  
  return (
    <span className={combinedClassName} {...props}>
      {displayValue}
    </span>
  );
};

// Component for responsive number display 
export const ResponsiveNumberText = ({ 
  value, 
  baseSize = 'text-2xl', 
  className = '', 
  ...props 
}) => {
  const responsiveSize = getResponsiveTextSize(value, baseSize);
  const combinedClassName = `${responsiveSize} ${className}`.trim();
  
  return (
    <span className={combinedClassName} {...props}>
      {value}
    </span>
  );
};
