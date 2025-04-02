/**
 * Compares two records to determine if they have meaningful differences
 * @param {Object} record1 - First record to compare
 * @param {Object} record2 - Second record to compare
 * @param {Object} options - Comparison options
 * @param {Array} options.fieldsToCompare - Array of field names to compare
 * @param {Object} options.idMappings - Mappings for ID fields with nested properties
 * @param {Boolean} options.isPaymentRecord - Whether this is a payment/caixa record
 * @returns {Boolean} - True if records differ in any of the specified fields
 */
export const haveRecordsChanged = (record1, record2, options = {}) => {
    if (!record1 || !record2) return true;
    
    // Default options for expense records
    const defaultOptions = {
      fieldsToCompare: ['descricao', 'valor', 'data', 'loja_id', 'categoria_despesa_id', 'tipo_despesa_id'],
      idMappings: {
        'loja_id': ['loja_id', 'lojaId', 'loja.id'],
        'categoria_despesa_id': ['categoria_despesa_id', 'categoriaDespesa.id'],
        'tipo_despesa_id': ['tipo_despesa_id', 'tipoDespesa.id']
      },
      isPaymentRecord: false
    };
    
    // Merge provided options with defaults
    const mergedOptions = { ...defaultOptions, ...options };
    
    // For payment records (caixa), use different default fields if not specified
    if (mergedOptions.isPaymentRecord && !options.fieldsToCompare) {
      mergedOptions.fieldsToCompare = [
        'descricao', 'valor', 'data', 'loja_id', 
        'tipo_pagamento_id', 'categoria_pagamento_id'
      ];
      
      mergedOptions.idMappings = {
        'loja_id': ['loja_id', 'lojaId', 'loja.id'],
        'tipo_pagamento_id': ['tipo_pagamento_id', 'tipoPagamento.id'],
        'categoria_pagamento_id': ['categoria_pagamento_id', 'categoriaPagamento.id']
      };
    }
    
    // Handle valor comparison specially due to formatting differences
    const compareValor = () => {
      // Convert both to numeric values for comparison
      const valor1 = typeof record1.valor === 'string' 
        ? parseFloat(record1.valor.replace(/\./g, '').replace(',', '.')) 
        : record1.valor;
        
      const valor2 = typeof record2.valor === 'string'
        ? parseFloat(record2.valor.replace(/\./g, '').replace(',', '.'))
        : record2.valor;
        
      // Use small epsilon for floating point comparison
      return Math.abs(valor1 - valor2) > 0.001;
    };
    
    // Helper to get value from a record using possible path mappings
    const getValueFromPaths = (record, paths) => {
      for (const path of paths) {
        // Handle nested paths like 'loja.id'
        if (path.includes('.')) {
          const [parent, child] = path.split('.');
          if (record[parent] && record[parent][child] !== undefined) {
            return record[parent][child];
          }
        } 
        // Handle direct properties
        else if (record[path] !== undefined) {
          return record[path];
        }
      }
      return undefined;
    };
    
    // Compare each field
    for (const field of mergedOptions.fieldsToCompare) {
      if (field === 'valor') {
        if (compareValor()) return true;
      } 
      // Special handling for date fields
      else if (field === 'data') {
        const date1 = record1.data ? record1.data.split('T')[0] : null;
        const date2 = record2.data ? record2.data.split('T')[0] : null;
        if (date1 !== date2) return true;
      }
      // Handle fields that might be in different places (using idMappings)
      else if (mergedOptions.idMappings[field]) {
        const value1 = getValueFromPaths(record1, mergedOptions.idMappings[field]);
        const value2 = getValueFromPaths(record2, mergedOptions.idMappings[field]);
        if (value1 !== value2) return true;
      }
      // Regular field comparison
      else if (record1[field] !== record2[field]) {
        return true;
      }
    }
    
    return false;
  };
  
  /**
   * Specialized function for comparing expense records
   */
  export const haveDespesaRecordsChanged = (record1, record2) => {
    return haveRecordsChanged(record1, record2, {
      fieldsToCompare: [
        'descricao', 'valor', 'data', 'loja_id', 
        'categoria_despesa_id', 'tipo_despesa_id'
      ],
      idMappings: {
        'loja_id': ['loja_id', 'lojaId', 'loja.id'],
        'categoria_despesa_id': ['categoria_despesa_id', 'categoriaDespesa.id'],
        'tipo_despesa_id': ['tipo_despesa_id', 'tipoDespesa.id']
      }
    });
  };
  
  /**
   * Specialized function for comparing payment/caixa records
   */
  export const haveCaixaRecordsChanged = (record1, record2) => {
    return haveRecordsChanged(record1, record2, {
      fieldsToCompare: [
        'descricao', 'valor', 'data', 'loja_id', 
        'tipo_pagamento_id', 'categoria_pagamento_id'
      ],
      idMappings: {
        'loja_id': ['loja_id', 'lojaId', 'loja.id'],
        'tipo_pagamento_id': ['tipo_pagamento_id', 'tipoPagamento.id'],
        'categoria_pagamento_id': ['categoria_pagamento_id', 'categoriaPagamento.id']
      },
      isPaymentRecord: true
    });
  };
  