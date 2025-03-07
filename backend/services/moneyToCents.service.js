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
    // Remove currency symbols and spaces
    const cleanString = moneyString.replace(/[^\d,.-]/g, '');
    
    // Replace periods (thousand separators) with nothing and comma with period for decimal
    const normalizedString = cleanString.replace(/\./g, '')
                                      .replace(',', '.');
    
    // Convert to cents (multiply by 100 and round to avoid floating point issues)
    const cents = Math.round(parseFloat(normalizedString) * 100);
    
    return cents;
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
