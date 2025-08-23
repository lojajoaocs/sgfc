import prisma from "../db/db.js";
import fs from 'fs';

import {
  extractFilterParams,
  sendFileResponse
} from '../lib/utils/exportUtils.js';

import {
  generateCaixaExcel,
  generateCaixaPDF,
  generateMetasExcel,
  generateMetasPDF,
  generateMetasIndividuaisExcel,
  generateMetasIndividuaisPDF,
  generateCampanhasExcel,
  generateCampanhasPDF,
  generateLojasExcel,
  generateLojasPDF,
  generateUsuariosExcel,
  generateUsuariosPDF,
  generateRegistroCaixaPontoExtraExcel,
  generateRegistroCaixaPontoExtraPDF,
  generateRegistroCaixaVendaCorporativaExcel,
  generateRegistroCaixaVendaCorporativaPDF,

} from '../services/exportService.js';
import { centsToMoney, centsToMoneyBRL } from "../services/moneyToCents.service.js";

// Export Caixa records to Excel
export const exportCaixaToExcel = async (req, res) => {
  try {
    console.log('Export Caixa Excel request received:', req.method === 'POST' ? req.body : req.query);

    // Extract filter parameters
    const { filter, searchQuery } = extractFilterParams(req);

    // Add sistema filter (exclude system-generated records if needed)
    filter.sistema = false;

    // Add search filter if provided
    if (searchQuery) {
      filter.OR = [
        { descricao: { contains: searchQuery, mode: 'insensitive' } },
        { loja: { nome: { contains: searchQuery, mode: 'insensitive' } } },
        { tipoPagamento: { descricao: { contains: searchQuery, mode: 'insensitive' } } },
        { categoriaPagamento: { nome: { contains: searchQuery, mode: 'insensitive' } } }
      ];
    }

    console.log('Using filter for Caixa Excel:', filter);

    // Get data from database with relations
    const registros = await prisma.registro_caixa.findMany({
      where: filter,
      include: {
        loja: true,
        tipoPagamento: true,
        categoriaPagamento: true,
        usuario: true
      },
      orderBy: [
        { loja: { nome: 'asc' } },
        { data: 'desc' }
      ]
    }).finally(async () => {
      await prisma.$disconnect();
    })

    if (registros.length > 0) {
      registros.forEach(registro => {
        registro.valor = centsToMoneyBRL(registro.valor);
      });
    }
    console.log('Caixa retorno', registros)
    console.log(`Found ${registros.length} Caixa records for Excel`);

    // Generate Excel file
    const { filepath, filename } = await generateCaixaExcel(registros);

    // Send file
    sendFileResponse(res, filepath, filename);
  } catch (error) {
    console.error('Error exporting Caixa to Excel:', error);
    res.status(500).json({ error: 'Error exporting to Excel', details: error.message });
  }
};

// Export Caixa records to PDF
export const exportCaixaToPDF = async (req, res) => {
  try {
    console.log('Export Caixa PDF request received:', req.method === 'POST' ? req.body : req.query);

    // Extract filter parameters
    const { filter, searchQuery, params } = extractFilterParams(req);

    // Add sistema filter (exclude system-generated records if needed)
    filter.sistema = false;

    // Add search filter if provided
    if (searchQuery) {
      filter.OR = [
        { descricao: { contains: searchQuery, mode: 'insensitive' } },
        { loja: { nome: { contains: searchQuery, mode: 'insensitive' } } },
        { tipoPagamento: { descricao: { contains: searchQuery, mode: 'insensitive' } } },
        { categoriaPagamento: { nome: { contains: searchQuery, mode: 'insensitive' } } }
      ];
    }

    console.log('Using filter for Caixa PDF:', filter);

    // Get data from database with relations
    const registros = await prisma.registro_caixa.findMany({
      where: filter,
      include: {
        loja: true,
        tipoPagamento: true,
        categoriaPagamento: true,
        usuario: true
      },
      orderBy: [
        { loja: { nome: 'asc' } },
        { data: 'desc' }
      ]
    }).finally(async () => {
      await prisma.$disconnect();
    })

    if (registros.length > 0) {
      registros.forEach(registro => {
        registro.valor = centsToMoneyBRL(registro.valor);
      });
    }

    console.log(`Found ${registros.length} Caixa records for PDF`);

    // Generate PDF file
    const { filepath, filename } = await generateCaixaPDF(registros, {
      startDate: params.startDate,
      endDate: params.endDate
    });

    // Send file
    sendFileResponse(res, filepath, filename);
  } catch (error) {
    console.error('Error exporting Caixa to PDF:', error);
    res.status(500).json({ error: 'Error exporting to PDF', details: error.message });
  }
};

