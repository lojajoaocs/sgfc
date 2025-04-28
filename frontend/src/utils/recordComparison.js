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

/**
 * Compares two arrays of caixa records to determine if they have changed
 * @param {Array} records1 - First array of caixa records
 * @param {Array} records2 - Second array of caixa records
 * @returns {boolean} - True if records have changed, false otherwise
 */
export const haveCaixaRecordsChangedList = (records1, records2) => {
  if (!records1 || !records2) return true;
  if (records1.length !== records2.length) return true;
  
  // Create maps for easier comparison
  const recordsMap1 = new Map(
    records1.map(record => [
      record.id, 
      { 
        tipo_pagamento_id: record.tipo_pagamento_id || record.tipoPagamento?.id,
        categoria_pagamento_id: record.categoria_pagamento_id || record.categoriaPagamento?.id,
        valor: typeof record.valor === 'string' 
          ? parseFloat(record.valor.replace(/\./g, '').replace(',', '.')) 
          : record.valor || 0,
        loja_id: record.loja_id || record.loja?.id,
        venda_corporativa_id: record.venda_corporativa_id || record.vendaCorporativa?.id,
        data: record.data,
        descricao: record.descricao
      }
    ])
  );
  
  // Check if any record in records2 differs from records1
  for (const record2 of records2) {
    const recordId = record2.id;
    
    // If this is a new record (no ID), consider it a change
    if (!recordId) return true;
    
    const record1Data = recordsMap1.get(recordId);
    
    // If record doesn't exist in first array, it's a change
    if (!record1Data) return true;
    
    // Get normalized values for comparison
    const tipo2 = record2.tipo_pagamento_id || record2.tipoPagamento?.id;
    const categoria2 = record2.categoria_pagamento_id || record2.categoriaPagamento?.id;
    const valor2 = typeof record2.valor === 'string' 
      ? parseFloat(record2.valor.replace(/\./g, '').replace(',', '.')) 
      : record2.valor || 0;
    const loja2 = record2.loja_id || record2.loja?.id;
    const venda2 = record2.venda_corporativa_id || record2.vendaCorporativa?.id;
    
    // Compare essential fields
    if (record1Data.tipo_pagamento_id !== tipo2 ||
        record1Data.categoria_pagamento_id !== categoria2 ||
        Math.abs(record1Data.valor - valor2) > 0.01 || // Allow small floating point differences
        record1Data.loja_id !== loja2 ||
        record1Data.venda_corporativa_id !== venda2 ||
        record1Data.data !== record2.data ||
        record1Data.descricao !== record2.descricao) {
      return true;
    }
  }
  
  return false;
};

/**
 * Compares two individual caixa records to determine if they have changed
 * @param {Object} record1 - First caixa record
 * @param {Object} record2 - Second caixa record
 * @returns {boolean} - True if records have changed, false otherwise
 */
export const hasCaixaRecordChanged = (record1, record2) => {
  if (!record1 || !record2) return true;
  
  // Get normalized values for comparison
  const tipo1 = record1.tipo_pagamento_id || record1.tipoPagamento?.id;
  const categoria1 = record1.categoria_pagamento_id || record1.categoriaPagamento?.id;
  const valor1 = typeof record1.valor === 'string' 
    ? parseFloat(record1.valor.replace(/\./g, '').replace(',', '.')) 
    : record1.valor || 0;
  const loja1 = record1.loja_id || record1.loja?.id;
  const venda1 = record1.venda_corporativa_id || record1.vendaCorporativa?.id;
  
  const tipo2 = record2.tipo_pagamento_id || record2.tipoPagamento?.id;
  const categoria2 = record2.categoria_pagamento_id || record2.categoriaPagamento?.id;
  const valor2 = typeof record2.valor === 'string' 
    ? parseFloat(record2.valor.replace(/\./g, '').replace(',', '.')) 
    : record2.valor || 0;
  const loja2 = record2.loja_id || record2.loja?.id;
  const venda2 = record2.venda_corporativa_id || record2.vendaCorporativa?.id;
  
  // Compare essential fields
  return tipo1 !== tipo2 ||
         categoria1 !== categoria2 ||
         Math.abs(valor1 - valor2) > 0.01 || // Allow small floating point differences
         loja1 !== loja2 ||
         venda1 !== venda2 ||
         record1.data !== record2.data ||
         record1.descricao !== record2.descricao;
};
