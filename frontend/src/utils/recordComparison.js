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
  
  /**
 * Specialized function for comparing user records
 * @param {Object} record1 - First user record
 * @param {Object} record2 - Second user record
 * @returns {Boolean} - True if records differ in any of the specified fields
 */
export const haveUserRecordsChanged = (record1, record2) => {
  return haveRecordsChanged(record1, record2, {
    fieldsToCompare: [
      'username', 'email', 'fullName', 'display_name', 'ativo', 'loja_padrao_id'
    ],
    idMappings: {
      'loja_padrao_id': ['loja_padrao_id', 'lojaPadraoId', 'lojaPadrao.id']
    }
  });
};

/**
 * Compares two arrays of store assignments to check for differences
 * @param {Array} stores1 - First array of store assignments
 * @param {Array} stores2 - Second array of store assignments
 * @returns {Boolean} - True if there are differences
 */
export const haveStoreAssignmentsChanged = (stores1, stores2) => {
  if (!stores1 || !stores2) return true;
  if (stores1.length !== stores2.length) return true;
  
  // Create maps for easier comparison
  const storeMap1 = new Map(
    stores1.map(store => [
      store.store_id || store.loja_id, 
      { 
        function_id: store.function_id || store.funcao_id,
        isDefault: store.isDefault
      }
    ])
  );
  
  // Check if any store in stores2 differs from stores1
  for (const store of stores2) {
    const storeId = store.store_id || store.loja_id;
    const store1Data = storeMap1.get(storeId);
    
    // If store doesn't exist in first array or has different function/default status
    if (!store1Data || 
        store1Data.function_id !== (store.function_id || store.funcao_id) ||
        store1Data.isDefault !== store.isDefault) {
      return true;
    }
  }
  
  return false;
};

/**
 * Specialized function for comparing meta individual records
 * @param {Object} record1 - First meta individual record
 * @param {Object} record2 - Second meta individual record
 * @returns {Boolean} - True if records differ in any of the specified fields
 */
export const haveMetaIndividualRecordsChanged = (record1, record2) => {
  return haveRecordsChanged(record1, record2, {
    fieldsToCompare: [
      'meta_id', 'colaborador_id', 'valor_meta', 'valor_realizado', 
      'data_inicial', 'data_final', 'desafio_percentual', 'super_meta_percentual', 'ativo'
    ],
    idMappings: {
      'meta_id': ['meta_id', 'meta.id'],
      'colaborador_id': ['colaborador_id', 'colaborador.id']
    }
  });
};

/**
 * Specialized function for comparing meta records
 * @param {Object} record1 - First meta record
 * @param {Object} record2 - Second meta record
 * @returns {Boolean} - True if records differ in any of the specified fields
 */
export const haveMetaRecordsChanged = (record1, record2) => {
  return haveRecordsChanged(record1, record2, {
    fieldsToCompare: [
      'nome', 'descricao', 'valor', 'valor_realizado', 'data_inicial', 'data_final',
      'loja_id', 'campanha_id', 'desafio_percentual', 'super_meta_percentual', 'ativo'
    ],
    idMappings: {
      'loja_id': ['loja_id', 'lojaCampanha.loja_id', 'lojaCampanha.loja.id'],
      'campanha_id': ['campanha_id', 'lojaCampanha.campanha_id', 'lojaCampanha.campanha.id']
    }
  });
};