// Export Metas to Excel
export const exportMetasToExcel = async (req, res) => {
  try {
    console.log('Export Metas Excel request received:', req.method === 'POST' ? req.body : req.query);

    // Extract filter parameters
    const { filter, searchQuery } = extractFilterParams(req);

    // Add search filter if provided
    if (searchQuery) {
      filter.OR = [
        { nome: { contains: searchQuery, mode: 'insensitive' } },
        { descricao: { contains: searchQuery, mode: 'insensitive' } },
        { loja: { nome: { contains: searchQuery, mode: 'insensitive' } } },
        { campanha: { nome: { contains: searchQuery, mode: 'insensitive' } } }
      ];
    }

    console.log('Using filter for Metas Excel:', filter);

    // Get data from database with relations
    const metas = await prisma.meta.findMany({
      where: filter,
      include: {
        loja_campanha: {
          include: {
            loja: true,
            campanha: true
          }
        }
      },
      orderBy: [
        { data_final: 'desc' },
        { nome: 'asc' }
      ]
    }).finally(async () => {
      await prisma.$disconnect();
    })

    if (metas.length > 0) {
      metas.forEach(meta => {
        meta.valor = centsToMoneyBRL(meta.valor);
        meta.valor_realizado = centsToMoneyBRL(meta.valor_realizado);
      });
    }

    console.log(`Found ${metas.length} Metas records for Excel`);

    // Generate Excel file
    const { filepath, filename } = await generateMetasExcel(metas);

    // Send file
    sendFileResponse(res, filepath, filename);
  } catch (error) {
    console.error('Error exporting Metas to Excel:', error);
    res.status(500).json({ error: 'Error exporting to Excel', details: error.message });
  }
};

// Export Metas to PDF
export const exportMetasToPDF = async (req, res) => {
  try {
    console.log('Export Metas PDF request received:', req.method === 'POST' ? req.body : req.query);

    // Extract filter parameters
    const { filter, searchQuery } = extractFilterParams(req);

    // Add search filter if provided
    if (searchQuery) {
      filter.OR = [
        { nome: { contains: searchQuery, mode: 'insensitive' } },
        { descricao: { contains: searchQuery, mode: 'insensitive' } },
        { loja: { nome: { contains: searchQuery, mode: 'insensitive' } } },
        { campanha: { nome: { contains: searchQuery, mode: 'insensitive' } } }
      ];
    }

    console.log('Using filter for Metas PDF:', filter);

    // Get data from database with relations
    const metas = await prisma.meta.findMany({
      where: filter,
      include: {
        loja_campanha: {
          include: {
            loja: true,
            campanha: true
          }
        }
      },
      orderBy: [
        { data_final: 'desc' },
        { nome: 'asc' }
      ]
    }).finally(async () => {
      await prisma.$disconnect();
    })

    if (metas.length > 0) {
      metas.forEach(meta => {
        meta.valor = centsToMoneyBRL(meta.valor);
        meta.valor_realizado = centsToMoneyBRL(meta.valor_realizado);
      });
    }

    console.log('Metas retorno', metas)

    console.log(`Found ${metas.length} Metas records for PDF`);

    // Generate PDF file
    const { filepath, filename } = await generateMetasPDF(metas);

    // Send file
    sendFileResponse(res, filepath, filename);
  } catch (error) {
    console.error('Error exporting Metas to PDF:', error);
    res.status(500).json({ error: 'Error exporting to PDF', details: error.message });
  }
};

