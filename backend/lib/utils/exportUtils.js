import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// Add these lines to create __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Extracts filter parameters from request
 * @param {Object} req - Express request object
 * @returns {Object} Object containing filter, searchQuery, and params
 */
export const extractFilterParams = (req) => {
  const params = req.method === 'POST' ? req.body : req.query;

  const {
    startDate,
    endDate,
    lojaId,
    tipoPagamentoId,
    categoriaPagamentoId,
    pontoExtraId,
    vendaCorporativaId,
    campanhaId,
    metaId,
    userId,
    searchQuery
  } = params;

  // Build base filter
  let filter = {};

  if (startDate && endDate) {
    filter.data = {
      gte: new Date(startDate),
      lte: new Date(endDate)
    };
  }

  if (lojaId) {
    filter.loja_id = lojaId;
  }

  if (tipoPagamentoId) {
    filter.tipo_pagamento_id = tipoPagamentoId;
  }

  if (categoriaPagamentoId) {
    filter.categoria_pagamento_id = categoriaPagamentoId;
  }

  if (pontoExtraId) {
    filter.ponto_extra_id = pontoExtraId;
  }

  if (vendaCorporativaId) {
    filter.venda_corporativa_id = vendaCorporativaId;
  }

  if (campanhaId) {
    filter.campanha_id = campanhaId;
  }

  if (metaId) {
    filter.meta_id = metaId;
  }

  if (userId) {
    filter.user_id = userId;
  }

  return { filter, searchQuery, params };
};

/**
 * Ensures the temporary directory exists
 * @returns {string} Path to the temporary directory
 */
export const ensureTempDirExists = () => {
  const tempDir = path.join(__dirname, '../temp');
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }
  return tempDir;
};

/**
 * Format date to local string
 * @param {Date|string} dateString - Date to format
 * @returns {string} Formatted date string
 */
export const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('pt-BR');
};

/**
 * Format currency value
 * @param {number|string} value - Value to format
 * @returns {string} Formatted currency string
 */
export const formatCurrency = (value) => {
  if (!value) return 'R$ 0,00';

  // Convert string to number if needed
  let numValue = value;
  if (typeof value === 'string') {
    // First determine if the string is in US format (contains a dot as decimal separator)
    if (value.includes('.')) {
      // US format: directly parse the float
      numValue = parseFloat(value);
    } else {
      // BR format: replace comma with dot for parsing
      numValue = parseFloat(value.replace(/\./g, '').replace(',', '.'));
    }
  }

  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(numValue);
};

/**
 * Calculate total value from array of records
 * @param {Array} records - Array of records with valor property
 * @returns {number} Total value
 */
export const calculateTotalValue = (records) => {
  return records.reduce((sum, record) => {
    let valor = 0;
    if (typeof record.valor === 'string') {
      // Check if the string is in US format
      if (record.valor.includes('.')) {
        valor = parseFloat(record.valor) || 0;
      } else {
        valor = parseFloat(record.valor.replace(/\./g, '').replace(',', '.')) || 0;
      }
    } else {
      valor = record.valor || 0;
    }
    return sum + valor;
  }, 0);
};
/**
 * Prepare grouped data for reports
 * @param {Array} records - Records to group
 * @param {string} groupBy - Field to group by
 * @returns {Object} Grouped data
 */
export const prepareGroupedData = (records, groupBy) => {
  const grouped = {};

  records.forEach(record => {
    const key = record[groupBy];
    if (!grouped[key]) {
      grouped[key] = [];
    }
    grouped[key].push(record);
  });

  return grouped;
};

/**
 * Send file response and handle cleanup
 * @param {Object} res - Express response object
 * @param {string} filepath - Path to file
 * @param {string} filename - Name for download
 */
/* export const sendFileResponse = (res, filepath, filename) => {
  res.download(filepath, filename, (err) => {
    if (err) {
      console.error('Error sending file:', err);
      res.status(500).json({ error: 'Error sending file' });
    }

    // Delete file after sending
    try {
      fs.unlinkSync(filepath);
    } catch (unlinkErr) {
      console.error('Error deleting temporary file:', unlinkErr);
    }
  });
}; */
export const sendFileResponse = (res, filepath, filename) => {
  console.log('Sending file:', filepath);
  
  res.download(filepath, filename, (err) => {
    if (err) {
      console.error('Error sending file:', err);
      res.status(500).json({ error: 'Error sending file' });
      return; // Return early to avoid deleting the file on error
    }
    
    // Add a small delay before deleting to ensure file is fully sent
    setTimeout(() => {
      try {
        fs.unlinkSync(filepath);
        console.log('File deleted after sending:', filepath);
      } catch (unlinkErr) {
        console.error('Error deleting temporary file:', unlinkErr);
      }
    }, 1000); // 1 second delay
  });
};