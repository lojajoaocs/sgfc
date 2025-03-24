export const stringToCents = (moneyString) => {
    // Remove thousand separators and any currency symbols
    const cleanString = moneyString.replace(/[^\d,.-]/g, '')
                                 .replace(/[,]/g, '');
    
    // Convert to cents (multiply by 100 and round to avoid floating point issues)
    const cents = Math.round(parseFloat(cleanString) * 100);
    
    return cents;
};

export const centsToMoney = (cents) => {
    // Convert cents to dollars with thousand separator
    //return (cents / 100).toLocaleString('en-US', {
    return (cents / 100).toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
};

export const stringToCentsBRL = (moneyString) => {
    // Handle null or undefined input
    if (!moneyString) return 0;
    
    // If it's already a number, convert directly to cents
    if (typeof moneyString === 'number') {
        return Math.round(moneyString * 100);
    }
    
    // Remove currency symbols and spaces
    const cleanString = moneyString.toString().replace(/[^\d,.-]/g, '');
    
    // Check if the input is in Brazilian format (using comma as decimal separator)
    if (cleanString.includes(',')) {
        // Replace periods (thousand separators) with nothing and comma with period for decimal
        const normalizedString = cleanString.replace(/\./g, '').replace(',', '.');
        
        // Convert to cents
        return Math.round(parseFloat(normalizedString) * 100);
    } else {
        // Input is already using period as decimal separator (standard format)
        // Just convert to cents directly
        return Math.round(parseFloat(cleanString) * 100);
    }
};

export const centsToMoneyBRL = (cents) => {
    // Convert cents to money format with period as thousand separator and comma as decimal
    const number = cents / 100;
    const parts = number.toString().split('.');
    
    // Add thousand separators
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    
    // Ensure two decimal places
    parts[1] = parts[1] ? parts[1].padEnd(2, '0') : '00';
    
    return parts.join(',');
};

/* const centsToMoney = (cents, currencySymbol = 'R$') => {
    // Convert cents to money format with period as thousand separator and comma as decimal
    const number = cents / 100;
    const parts = number.toString().split('.');
    
    // Add thousand separators
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    
    // Ensure two decimal places
    parts[1] = parts[1] ? parts[1].padEnd(2, '0') : '00';
    
    // Return with currency symbol and space
    return `${currencySymbol} ${parts.join(',')}`;
}; */