// Export Metas Individuais to Excel
export const exportMetasIndividuaisToExcel = async (req, res) => {
  try {
    console.log('Export Metas Individuais Excel request received:', req.method === 'POST' ? req.body : req.query);

    // Extract filter parameters
    const { filter, searchQuery } = extractFilterParams(req);

    // Add search filter if provided
    if (searchQuery) {
      filter.OR = [
        { meta: { nome: { contains: searchQuery, mode: 'insensitive' } } },
        { colaborador: { fullName: { contains: searchQuery, mode: 'insensitive' } } },
        { colaborador: { username: { contains: searchQuery, mode: 'insensitive' } } }
      ];
    }

    console.log('Using filter for Metas Individuais Excel:', filter);

    // Get data from database with relations
    const metasIndividuais = await prisma.meta_individual.findMany({
      where: filter,
      include: {
        meta: true,
        colaborador: true
      },
      orderBy: [
        { data_final: 'desc' },
        { meta: { nome: 'asc' } }
      ]
    }).finally(async () => await prisma.$disconnect());

    if (metasIndividuais.length > 0) {
      metasIndividuais.forEach(meta => {
        meta.valor_meta = centsToMoneyBRL(meta.valor_meta);
        meta.valor_realizado = centsToMoneyBRL(meta.valor_realizado);
      });
    }

    console.log('Metas Individuais retorno', metasIndividuais)

    console.log(`Found ${metasIndividuais.length} Metas Individuais records for Excel`);

    // Generate Excel file
    const { filepath, filename } = await generateMetasIndividuaisExcel(metasIndividuais);

    // Send file
    sendFileResponse(res, filepath, filename);
  } catch (error) {
    console.error('Error exporting Metas Individuais to Excel:', error);
    res.status(500).json({ error: 'Error exporting to Excel', details: error.message });
  }
};

// Export Metas Individuais to PDF
export const exportMetasIndividuaisToPDF = async (req, res) => {
  try {
    console.log('Export Metas Individuais PDF request received:', req.method === 'POST' ? req.body : req.query);

    // Extract filter parameters
    const { filter, searchQuery } = extractFilterParams(req);

    // Add search filter if provided
    if (searchQuery) {
      filter.OR = [
        { meta: { nome: { contains: searchQuery, mode: 'insensitive' } } },
        { colaborador: { fullName: { contains: searchQuery, mode: 'insensitive' } } },
        { colaborador: { username: { contains: searchQuery, mode: 'insensitive' } } }
      ];
    }

    console.log('Using filter for Metas Individuais PDF:', filter);

    // Get data from database with relations
    const metasIndividuais = await prisma.meta_individual.findMany({
      where: filter,
      include: {
        meta: true,
        colaborador: {
          include: {
            colaboradores: {
              include: {
                loja: true
              }
            }
          }
        }
      },
      orderBy: [
        { data_final: 'desc' }
      ]
    }).finally(async () => await prisma.$disconnect());

    if (metasIndividuais.length > 0) {
      metasIndividuais.forEach(meta => {
        meta.valor_meta = centsToMoneyBRL(meta.valor_meta);
        meta.valor_realizado = centsToMoneyBRL(meta.valor_realizado);
      });
    }

    console.log(`Found ${metasIndividuais.length} Metas Individuais records for PDF`);

    // Generate PDF file
    const { filepath, filename } = await generateMetasIndividuaisPDF(metasIndividuais);

    // Send file
    sendFileResponse(res, filepath, filename);
  } catch (error) {
    console.error('Error exporting Metas Individuais to PDF:', error);
    res.status(500).json({ error: 'Error exporting to PDF', details: error.message });
  }
};

// Export Campanhas to Excel
export const exportCampanhasToExcel = async (req, res) => {
  try {
    console.log('Export Campanhas Excel request received:', req.method === 'POST' ? req.body : req.query);

    // Extract filter parameters
    const { filter, searchQuery } = extractFilterParams(req);

    // Add search filter if provided
    if (searchQuery) {
      filter.OR = [
        { nome: { contains: searchQuery, mode: 'insensitive' } },
        { descricao: { contains: searchQuery, mode: 'insensitive' } }
      ];
    }

    console.log('Using filter for Campanhas Excel:', filter);

    // Get data from database with relations
    const campanhas = await prisma.campanha.findMany({
      where: filter,
      omit: {
        id: true,
        created_at: true,
        updated_at: true,
      },
      include: {
        loja_campanha: {
          include: {
            loja: true
          }
        }
      },
      orderBy: [
        { data_final: 'desc' },
        { nome: 'asc' }
      ]
    });

    console.log(`Found ${campanhas.length} Campanhas records for Excel`);

    // Generate Excel file
    const { filepath, filename } = await generateCampanhasExcel(campanhas);

    // Send file
    sendFileResponse(res, filepath, filename);
  } catch (error) {
    console.error('Error exporting Campanhas to Excel:', error);
    res.status(500).json({ error: 'Error exporting to Excel', details: error.message });
  }
};
// Export Campanhas to PDF
export const exportCampanhasToPDF = async (req, res) => {
  try {
    console.log('Export Campanhas PDF request received:', req.method === 'POST' ? req.body : req.query);

    // Extract filter parameters
    const { filter, searchQuery } = extractFilterParams(req);

    // Add search filter if provided
    if (searchQuery) {
      filter.OR = [
        { nome: { contains: searchQuery, mode: 'insensitive' } },
        { descricao: { contains: searchQuery, mode: 'insensitive' } }
      ];
    }

    console.log('Using filter for Campanhas PDF:', filter);

    // Get data from database with relations
    const campanhas = await prisma.campanha.findMany({
      where: filter,
      omit: {
        id: true,
        created_at: true,
        updated_at: true,
      },
      include: {
        loja_campanha: {
          include: {
            loja: true
          }
        }
      },
      orderBy: [
        { data_final: 'desc' },
        { nome: 'asc' }
      ]
    }).finally(async () => {
      await prisma.$disconnect();
    })

    console.log(`Found ${campanhas.length} Campanhas records for PDF`);

    // Generate PDF file
    const { filepath, filename } = await generateCampanhasPDF(campanhas);

    // Send file
    sendFileResponse(res, filepath, filename);
  } catch (error) {
    console.error('Error exporting Campanhas to PDF:', error);
    res.status(500).json({ error: 'Error exporting to PDF', details: error.message });
  }
};

// Export Lojas to Excel
export const exportLojasToExcel = async (req, res) => {
  try {
    console.log('Export Lojas Excel request received:', req.method === 'POST' ? req.body : req.query);

    // Extract filter parameters
    const { filter, searchQuery } = extractFilterParams(req);

    // Add search filter if provided
    if (searchQuery) {
      filter.OR = [
        { nome: { contains: searchQuery, mode: 'insensitive' } },
        { endereco: { contains: searchQuery, mode: 'insensitive' } },
        { cidade: { contains: searchQuery, mode: 'insensitive' } },
        { estado: { contains: searchQuery, mode: 'insensitive' } }
      ];
    }

    console.log('Using filter for Lojas Excel:', filter);

    // Get data from database with relations
    const lojas = await prisma.loja.findMany({
      where: filter,
      include: {
        funcionarios: true,
        loja_campanha: {
          include: {
            campanha: true
          }
        }
      },
      orderBy: { nome: 'asc' }
    }).finally(async () => {
      await prisma.$disconnect();
    })

    console.log(`Found ${lojas.length} Lojas records for Excel`);

    // Generate Excel file
    const { filepath, filename } = await generateLojasExcel(lojas);

    // Send file
    sendFileResponse(res, filepath, filename);
  } catch (error) {
    console.error('Error exporting Lojas to Excel:', error);
    res.status(500).json({ error: 'Error exporting to Excel', details: error.message });
  }
};

export const exportLojasToPDF = async (req, res) => {
  try {
    console.log('Export Lojas PDF request received:', req.method === 'POST' ? req.body : req.query);

    // Extract filter parameters
    const { filter, searchQuery } = extractFilterParams(req);

    // Add search filter if provided
    if (searchQuery) {
      filter.OR = [
        { nome: { contains: searchQuery, mode: 'insensitive' } },
        { endereco: { contains: searchQuery, mode: 'insensitive' } },
        { cidade: { contains: searchQuery, mode: 'insensitive' } },
        { estado: { contains: searchQuery, mode: 'insensitive' } }
      ];
    }

    console.log('Using filter for Lojas PDF:', filter);

    // Get data from database with relations
    const lojas = await prisma.loja.findMany({
      where: filter,
      include: {
        funcionarios: true,
        loja_campanha: {
          include: {
            campanha: true
          }
        }
      },
      orderBy: { nome: 'asc' }
    }).finally(async () => {
      await prisma.$disconnect();
    })

    console.log(`Found ${lojas.length} Lojas records for PDF`);

    // Generate PDF file
    const { filepath, filename } = await generateLojasPDF(lojas);

    // Send file
    sendFileResponse(res, filepath, filename);
  } catch (error) {
    console.error('Error exporting Lojas to PDF:', error);
    res.status(500).json({ error: 'Error exporting to PDF', details: error.message });
  }
};

// Export Usuarios to Excel
export const exportUsuariosToExcel = async (req, res) => {
  try {
    console.log('Export Usuarios Excel request received:', req.method === 'POST' ? req.body : req.query);

    // Extract filter parameters
    const { filter, searchQuery, params } = extractFilterParams(req);

    // Add search filter if provided
    if (searchQuery) {
      filter.OR = [
        { fullName: { contains: searchQuery, mode: 'insensitive' } },
        { username: { contains: searchQuery, mode: 'insensitive' } },
        { email: { contains: searchQuery, mode: 'insensitive' } }
      ];
    }

    // Add active filter if provided
    if (params.showOnlyActive === 'true') {
      filter.ativo = true;
    }

    console.log('Using filter for Usuarios Excel:', filter);

    // Get data from database with relations
    const usuarios = await prisma.user.findMany({
      where: filter,
      select: {
        username: true,
        fullName: true,
        email: true,
        display_name: true,
        ativo: true,
      },
      orderBy: { fullName: 'asc' }
    }).finally(async () => {
      await prisma.$disconnect();
    })

    console.log(`Found ${usuarios.length} Usuarios records for Excel`);

    // Generate Excel file
    const { filepath, filename } = await generateUsuariosExcel(usuarios, {
      groupByStore: params.groupByStore === 'true',
      lojaId: params.lojaId
    });

    // Send file
    res.download(filepath, filename, (err) => {
      if (err) {
        console.error('Error sending file:', err);
        res.status(500).json({ error: 'Error sending file' });
      }

      // Delete file after sending
      fs.unlinkSync(filepath);
    });
  } catch (error) {
    console.error('Error exporting Usuarios to Excel:', error);
    res.status(500).json({ error: 'Error exporting to Excel', details: error.message });
  }
};

// Export Usuarios to PDF
export const exportUsuariosToPDF = async (req, res) => {
  try {
    console.log('Export Usuarios PDF request received:', req.method === 'POST' ? req.body : req.query);

    // Extract filter parameters
    const { filter, searchQuery, params } = extractFilterParams(req);

    // Add search filter if provided
    if (searchQuery) {
      filter.OR = [
        { fullName: { contains: searchQuery, mode: 'insensitive' } },
        { username: { contains: searchQuery, mode: 'insensitive' } },
        { email: { contains: searchQuery, mode: 'insensitive' } }
      ];
    }

    // Add active filter if provided
    if (params.showOnlyActive === 'true') {
      filter.ativo = true;
    }

    console.log('Using filter for Usuarios PDF:', filter);

    // Get data from database with relations
    const usuarios = await prisma.user.findMany({
      where: filter,
      select: {
        username: true,
        fullName: true,
        email: true,
        display_name: true,
        ativo: true,
      },
      orderBy: { fullName: 'asc' }
    }).finally(async () => {
      await prisma.$disconnect();
    })

    console.log(`Found ${usuarios.length} Usuarios records for PDF`);

    // Generate PDF file
    const { filepath, filename } = await generateUsuariosPDF(usuarios, {
      groupByStore: params.groupByStore === 'true',
      lojaId: params.lojaId
    });

    // Send file
    res.download(filepath, filename, (err) => {
      if (err) {
        console.error('Error sending file:', err);
        res.status(500).json({ error: 'Error sending file' });
      }

      // Delete file after sending
      fs.unlinkSync(filepath);
    });
  } catch (error) {
    console.error('Error exporting Usuarios to PDF:', error);
    res.status(500).json({ error: 'Error exporting to PDF', details: error.message });
  }
};

// Export Registro Caixa Ponto Extra to Excel
export const exportRegistroCaixaPontoExtraToExcel = async (req, res) => {
  try {
    console.log('Export Registro Caixa Ponto Extra Excel request received:', req.method === 'POST' ? req.body : req.query);

    // Extract filter parameters
    const { filter, searchQuery } = extractFilterParams(req);

    // Add sistema filter (exclude system-generated records if needed)
    filter.sistema = false;

    // Add search filter if provided
    if (searchQuery) {
      filter.OR = [
        { descricao: { contains: searchQuery, mode: 'insensitive' } },
        { loja: { nome: { contains: searchQuery, mode: 'insensitive' } } },
        { tipoPagamento: { descricao: { contains: searchQuery, mode: 'insensitive' } } },
        { categoriaPagamento: { nome: { contains: searchQuery, mode: 'insensitive' } } },
        { pontoExtra: { nome: { contains: searchQuery, mode: 'insensitive' } } }
      ];
    }

    console.log('Using filter for Registro Caixa Ponto Extra Excel:', filter);

    // Get data from database with relations
    const registros = await prisma.registro_caixa_ponto_extra.findMany({
      where: filter,
      include: {
        loja: true,
        tipoPagamento: true,
        categoriaPagamento: true,
        usuario: true,
        pontoExtra: true
      },
      orderBy: [
        { loja: { nome: 'asc' } },
        { pontoExtra: { nome: 'asc' } },
        { data: 'desc' }
      ]
    }).finally(async () => {
      await prisma.$disconnect();
    })

    registros.forEach(registro => {
      registro.valor = centsToMoneyBRL(registro.valor);
    });

    console.log(`Found ${registros.length} Registro Caixa Ponto Extra records for Excel`);

    // Generate Excel file
    const { filepath, filename } = await generateRegistroCaixaPontoExtraExcel(registros);

    // Send file
    sendFileResponse(res, filepath, filename);
  } catch (error) {
    console.error('Error exporting Registro Caixa Ponto Extra to Excel:', error);
    res.status(500).json({ error: 'Error exporting to Excel', details: error.message });
  }
};

// Export Registro Caixa Ponto Extra to PDF
export const exportRegistroCaixaPontoExtraToPDF = async (req, res) => {
  try {
    console.log('Export Registro Caixa Ponto Extra PDF request received:', req.method === 'POST' ? req.body : req.query);

    // Extract filter parameters
    const { filter, searchQuery, params } = extractFilterParams(req);

    // Add sistema filter (exclude system-generated records if needed)
    filter.sistema = false;

    // Add search filter if provided
    if (searchQuery) {
      filter.OR = [
        { descricao: { contains: searchQuery, mode: 'insensitive' } },
        { loja: { nome: { contains: searchQuery, mode: 'insensitive' } } },
        { tipoPagamento: { descricao: { contains: searchQuery, mode: 'insensitive' } } },
        { categoriaPagamento: { nome: { contains: searchQuery, mode: 'insensitive' } } },
        { pontoExtra: { nome: { contains: searchQuery, mode: 'insensitive' } } }
      ];
    }

    console.log('Using filter for Registro Caixa Ponto Extra PDF:', filter);

    // Get data from database with relations
    const registros = await prisma.registro_caixa_ponto_extra.findMany({
      where: filter,
      include: {
        loja: true,
        tipoPagamento: true,
        categoriaPagamento: true,
        usuario: true,
        pontoExtra: true
      },
      orderBy: [
        { loja: { nome: 'asc' } },
        { pontoExtra: { nome: 'asc' } },
        { data: 'desc' }
      ]
    }).finally(async () => {
      await prisma.$disconnect();
    })

    registros.forEach(registro => {
      registro.valor = centsToMoneyBRL(registro.valor);
    });

    console.log(`Found ${registros.length} Registro Caixa Ponto Extra records for PDF`);

    // Generate PDF file
    const { filepath, filename } = await generateRegistroCaixaPontoExtraPDF(registros, {
      startDate: params.startDate,
      endDate: params.endDate,
      groupByStore: params.groupByStore === 'true'
    });

    // Send file
    sendFileResponse(res, filepath, filename);
  } catch (error) {
    console.error('Error exporting Registro Caixa Ponto Extra to PDF:', error);
    res.status(500).json({ error: 'Error exporting to PDF', details: error.message });
  }
};

// Export Registro Caixa Venda Corporativa to Excel
export const exportRegistroCaixaVendaCorporativaToExcel = async (req, res) => {
  try {
    console.log('Export Registro Caixa Venda Corporativa Excel request received:', req.method === 'POST' ? req.body : req.query);

    // Extract filter parameters
    const { filter, searchQuery } = extractFilterParams(req);

    // Add sistema filter (exclude system-generated records if needed)
    filter.sistema = false;

    // Add search filter if provided
    if (searchQuery) {
      filter.OR = [
        { descricao: { contains: searchQuery, mode: 'insensitive' } },
        { loja: { nome: { contains: searchQuery, mode: 'insensitive' } } },
        { tipoPagamento: { descricao: { contains: searchQuery, mode: 'insensitive' } } },
        { categoriaPagamento: { nome: { contains: searchQuery, mode: 'insensitive' } } },
        { vendasCorporativas: { nome: { contains: searchQuery, mode: 'insensitive' } } }
      ];
    }

    console.log('Using filter for Registro Caixa Venda Corporativa Excel:', filter);

    // Get data from database with relations
    const registros = await prisma.registro_caixa_venda_corporativa.findMany({
      where: filter,
      include: {
        loja: true,
        tipoPagamento: true,
        categoriaPagamento: true,
        usuario: true,
        vendasCorporativas: true
      },
      orderBy: [
        { loja: { nome: 'asc' } },
        { vendasCorporativas: { nome: 'asc' } },
        { data: 'desc' }
      ]
    }).finally(async () => {
      await prisma.$disconnect();
    })

    registros.forEach(registro => {
      registro.valor = centsToMoneyBRL(registro.valor);
    });

    console.log(`Found ${registros.length} Registro Caixa Venda Corporativa records for Excel`);

    // Generate Excel file
    const { filepath, filename } = await generateRegistroCaixaVendaCorporativaExcel(registros);

    // Send file
    sendFileResponse(res, filepath, filename);
  } catch (error) {
    console.error('Error exporting Registro Caixa Venda Corporativa to Excel:', error);
    res.status(500).json({ error: 'Error exporting to Excel', details: error.message });
  }
};

// Export Registro Caixa Venda Corporativa to PDF
export const exportRegistroCaixaVendaCorporativaToPDF = async (req, res) => {
  try {
    console.log('Export Registro Caixa Venda Corporativa PDF request received:', req.method === 'POST' ? req.body : req.query);

    // Extract filter parameters
    const { filter, searchQuery, params } = extractFilterParams(req);

    // Add sistema filter (exclude system-generated records if needed)
    filter.sistema = false;

    // Add search filter if provided
    if (searchQuery) {
      filter.OR = [
        { descricao: { contains: searchQuery, mode: 'insensitive' } },
        { loja: { nome: { contains: searchQuery, mode: 'insensitive' } } },
        { tipoPagamento: { descricao: { contains: searchQuery, mode: 'insensitive' } } },
        { categoriaPagamento: { nome: { contains: searchQuery, mode: 'insensitive' } } },
        { vendasCorporativas: { nome: { contains: searchQuery, mode: 'insensitive' } } }
      ];
    }

    console.log('Using filter for Registro Caixa Venda Corporativa PDF:', filter);

    // Get data from database with relations
    const registros = await prisma.registro_caixa_venda_corporativa.findMany({
      where: filter,
      include: {
        loja: true,
        tipoPagamento: true,
        categoriaPagamento: true,
        usuario: true,
        vendasCorporativas: true
      },
      orderBy: [
        { loja: { nome: 'asc' } },
        { vendasCorporativas: { nome: 'asc' } },
        { data: 'desc' }
      ]
    }).finally(async () => {
      await prisma.$disconnect();
    })

    registros.forEach(registro => {
      registro.valor = centsToMoneyBRL(registro.valor);
    });

    console.log(`Found ${registros.length} Registro Caixa Venda Corporativa records for PDF`);

    // Generate PDF file
    const { filepath, filename } = await generateRegistroCaixaVendaCorporativaPDF(registros, {
      startDate: params.startDate,
      endDate: params.endDate,
      groupByStore: params.groupByStore === 'true'
    });

    // Send file
    sendFileResponse(res, filepath, filename);
  } catch (error) {
    console.error('Error exporting Registro Caixa Venda Corporativa to PDF:', error);
    res.status(500).json({ error: 'Error exporting to PDF', details: error.message });
  }
};









