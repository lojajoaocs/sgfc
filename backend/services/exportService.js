import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit-table';
import fs from 'fs';
import path from 'path';

import {
    formatDate,
    formatCurrency,
    ensureTempDirExists,
    prepareGroupedData,
    calculateTotalValue,
} from '../lib/utils/exportUtils.js';
import { centsToMoneyBRL } from "./moneyToCents.service.js";

function calculatePercentageFromBrazilianFormat(valorMetaStr, valorRealizadoStr) {
    // Parse Brazilian formatted values to numbers for calculation
    let valorMeta = 0;
    let valorRealizado = 0;

    if (typeof valorMetaStr === 'string') {
        valorMeta = parseFloat(valorMetaStr.replace(/\./g, '').replace(',', '.')) || 0;
    } else {
        valorMeta = valorMetaStr || 0;
    }

    if (typeof valorRealizadoStr === 'string') {
        valorRealizado = parseFloat(valorRealizadoStr.replace(/\./g, '').replace(',', '.')) || 0;
    } else {
        valorRealizado = valorRealizadoStr || 0;
    }

    const percentual = valorMeta > 0
        ? (valorRealizado / valorMeta * 100).toFixed(2) + '%'
        : '0%';

    return percentual;
}

const formatDateForFilename = (date) => {
    if (!date) return '';
    const d = new Date(date);
    return d.toISOString().split('T')[0]; // Returns YYYY-MM-DD
};

const parseBRLStringToNumber = (brlString) => {
    if (typeof brlString === 'string') {
        return parseFloat(brlString.replace(/\./g, '').replace(',', '.')) || 0;
    }
    return brlString || 0;
};

// Excel export service for Caixa records
export const generateCaixaExcel = async (registros) => {
    // Group data by store
    const storeGroups = {};
    let totalValue = 0;
    let totalRecords = 0;

    // Process registros data
    registros.forEach(registro => {
        // Determine the loja
        const lojaId = registro.loja_id || 'unknown';
        const lojaNome = registro.loja?.nome || 'Loja Desconhecida';

        if (!storeGroups[lojaId]) {
            storeGroups[lojaId] = {
                id: lojaId,
                nome: lojaNome,
                registros: [],
                totalValue: 0
            };
        }

        // Add registro to store group
        storeGroups[lojaId].registros.push(registro);

        // Parse value for calculations (convert from BRL string to number)
        let valorAsNumber = 0;
        if (typeof registro.valor === 'string') {
            valorAsNumber = parseFloat(registro.valor.replace(/\./g, '').replace(',', '.')) || 0;
        } else {
            valorAsNumber = registro.valor || 0;
        }

        // Fix: Round to 2 decimal places to avoid floating point precision issues
        valorAsNumber = Math.round(valorAsNumber * 100) / 100;

        storeGroups[lojaId].totalValue += valorAsNumber;
        totalValue += valorAsNumber;
        totalRecords++;
    });

    // Create workbook and worksheet
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Registros de Caixa');

    // Define columns
    worksheet.columns = [
        { header: 'Loja', key: 'loja', width: 20 },
        { header: 'Data', key: 'data', width: 15 },
        { header: 'Descrição', key: 'descricao', width: 30 },
        { header: 'Valor', key: 'valor', width: 15 },
        { header: 'Tipo de Pagamento', key: 'tipoPagamento', width: 20 },
        { header: 'Categoria', key: 'categoria', width: 20 },
        { header: 'Usuário', key: 'usuario', width: 20 },
        { header: 'Sistema', key: 'sistema', width: 10 }
    ];

    // Style header row
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD3D3D3' }
    };

    // Add rows grouped by store
    Object.values(storeGroups).forEach(store => {
        // Fix: Round to 2 decimal places before formatting
        const storeTotal = Math.round(store.totalValue * 100) / 100;

        // Format the store total in BRL format
        const storeTotalValue = centsToMoneyBRL(storeTotal * 100); // Convert to cents first

        // Add store header row
        const storeRow = worksheet.addRow({
            loja: store.nome,
            valor: storeTotalValue // Use BRL formatted value
        });
        storeRow.font = { bold: true };
        storeRow.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFEEEEEE' }
        };

        // Add store records
        store.registros.forEach(registro => {
            worksheet.addRow({
                loja: '',  // Leave blank as the store name is in the header
                data: formatDate(registro.data),
                descricao: registro.descricao || '',
                valor: registro.valor, // Already in BRL format
                tipoPagamento: registro.tipoPagamento?.descricao || 'N/A',
                categoria: registro.categoriaPagamento?.nome || 'N/A',
                usuario: registro.usuario?.fullName || registro.usuario?.username || 'N/A',
                sistema: registro.sistema ? 'Sim' : 'Não'
            });
        });

        // Add empty row after each store group
        worksheet.addRow({});
    });

    // Fix: Round to 2 decimal places before formatting
    const grandTotal = Math.round(totalValue * 100) / 100;

    // Format the grand total in BRL format
    const grandTotalValue = centsToMoneyBRL(grandTotal * 100); // Convert to cents first

    // Add grand total row
    const totalRow = worksheet.addRow({
        loja: 'TOTAL GERAL',
        valor: grandTotalValue // Use BRL formatted value
    });
    totalRow.font = { bold: true };
    totalRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD3D3D3' }
    };

    // Set filename
    const filename = `registros_caixa_${new Date().toISOString().split('T')[0]}.xlsx`;
    const tempDir = ensureTempDirExists();
    const filepath = path.join(tempDir, filename);

    // Write file
    await workbook.xlsx.writeFile(filepath);

    return { filepath, filename };
};

export const generateCaixaPDF = async (registros, dateRange = {}) => {
    // Group data by store
    const storeGroups = {};
    let totalValue = 0;
    let totalRecords = 0;

    // Process registros data
    registros.forEach(registro => {
        // Determine the loja
        const lojaId = registro.loja_id || 'unknown';
        const lojaNome = registro.loja?.nome || 'Loja Desconhecida';

        if (!storeGroups[lojaId]) {
            storeGroups[lojaId] = {
                id: lojaId,
                nome: lojaNome,
                registros: [],
                totalValue: 0
            };
        }

        // Add registro to store group
        storeGroups[lojaId].registros.push(registro);

        // Parse value for calculations (convert from BRL string to number)
        let valorAsNumber = 0;
        if (typeof registro.valor === 'string') {
            valorAsNumber = parseFloat(registro.valor.replace(/\./g, '').replace(',', '.')) || 0;
        } else {
            valorAsNumber = registro.valor || 0;
        }

        // Fix: Round to 2 decimal places to avoid floating point precision issues
        const roundedValue = Math.round(valorAsNumber * 100) / 100;

        storeGroups[lojaId].totalValue += roundedValue;
        totalValue += roundedValue;
        totalRecords++;
    });

    // Set filename
    const filename = `registros_caixa_${new Date().toISOString().split('T')[0]}.pdf`;
    const tempDir = ensureTempDirExists();
    const filepath = path.join(tempDir, filename);

    // Create a PDF document
    const doc = new PDFDocument({ margin: 30, size: 'A4', layout: 'landscape' });
    const stream = fs.createWriteStream(filepath);
    doc.pipe(stream);

    // Add title
    doc.fontSize(18).text('Registros de Caixa', { align: 'center' });
    doc.moveDown();

    // Add date range if provided
    if (dateRange.startDate && dateRange.endDate) {
        doc.fontSize(12).text(`Período: ${formatDate(dateRange.startDate)} a ${formatDate(dateRange.endDate)}`, { align: 'center' });
        doc.moveDown();
    }

    // Add summary table
    const summaryTableData = {
        title: "Resumo por Loja",
        headers: [
            { label: "Loja", property: 'loja', width: 150 },
            { label: "Registros", property: 'registros', width: 80 },
            { label: "Valor Total", property: 'valor', width: 100 }
        ],
        datas: Object.values(storeGroups).map(store => {
            // Format the store total as a string in BRL format
            const formattedTotal = formatCurrency(store.totalValue);

            return {
                loja: store.nome,
                registros: store.registros.length.toString(),
                valor: formattedTotal
            };
        })
    };

    // Add grand total row
    summaryTableData.datas.push({
        loja: 'TOTAL GERAL',
        registros: totalRecords.toString(),
        valor: formatCurrency(totalValue)
    });

    // Draw summary table
    await doc.table(summaryTableData, {
        prepareHeader: () => doc.font('Helvetica-Bold').fontSize(10),
        prepareRow: (row, indexColumn, indexRow, rectRow) => {
            doc.font('Helvetica').fontSize(10);
            if (indexRow === summaryTableData.datas.length - 1) {
                doc.font('Helvetica-Bold');
            }
            return doc;
        }
    });

    doc.moveDown();

    // For each store, create a detailed table
    for (const store of Object.values(storeGroups)) {
        // Add page break if not the first store
        if (store !== Object.values(storeGroups)[0]) {
            doc.addPage();
        } else {
            doc.moveDown();
        }

        // Add store title
        doc.fontSize(14).text(`Loja: ${store.nome}`, { align: 'left' });
        doc.moveDown();

        // Prepare table data
        const tableData = {
            title: `Registros de Caixa - ${store.nome}`,
            headers: [
                { label: "Data", property: 'data', width: 70 },
                { label: "Descrição", property: 'descricao', width: 150 },
                { label: "Valor", property: 'valor', width: 80 },
                { label: "Tipo", property: 'tipoPagamento', width: 100 },
                { label: "Categoria", property: 'categoria', width: 100 },
                { label: "Usuário", property: 'usuario', width: 100 }
            ],
            datas: store.registros.map(registro => {
                return {
                    data: formatDate(registro.data),
                    descricao: registro.descricao || '',
                    valor: registro.valor, // Use directly without reformatting
                    tipoPagamento: registro.tipoPagamento?.descricao || 'N/A',
                    categoria: registro.categoriaPagamento?.nome || 'N/A',
                    usuario: registro.usuario?.fullName || registro.usuario?.username || 'N/A'
                };
            })
        };

        // Add total row
        tableData.datas.push({
            data: '',
            descricao: 'TOTAL',
            valor: formatCurrency(store.totalValue),
            tipoPagamento: '',
            categoria: '',
            usuario: ''
        });

        // Draw table
        await doc.table(tableData, {
            prepareHeader: () => doc.font('Helvetica-Bold').fontSize(8),
            prepareRow: (row, indexColumn, indexRow, rectRow) => {
                doc.font('Helvetica').fontSize(8);
                if (indexRow === tableData.datas.length - 1) {
                    doc.font('Helvetica-Bold');
                }
                return doc;
            }
        });
    }

    // Finalize PDF
    doc.end();

    // Return a promise that resolves when the stream is finished
    return new Promise((resolve, reject) => {
        stream.on('finish', () => {
            resolve({ filepath, filename });
        });
        stream.on('error', reject);
    });
};



export const generateMetasExcel = async (metas) => {
    console.log('Starting Excel generation for', metas.length, 'metas');

    // Group data by store
    const storeGroups = {};
    let totalValue = 0;
    let totalRealizado = 0;

    /*  // Add the helper function for percentage calculation
     function calculatePercentageFromBrazilianFormat(valorMetaStr, valorRealizadoStr) {
         // Parse Brazilian formatted values to numbers for calculation
         let valorMeta = 0;
         let valorRealizado = 0;
 
         if (typeof valorMetaStr === 'string') {
             valorMeta = parseFloat(valorMetaStr.replace(/\./g, '').replace(',', '.')) || 0;
         } else {
             valorMeta = valorMetaStr || 0;
         }
 
         if (typeof valorRealizadoStr === 'string') {
             valorRealizado = parseFloat(valorRealizadoStr.replace(/\./g, '').replace(',', '.')) || 0;
         } else {
             valorRealizado = valorRealizadoStr || 0;
         }
 
         const percentual = valorMeta > 0
             ? (valorRealizado / valorMeta * 100).toFixed(2) + '%'
             : '0%';
 
         return percentual;
     } */

    try {
        // Process metas data
        metas.forEach(meta => {
            // Determine the loja
            const lojaId = meta.loja_id || (meta.loja ? meta.loja.id :
                (meta.loja_campanha ? meta.loja_campanha.loja_id : 'unknown'));
            const lojaNome = meta.loja ? meta.loja.nome :
                (meta.loja_campanha && meta.loja_campanha.loja ? meta.loja_campanha.loja.nome : 'Loja Desconhecida');

            if (!storeGroups[lojaId]) {
                storeGroups[lojaId] = {
                    id: lojaId,
                    nome: lojaNome,
                    metas: [],
                    totalValue: 0,
                    totalRealizado: 0
                };
            }

            // Add meta to store group
            storeGroups[lojaId].metas.push(meta);

            // Parse values for calculations
            const valorMeta = parseFloat(meta.valor.replace(/\./g, '').replace(',', '.')) || 0;
            const valorRealizado = parseFloat(meta.valor_realizado.replace(/\./g, '').replace(',', '.')) || 0;

            storeGroups[lojaId].totalValue += valorMeta;
            storeGroups[lojaId].totalRealizado += valorRealizado;
            totalValue += valorMeta;
            totalRealizado += valorRealizado;
        });

        // Create workbook and worksheet
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Metas');

        // Define columns
        worksheet.columns = [
            { header: 'Loja', key: 'loja', width: 20 },
            { header: 'Nome', key: 'nome', width: 25 },
            { header: 'Descrição', key: 'descricao', width: 30 },
            { header: 'Valor Meta', key: 'valor', width: 15 },
            { header: 'Valor Realizado', key: 'valorRealizado', width: 15 },
            { header: 'Percentual', key: 'percentual', width: 15 },
            { header: 'Data Inicial', key: 'dataInicial', width: 15 },
            { header: 'Data Final', key: 'dataFinal', width: 15 },
            { header: 'Campanha', key: 'campanha', width: 20 },
            { header: 'Desafio %', key: 'desafioPercentual', width: 15 },
            { header: 'Super Meta %', key: 'superMetaPercentual', width: 15 },
            { header: 'Status', key: 'ativo', width: 10 }
        ];

        // Style header row
        worksheet.getRow(1).font = { bold: true };
        worksheet.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFD3D3D3' }
        };

        // Add rows grouped by store
        Object.values(storeGroups).forEach(store => {
            // Format the store totals in BRL format
            const storeTotalMeta = centsToMoneyBRL(store.totalValue * 100); // Convert to cents first
            const storeTotalRealizado = centsToMoneyBRL(store.totalRealizado * 100); // Convert to cents first

            // Add store header row
            const storeRow = worksheet.addRow({
                loja: store.nome,
                valor: storeTotalMeta, // Use BRL formatted value
                valorRealizado: storeTotalRealizado, // Use BRL formatted value
                percentual: store.totalValue > 0
                    ? (store.totalRealizado / store.totalValue * 100).toFixed(2) + '%'
                    : '0%'
            });
            storeRow.font = { bold: true };
            storeRow.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFEEEEEE' }
            };

            // Add store metas
            store.metas.forEach(meta => {
                worksheet.addRow({
                    loja: '',  // Leave blank as the store name is in the header
                    nome: meta.nome || '',
                    descricao: meta.descricao || '',
                    valor: meta.valor, // Already in BRL format
                    valorRealizado: meta.valor_realizado, // Already in BRL format
                    percentual: calculatePercentageFromBrazilianFormat(meta.valor, meta.valor_realizado),
                    dataInicial: formatDate(meta.data_inicial),
                    dataFinal: formatDate(meta.data_final),
                    campanha: meta.campanha?.nome || meta.loja_campanha?.campanha?.nome || 'N/A',
                    desafioPercentual: meta.desafio_percentual ? `${meta.desafio_percentual}%` : 'N/A',
                    superMetaPercentual: meta.super_meta_percentual ? `${meta.super_meta_percentual}%` : 'N/A',
                    ativo: meta.ativo ? 'Ativo' : 'Inativo'
                });
            });

            // Add empty row after each store group
            worksheet.addRow({});
        });

        // Format the grand total in BRL format
        const grandTotalMeta = centsToMoneyBRL(totalValue * 100); // Convert to cents first
        const grandTotalRealizado = centsToMoneyBRL(totalRealizado * 100); // Convert to cents first

        // Add grand total row
        const totalRow = worksheet.addRow({
            loja: 'TOTAL GERAL',
            valor: grandTotalMeta, // Use BRL formatted value
            valorRealizado: grandTotalRealizado, // Use BRL formatted value
            percentual: totalValue > 0
                ? (totalRealizado / totalValue * 100).toFixed(2) + '%'
                : '0%'
        });
        totalRow.font = { bold: true };
        totalRow.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFD3D3D3' }
        };

        // Set filename
        const filename = `metas_${new Date().toISOString().split('T')[0]}.xlsx`;
        const tempDir = ensureTempDirExists();
        const filepath = path.join(tempDir, filename);

        // Write file
        await workbook.xlsx.writeFile(filepath);
        console.log('Excel file written to', filepath);

        return { filepath, filename };
    } catch (error) {
        console.error('Error generating Excel file:', error);
        throw new Error(`Failed to generate Excel file: ${error.message}`);
    }
};

// PDF export service for Metas
export const generateMetasPDF = async (metas) => {
    // Set filename
    const filename = `metas_${new Date().toISOString().split('T')[0]}.pdf`;
    const tempDir = ensureTempDirExists();
    const filepath = path.join(tempDir, filename);

    // Create a PDF document
    const doc = new PDFDocument({ margin: 30, size: 'A4', layout: 'landscape' });
    const stream = fs.createWriteStream(filepath);
    doc.pipe(stream);

    // Add title
    doc.fontSize(18).text('Relatório de Metas', { align: 'center' });
    doc.moveDown();

    // Add the helper function for percentage calculation
    /*  function calculatePercentageFromBrazilianFormat(valorMetaStr, valorRealizadoStr) {
         // Parse Brazilian formatted values to numbers for calculation
         let valorMeta = 0;
         let valorRealizado = 0;
 
         if (typeof valorMetaStr === 'string') {
             valorMeta = parseFloat(valorMetaStr.replace(/\./g, '').replace(',', '.')) || 0;
         } else {
             valorMeta = valorMetaStr || 0;
         }
 
         if (typeof valorRealizadoStr === 'string') {
             valorRealizado = parseFloat(valorRealizadoStr.replace(/\./g, '').replace(',', '.')) || 0;
         } else {
             valorRealizado = valorRealizadoStr || 0;
         }
 
         const percentual = valorMeta > 0
             ? (valorRealizado / valorMeta * 100).toFixed(2) + '%'
             : '0%';
 
         return percentual;
     } */

    // Prepare table data
    const tableData = {
        title: "Metas",
        headers: [
            { label: "Nome", property: 'nome', width: 100 },
            { label: "Valor Meta", property: 'valor', width: 80 },
            { label: "Realizado", property: 'valorRealizado', width: 80 },
            { label: "%", property: 'percentual', width: 50 },
            { label: "Data Inicial", property: 'dataInicial', width: 70 },
            { label: "Data Final", property: 'dataFinal', width: 70 },
            { label: "Loja", property: 'loja', width: 100 },
            { label: "Campanha", property: 'campanha', width: 100 }
        ],
        datas: metas.map(meta => {
            return {
                nome: meta.nome || '',
                valor: meta.valor, // Use directly without reformatting
                valorRealizado: meta.valor_realizado, // Use directly without reformatting
                percentual: calculatePercentageFromBrazilianFormat(meta.valor, meta.valor_realizado),
                dataInicial: formatDate(meta.data_inicial),
                dataFinal: formatDate(meta.data_final),
                loja: meta.loja?.nome || meta.loja_campanha?.loja?.nome || 'N/A',
                campanha: meta.campanha?.nome || meta.loja_campanha?.campanha?.nome || 'N/A'
            };
        })
    };

    // Draw table
    await doc.table(tableData, {
        prepareHeader: () => doc.font('Helvetica-Bold').fontSize(8),
        prepareRow: (row, indexColumn, indexRow, rectRow) => {
            doc.font('Helvetica').fontSize(8);
            return doc;
        }
    });

    // Finalize PDF
    doc.end();

    // Return a promise that resolves when the stream is finished
    return new Promise((resolve, reject) => {
        stream.on('finish', () => {
            resolve({ filepath, filename });
        });
        stream.on('error', reject);
    });
};

// Excel export service for Metas Individuais
export const generateMetasIndividuaisExcel = async (metasIndividuais) => {
    console.log('Starting Excel generation for', metasIndividuais.length, 'metas individuais');

    // Group data by colaborador
    const colaboradorGroups = {};
    let totalValue = 0;
    let totalRealizado = 0;

    try {
        // Process metas individuais data
        metasIndividuais.forEach(metaIndividual => {
            // Determine the colaborador
            const colaboradorId = metaIndividual.colaborador_id || 'unknown';
            const colaboradorNome = metaIndividual.colaborador?.username ||
                metaIndividual.colaborador?.fullName ||
                'Colaborador Desconhecido';

            if (!colaboradorGroups[colaboradorId]) {
                colaboradorGroups[colaboradorId] = {
                    id: colaboradorId,
                    nome: colaboradorNome,
                    metas: [],
                    totalValue: 0,
                    totalRealizado: 0
                };
            }

            // Add meta to colaborador group
            colaboradorGroups[colaboradorId].metas.push(metaIndividual);

            // Parse values for calculations
            const valorMeta = parseBRLStringToNumber(metaIndividual.valor_meta);
            const valorRealizado = parseBRLStringToNumber(metaIndividual.valor_realizado);

            colaboradorGroups[colaboradorId].totalValue += valorMeta;
            colaboradorGroups[colaboradorId].totalRealizado += valorRealizado;
            totalValue += valorMeta;
            totalRealizado += valorRealizado;
        });

        // Create workbook and worksheet
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Metas Individuais');

        // Define columns
        worksheet.columns = [
            { header: 'Colaborador', key: 'colaborador', width: 20 },
            { header: 'Meta', key: 'meta', width: 25 },
            { header: 'Valor Meta', key: 'valorMeta', width: 15 },
            { header: 'Valor Realizado', key: 'valorRealizado', width: 15 },
            { header: 'Percentual', key: 'percentual', width: 15 },
            { header: 'Data Inicial', key: 'dataInicial', width: 15 },
            { header: 'Data Final', key: 'dataFinal', width: 15 },
            { header: 'Desafio %', key: 'desafioPercentual', width: 15 },
            { header: 'Super Meta %', key: 'superMetaPercentual', width: 15 },
            { header: 'Status', key: 'ativo', width: 10 }
        ];

        // Style header row
        worksheet.getRow(1).font = { bold: true };
        worksheet.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFD3D3D3' }
        };

        // Add rows grouped by colaborador
        Object.values(colaboradorGroups).forEach(group => {
            // Format the group totals in BRL format
            const groupTotalMeta = centsToMoneyBRL(Math.round(group.totalValue * 100)); // Convert to cents
            const groupTotalRealizado = centsToMoneyBRL(Math.round(group.totalRealizado * 100)); // Convert to cents

            // Add colaborador header row
            const groupRow = worksheet.addRow({
                colaborador: group.nome,
                valorMeta: groupTotalMeta, // Use BRL formatted value
                valorRealizado: groupTotalRealizado, // Use BRL formatted value
                percentual: group.totalValue > 0
                    ? (group.totalRealizado / group.totalValue * 100).toFixed(2) + '%'
                    : '0%'
            });
            groupRow.font = { bold: true };
            groupRow.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFEEEEEE' }
            };

            // Add colaborador metas
            group.metas.forEach(metaIndividual => {
                worksheet.addRow({
                    colaborador: '',  // Leave blank as the colaborador name is in the header
                    meta: metaIndividual.meta?.nome || 'N/A',
                    valorMeta: metaIndividual.valor_meta, // Already in BRL format
                    valorRealizado: metaIndividual.valor_realizado, // Already in BRL format
                    percentual: calculatePercentageFromBrazilianFormat(metaIndividual.valor_meta, metaIndividual.valor_realizado),
                    dataInicial: formatDate(metaIndividual.data_inicial),
                    dataFinal: formatDate(metaIndividual.data_final),
                    desafioPercentual: metaIndividual.desafio_percentual ? `${metaIndividual.desafio_percentual}%` : 'N/A',
                    superMetaPercentual: metaIndividual.super_meta_percentual ? `${metaIndividual.super_meta_percentual}%` : 'N/A',
                    ativo: metaIndividual.ativo ? 'Ativo' : 'Inativo'
                });
            });

            // Add empty row after each colaborador group
            worksheet.addRow({});
        });

        // Format the grand total in BRL format
        const grandTotalMeta = centsToMoneyBRL(Math.round(totalValue * 100)); // Convert to cents
        const grandTotalRealizado = centsToMoneyBRL(Math.round(totalRealizado * 100)); // Convert to cents

        // Add grand total row
        const totalRow = worksheet.addRow({
            colaborador: 'TOTAL GERAL',
            valorMeta: grandTotalMeta, // Use BRL formatted value
            valorRealizado: grandTotalRealizado, // Use BRL formatted value
            percentual: totalValue > 0
                ? (totalRealizado / totalValue * 100).toFixed(2) + '%'
                : '0%'
        });
        totalRow.font = { bold: true };
        totalRow.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFD3D3D3' }
        };

        // Set filename
        const filename = `metas_individuais_${new Date().toISOString().split('T')[0]}.xlsx`;
        const tempDir = ensureTempDirExists();
        const filepath = path.join(tempDir, filename);

        // Write file
        await workbook.xlsx.writeFile(filepath);
        console.log('Excel file written to', filepath);

        return { filepath, filename };
    } catch (error) {
        console.error('Error generating Excel file:', error);
        throw new Error(`Failed to generate Excel file: ${error.message}`);
    }
};

// PDF export service for Metas Individuais
export const generateMetasIndividuaisPDF = async (metasIndividuais, dateRange = {}) => {
    // Group data by colaborador
    const colaboradorGroups = {};
    let totalValue = 0;
    let totalRealizado = 0;
    let totalRecords = 0;

    // Process metas individuais data
    metasIndividuais.forEach(metaIndividual => {
        // Determine the colaborador
        const colaboradorId = metaIndividual.colaborador_id || 'unknown';
        const colaboradorNome = metaIndividual.colaborador?.username ||
            metaIndividual.colaborador?.fullName ||
            'Colaborador Desconhecido';

        if (!colaboradorGroups[colaboradorId]) {
            colaboradorGroups[colaboradorId] = {
                id: colaboradorId,
                nome: colaboradorNome,
                metas: [],
                totalValue: 0,
                totalRealizado: 0
            };
        }

        // Add meta to colaborador group
        colaboradorGroups[colaboradorId].metas.push(metaIndividual);

        // Parse values for calculations
        const valorMeta = parseBRLStringToNumber(metaIndividual.valor_meta);
        const valorRealizado = parseBRLStringToNumber(metaIndividual.valor_realizado);

        colaboradorGroups[colaboradorId].totalValue += valorMeta;
        colaboradorGroups[colaboradorId].totalRealizado += valorRealizado;
        totalValue += valorMeta;
        totalRealizado += valorRealizado;
        totalRecords++;
    });

    // Set filename
    const filename = `metas_individuais_${new Date().toISOString().split('T')[0]}.pdf`;
    const tempDir = ensureTempDirExists();
    const filepath = path.join(tempDir, filename);

    // Create a PDF document
    const doc = new PDFDocument({ margin: 30, size: 'A4', layout: 'landscape' });
    const stream = fs.createWriteStream(filepath);
    doc.pipe(stream);

    // Add title
    doc.fontSize(18).text('Relatório de Metas Individuais', { align: 'center' });
    doc.moveDown();

    // Add date range if provided
    if (dateRange.startDate && dateRange.endDate) {
        doc.fontSize(12).text(`Período: ${formatDate(dateRange.startDate)} a ${formatDate(dateRange.endDate)}`, { align: 'center' });
        doc.moveDown();
    }

    // Add summary table
    const summaryTableData = {
        title: "Resumo por Colaborador",
        headers: [
            { label: "Colaborador", property: 'colaborador', width: 150 },
            { label: "Metas", property: 'metas', width: 60 },
            { label: "Valor Meta", property: 'valorMeta', width: 100 },
            { label: "Valor Realizado", property: 'valorRealizado', width: 100 },
            { label: "Percentual", property: 'percentual', width: 80 }
        ],
        datas: Object.values(colaboradorGroups).map(group => ({
            colaborador: group.nome,
            metas: group.metas.length.toString(),
            valorMeta: centsToMoneyBRL(Math.round(group.totalValue * 100)), // Format group total meta
            valorRealizado: centsToMoneyBRL(Math.round(group.totalRealizado * 100)), // Format group total realizado
            percentual: group.totalValue > 0
                ? (group.totalRealizado / group.totalValue * 100).toFixed(2) + '%'
                : '0%'
        }))
    };

    // Add grand total row
    summaryTableData.datas.push({
        colaborador: 'TOTAL GERAL',
        metas: totalRecords.toString(),
        valorMeta: centsToMoneyBRL(Math.round(totalValue * 100)), // Format grand total meta
        valorRealizado: centsToMoneyBRL(Math.round(totalRealizado * 100)), // Format grand total realizado
        percentual: totalValue > 0
            ? (totalRealizado / totalValue * 100).toFixed(2) + '%'
            : '0%'
    });

    // Draw summary table
    await doc.table(summaryTableData, {
        prepareHeader: () => doc.font('Helvetica-Bold').fontSize(10),
        prepareRow: (row, indexColumn, indexRow, rectRow) => {
            doc.font('Helvetica').fontSize(10);
            if (indexRow === summaryTableData.datas.length - 1) {
                doc.font('Helvetica-Bold');
            }
            return doc;
        }
    });

    doc.moveDown();

    // For each colaborador, create a detailed table
    for (const group of Object.values(colaboradorGroups)) {
        // Add page break if not the first colaborador
        if (group !== Object.values(colaboradorGroups)[0]) {
            doc.addPage();
        } else {
            doc.moveDown();
        }

        // Add colaborador title
        doc.fontSize(14).text(`Colaborador: ${group.nome}`, { align: 'left' });
        doc.moveDown();

        // Prepare table data
        const tableData = {
            title: `Metas Individuais - ${group.nome}`,
            headers: [
                { label: "Meta", property: 'meta', width: 100 },
                { label: "Valor Meta", property: 'valorMeta', width: 80 },
                { label: "Valor Realizado", property: 'valorRealizado', width: 80 },
                { label: "Percentual", property: 'percentual', width: 70 },
                { label: "Período", property: 'periodo', width: 120 },
                { label: "Desafio", property: 'desafio', width: 60 },
                { label: "Super Meta", property: 'superMeta', width: 60 }
            ],
            datas: group.metas.map(metaIndividual => ({
                meta: metaIndividual.meta?.nome || 'N/A',
                valorMeta: metaIndividual.valor_meta, // Already in BRL format
                valorRealizado: metaIndividual.valor_realizado, // Already in BRL format
                percentual: calculatePercentageFromBrazilianFormat(metaIndividual.valor_meta, metaIndividual.valor_realizado),
                periodo: `${formatDate(metaIndividual.data_inicial)} a ${formatDate(metaIndividual.data_final)}`,
                desafio: metaIndividual.desafio_percentual ? `${metaIndividual.desafio_percentual}%` : 'N/A',
                superMeta: metaIndividual.super_meta_percentual ? `${metaIndividual.super_meta_percentual}%` : 'N/A'
            }))
        };

        // Add total row
        tableData.datas.push({
            meta: 'TOTAL',
            valorMeta: centsToMoneyBRL(Math.round(group.totalValue * 100)), // Format group total meta
            valorRealizado: centsToMoneyBRL(Math.round(group.totalRealizado * 100)), // Format group total realizado
            percentual: group.totalValue > 0
                ? (group.totalRealizado / group.totalValue * 100).toFixed(2) + '%'
                : '0%',
            periodo: '',
            desafio: '',
            superMeta: ''
        });

        // Draw table
        await doc.table(tableData, {
            prepareHeader: () => doc.font('Helvetica-Bold').fontSize(8),
            prepareRow: (row, indexColumn, indexRow, rectRow) => {
                doc.font('Helvetica').fontSize(8);
                if (indexRow === tableData.datas.length - 1) {
                    doc.font('Helvetica-Bold');
                }
                return doc;
            }
        });
    }

    // Finalize PDF
    doc.end();

    // Return a promise that resolves when the stream is finished
    return new Promise((resolve, reject) => {
        stream.on('finish', () => {
            resolve({ filepath, filename });
        });
        stream.on('error', reject);
    });
};

// Excel export service for Campanhas
export const generateCampanhasExcel = async (campanhas) => {
    // Group data by store (using the loja_campanha relationship)
    const storeGroups = {};

    // First, create a mapping of all lojas that have campaigns
    campanhas.forEach(campanha => {
        if (campanha.loja_campanha && campanha.loja_campanha.length > 0) {
            campanha.loja_campanha.forEach(lojaCampanha => {
                const lojaId = lojaCampanha.loja_id;
                const lojaNome = lojaCampanha.loja?.nome || 'Loja Desconhecida';

                if (!storeGroups[lojaId]) {
                    storeGroups[lojaId] = {
                        id: lojaId,
                        nome: lojaNome,
                        campanhas: []
                    };
                }

                // Add this campaign to the store's list
                if (!storeGroups[lojaId].campanhas.some(c => c.id === campanha.id)) {
                    storeGroups[lojaId].campanhas.push(campanha);
                }
            });
        } else {
            // For campaigns not associated with any store, put them in a special group
            if (!storeGroups['unknown']) {
                storeGroups['unknown'] = {
                    id: 'unknown',
                    nome: 'Campanhas Sem Loja',
                    campanhas: []
                };
            }
            storeGroups['unknown'].campanhas.push(campanha);
        }
    });

    // Create workbook and worksheet
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Campanhas');

    // Define columns
    worksheet.columns = [
        { header: 'Loja', key: 'loja', width: 20 },
        { header: 'Nome', key: 'nome', width: 25 },
        { header: 'Descrição', key: 'descricao', width: 30 },
        { header: 'Data Inicial', key: 'dataInicial', width: 15 },
        { header: 'Data Final', key: 'dataFinal', width: 15 },
        { header: 'Status', key: 'ativo', width: 10 }
    ];

    // Style header row
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD3D3D3' }
    };

    // Add rows grouped by store
    Object.values(storeGroups).forEach(store => {
        // Add store header row
        const storeRow = worksheet.addRow({
            loja: store.nome,
            nome: `Total: ${store.campanhas.length} campanhas`
        });
        storeRow.font = { bold: true };
        storeRow.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFEEEEEE' }
        };

        // Add store campanhas
        store.campanhas.forEach(campanha => {
            worksheet.addRow({
                loja: '',  // Leave blank as the store name is in the header
                nome: campanha.nome || '',
                descricao: campanha.descricao || '',
                dataInicial: formatDate(campanha.data_inicial),
                dataFinal: formatDate(campanha.data_final),
                ativo: campanha.ativo ? 'Ativo' : 'Inativo'
            });
        });

        // Add empty row after each store group
        worksheet.addRow({});
    });

    // Set filename
    const filename = `campanhas_${new Date().toISOString().split('T')[0]}.xlsx`;
    const tempDir = ensureTempDirExists();
    const filepath = path.join(tempDir, filename);

    // Write file
    await workbook.xlsx.writeFile(filepath);

    return { filepath, filename };
};
// PDF export service for Campanhas
export const generateCampanhasPDF = async (campanhas) => {
    // Set filename
    const filename = `campanhas_${new Date().toISOString().split('T')[0]}.pdf`;
    const tempDir = ensureTempDirExists();
    const filepath = path.join(tempDir, filename);

    // Create a PDF document
    const doc = new PDFDocument({ margin: 30, size: 'A4', layout: 'landscape' });
    const stream = fs.createWriteStream(filepath);
    doc.pipe(stream);

    // Add title
    doc.fontSize(18).text('Relatório de Campanhas', { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).text(`Data de Geração: ${formatDate(new Date())}`, { align: 'center' });
    doc.moveDown();

    // Group data by store (using the loja_campanha relationship)
    const storeGroups = {};

    // First, create a mapping of all lojas that have campaigns
    campanhas.forEach(campanha => {
        if (campanha.loja_campanha && campanha.loja_campanha.length > 0) {
            campanha.loja_campanha.forEach(lojaCampanha => {
                const lojaId = lojaCampanha.loja_id;
                const lojaNome = lojaCampanha.loja?.nome || 'Loja Desconhecida';

                if (!storeGroups[lojaId]) {
                    storeGroups[lojaId] = {
                        id: lojaId,
                        nome: lojaNome,
                        campanhas: []
                    };
                }

                // Add this campaign to the store's list
                if (!storeGroups[lojaId].campanhas.some(c => c.id === campanha.id)) {
                    storeGroups[lojaId].campanhas.push(campanha);
                }
            });
        } else {
            // For campaigns not associated with any store, put them in a special group
            if (!storeGroups['unknown']) {
                storeGroups['unknown'] = {
                    id: 'unknown',
                    nome: 'Campanhas Sem Loja',
                    campanhas: []
                };
            }
            storeGroups['unknown'].campanhas.push(campanha);
        }
    });

    // Process each store group
    for (const storeId in storeGroups) {
        const store = storeGroups[storeId];

        // Add store header
        doc.fontSize(14).fillColor('black').text(store.nome);
        doc.fontSize(10).fillColor('gray').text(`Total: ${store.campanhas.length} campanhas`);
        doc.moveDown(0.5);

        // Prepare table data for this store
        const tableData = {
            headers: [
                { label: "Nome", property: 'nome', width: 120 },
                { label: "Descrição", property: 'descricao', width: 150 },
                { label: "Data Inicial", property: 'dataInicial', width: 80 },
                { label: "Data Final", property: 'dataFinal', width: 80 },
                { label: "Status", property: 'ativo', width: 50 }
            ],
            datas: store.campanhas.map(campanha => ({
                nome: campanha.nome || '',
                descricao: campanha.descricao || '',
                dataInicial: formatDate(campanha.data_inicial),
                dataFinal: formatDate(campanha.data_final),
                ativo: campanha.ativo ? 'Ativo' : 'Inativo'
            }))
        };

        // Draw table for this store
        await doc.table(tableData, {
            prepareHeader: () => doc.font('Helvetica-Bold').fontSize(8),
            prepareRow: (row, indexColumn, indexRow, rectRow) => {
                doc.font('Helvetica').fontSize(8);
                return doc;
            }
        });

        // Add space after each store
        doc.moveDown();
    }

    // Add summary
    doc.moveDown();
    doc.fontSize(12).font('Helvetica-Bold').text(`Total de Campanhas: ${campanhas.length}`);
    doc.fontSize(10).font('Helvetica').text(`Total de Lojas com Campanhas: ${Object.keys(storeGroups).length}`);

    // Finalize PDF
    doc.end();

    // Return a promise that resolves when the stream is finished
    return new Promise((resolve, reject) => {
        stream.on('finish', () => {
            resolve({ filepath, filename });
        });
        stream.on('error', reject);
    });
};
// Excel export service for Lojas
export const generateLojasExcel = async (lojas) => {
    // Create workbook and worksheet
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Lojas');

    // Define columns
    worksheet.columns = [
        { header: 'Nome', key: 'nome', width: 25 },
        { header: 'Endereço', key: 'endereco', width: 30 },
        { header: 'Cidade', key: 'cidade', width: 20 },
        { header: 'Estado', key: 'estado', width: 10 },
        { header: 'CEP', key: 'cep', width: 15 },
        { header: 'Telefone', key: 'telefone', width: 15 },
        { header: 'Email', key: 'email', width: 25 },
        { header: 'Funcionários', key: 'funcionarios', width: 20 },
        { header: 'Campanhas', key: 'campanhas', width: 30 },
        { header: 'Status', key: 'ativo', width: 10 }
    ];

    // Style header row
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD3D3D3' }
    };

    // Add rows
    lojas.forEach(loja => {
        // Get funcionarios count
        const funcionariosCount = loja.funcionarios ? loja.funcionarios.length : 0;

        // Get campanhas names
        const campanhasNames = loja.loja_campanha
            ? loja.loja_campanha.map(lc => lc.campanha?.nome || 'N/A').join(', ')
            : 'N/A';

        worksheet.addRow({
            nome: loja.nome || '',
            endereco: loja.endereco || '',
            cidade: loja.cidade || '',
            estado: loja.estado || '',
            cep: loja.cep || '',
            telefone: loja.telefone || '',
            email: loja.email || '',
            funcionarios: funcionariosCount.toString(),
            campanhas: campanhasNames,
            ativo: loja.ativo ? 'Ativo' : 'Inativo'
        });
    });

    // Set filename
    const filename = `lojas_${new Date().toISOString().split('T')[0]}.xlsx`;
    const tempDir = ensureTempDirExists();
    const filepath = path.join(tempDir, filename);

    // Write file
    await workbook.xlsx.writeFile(filepath);

    return { filepath, filename };
};

export const generateLojasPDF = async (lojas) => {
    // Set filename
    const filename = `lojas_${new Date().toISOString().split('T')[0]}.pdf`;
    const tempDir = ensureTempDirExists();
    const filepath = path.join(tempDir, filename);

    // Create a PDF document
    const doc = new PDFDocument({ margin: 30, size: 'A4', layout: 'landscape' });
    const stream = fs.createWriteStream(filepath);
    doc.pipe(stream);

    // Add title
    doc.fontSize(18).text('Relatório de Lojas', { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).text(`Data de Geração: ${formatDate(new Date())}`, { align: 'center' });
    doc.moveDown();

    // Prepare table data
    const tableData = {
        title: "Lojas",
        headers: [
            { label: "Nome", property: 'nome', width: 100 },
            { label: "Endereço", property: 'endereco', width: 150 },
            { label: "Cidade", property: 'cidade', width: 80 },
            { label: "Estado", property: 'estado', width: 50 },
            { label: "Funcionários", property: 'funcionarios', width: 50 },
            { label: "Campanhas", property: 'campanhas', width: 50 }
        ],
        datas: lojas.map(loja => ({
            nome: loja.nome || '',
            endereco: loja.endereco || '',
            cidade: loja.cidade || '',
            estado: loja.estado || '',
            funcionarios: loja.funcionarios?.length || 0,
            campanhas: loja.loja_campanha?.length || 0
        }))
    };

    // Draw table
    await doc.table(tableData, {
        prepareHeader: () => doc.font('Helvetica-Bold').fontSize(8),
        prepareRow: (row, indexColumn, indexRow, rectRow) => {
            doc.font('Helvetica').fontSize(8);
            return doc;
        }
    });

    // Add detailed information for each store
    doc.addPage();

    for (const loja of lojas) {
        doc.fontSize(14).fillColor('black').text(loja.nome);
        doc.moveDown(0.5);

        // Store details
        doc.fontSize(10).fillColor('black');
        doc.text(`Endereço: ${loja.endereco || 'N/A'}`);
        doc.text(`Cidade: ${loja.cidade || 'N/A'}, ${loja.estado || 'N/A'}`);
        doc.text(`Telefone: ${loja.telefone || 'N/A'}`);
        doc.text(`Funcionários: ${loja.funcionarios?.length || 0}`);
        doc.text(`Campanhas Ativas: ${loja.loja_campanha?.filter(lc => lc.campanha?.ativo).length || 0}`);
        doc.moveDown();

        // List funcionários if any
        if (loja.funcionarios && loja.funcionarios.length > 0) {
            doc.fontSize(10).fillColor('black').text('Funcionários:');
            const funcionariosTable = {
                headers: [
                    { label: "Nome", property: 'nome', width: 150 },
                    { label: "Username", property: 'username', width: 100 },
                    { label: "Email", property: 'email', width: 150 }
                ],
                datas: loja.funcionarios.map(func => ({
                    nome: func.fullName || func.display_name || '',
                    username: func.username || '',
                    email: func.email || ''
                }))
            };

            await doc.table(funcionariosTable, {
                prepareHeader: () => doc.font('Helvetica-Bold').fontSize(8),
                prepareRow: (row, indexColumn, indexRow, rectRow) => {
                    doc.font('Helvetica').fontSize(8);
                    return doc;
                }
            });
        }

        // List campanhas if any
        if (loja.loja_campanha && loja.loja_campanha.length > 0) {
            doc.moveDown();
            doc.fontSize(10).fillColor('black').text('Campanhas:');
            const campanhasTable = {
                headers: [
                    { label: "Nome", property: 'nome', width: 150 },
                    { label: "Data Inicial", property: 'dataInicial', width: 80 },
                    { label: "Data Final", property: 'dataFinal', width: 80 },
                    { label: "Status", property: 'ativo', width: 50 }
                ],
                datas: loja.loja_campanha.map(lc => ({
                    nome: lc.campanha?.nome || '',
                    dataInicial: formatDate(lc.campanha?.data_inicial),
                    dataFinal: formatDate(lc.campanha?.data_final),
                    ativo: lc.campanha?.ativo ? 'Ativo' : 'Inativo'
                }))
            };

            await doc.table(campanhasTable, {
                prepareHeader: () => doc.font('Helvetica-Bold').fontSize(8),
                prepareRow: (row, indexColumn, indexRow, rectRow) => {
                    doc.font('Helvetica').fontSize(8);
                    return doc;
                }
            });
        }

        // Add page break between stores unless it's the last one
        if (loja !== lojas[lojas.length - 1]) {
            doc.addPage();
        }
    }

    // Finalize PDF
    doc.end();

    // Return a promise that resolves when the stream is finished
    return new Promise((resolve, reject) => {
        stream.on('finish', () => {
            resolve({ filepath, filename });
        });
        stream.on('error', reject);
    });
};
// Excel export service for Usuarios
export const generateUsuariosExcel = async (usuarios, options = {}) => {
    const { groupByStore = false, lojaId = null } = options;

    // Filter by specific store if provided
    const filteredUsers = lojaId
        ? usuarios.filter(user => user.loja_padrao_id === lojaId)
        : usuarios;

    // Create workbook and worksheet
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Usuários');

    // Define columns - removed ID, profile_img, created_at, updated_at
    worksheet.columns = [
        { header: 'Username', key: 'username', width: 20 },
        { header: 'Nome Completo', key: 'fullName', width: 25 },
        { header: 'Nome de Exibição', key: 'displayName', width: 25 },
        { header: 'Email', key: 'email', width: 25 },
        { header: 'Status', key: 'ativo', width: 10 },
    ];

    // Style header row
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD3D3D3' }
    };

    if (groupByStore) {
        // Group users by store
        const storeGroups = {};

        // Group users by store
        filteredUsers.forEach(user => {
            const lojaId = user.loja_padrao_id || 'unknown';
            const lojaNome = user.lojaPadrao?.nome || 'Sem Loja';

            if (!storeGroups[lojaId]) {
                storeGroups[lojaId] = {
                    id: lojaId,
                    nome: lojaNome,
                    users: []
                };
            }

            storeGroups[lojaId].users.push(user);
        });

        // Add rows grouped by store
        Object.values(storeGroups).forEach(store => {
            // Add store header row
            const storeRow = worksheet.addRow({
                fullName: store.nome,
                username: `Total: ${store.users.length} usuários`
            });
            storeRow.font = { bold: true };
            storeRow.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFEEEEEE' }
            };

            // Add users for this store
            store.users.forEach(user => {
                // Get permissions as string
                const permissoes = user.permissoes
                    ? user.permissoes.map(p => p.nome || p.name).join(', ')
                    : 'N/A';

                worksheet.addRow({
                    username: user.username || '',
                    fullName: user.fullName || '',
                    displayName: user.display_name || '',
                    email: user.email || '',
                    ativo: user.ativo ? 'Ativo' : 'Inativo',
                });
            });

            // Add empty row after each store group
            worksheet.addRow({});
        });

        // Add grand total row
        const totalRow = worksheet.addRow({
            fullName: 'TOTAL GERAL',
            username: `${filteredUsers.length} usuários`
        });
        totalRow.font = { bold: true };
        totalRow.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFD3D3D3' }
        };
    } else {
        // Sort users alphabetically by fullName
        const sortedUsers = [...filteredUsers].sort((a, b) => {
            const nameA = a.fullName || a.username || '';
            const nameB = b.fullName || b.username || '';
            return nameA.localeCompare(nameB);
        });

        // Add rows for all users in alphabetical order
        sortedUsers.forEach(user => {
            // Get permissions as string
            const permissoes = user.permissoes
                ? user.permissoes.map(p => p.nome || p.name).join(', ')
                : 'N/A';

            worksheet.addRow({
                fullName: user.fullName || '',
                displayName: user.display_name || '',
                username: user.username || '',
                email: user.email || '',
                lojaPadrao: user.lojaPadrao?.nome || 'N/A', // Using loja name instead of ID
                permissoes: permissoes,
                ativo: user.ativo ? 'Ativo' : 'Inativo',
                ultimoAcesso: formatDate(user.ultimo_acesso)
            });
        });

        // Add summary at the bottom
        worksheet.addRow({});
        const summaryRow = worksheet.addRow({
            fullName: `Total de Usuários: ${filteredUsers.length}`,
            ativo: `Ativos: ${filteredUsers.filter(u => u.ativo).length}`
        });
        summaryRow.font = { bold: true };
    }

    // Set filename
    const filename = `usuarios_${new Date().toISOString().split('T')[0]}.xlsx`;
    const tempDir = ensureTempDirExists();
    const filepath = path.join(tempDir, filename);

    // Write file
    await workbook.xlsx.writeFile(filepath);

    return { filepath, filename };
};
// PDF export service for Usuarios
export const generateUsuariosPDF = async (usuarios, options = {}) => {
    const { groupByStore = false, lojaId = null } = options;

    // Filter by specific store if provided
    const filteredUsers = lojaId
        ? usuarios.filter(user => user.loja_padrao_id === lojaId)
        : usuarios;

    // Set filename
    const filename = `usuarios_${new Date().toISOString().split('T')[0]}.pdf`;
    const tempDir = ensureTempDirExists();
    const filepath = path.join(tempDir, filename);

    // Create a PDF document
    const doc = new PDFDocument({ margin: 30, size: 'A4', layout: 'landscape' });
    const stream = fs.createWriteStream(filepath);
    doc.pipe(stream);

    // Add title
    doc.fontSize(18).text('Relatório de Usuários', { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).text(`Data de Geração: ${formatDate(new Date())}`, { align: 'center' });
    doc.moveDown();

    if (groupByStore) {
        // Group users by store
        const storeGroups = {};
        filteredUsers.forEach(user => {
            const lojaId = user.loja_padrao_id || 'unknown';
            const lojaNome = user.lojaPadrao?.nome || 'Sem Loja';

            if (!storeGroups[lojaId]) {
                storeGroups[lojaId] = {
                    id: lojaId,
                    nome: lojaNome,
                    users: []
                };
            }

            storeGroups[lojaId].users.push(user);
        });

        // Add summary table
        const summaryTableData = {
            title: "Resumo por Loja",
            headers: [
                { label: "Loja", property: 'loja', width: 150 },
                { label: "Usuários", property: 'usuarios', width: 80 },
                { label: "Ativos", property: 'ativos', width: 80 }
            ],
            datas: Object.values(storeGroups).map(store => ({
                loja: store.nome,
                usuarios: store.users.length.toString(),
                ativos: store.users.filter(u => u.ativo).length.toString()
            }))
        };

        // Add grand total row
        summaryTableData.datas.push({
            loja: 'TOTAL GERAL',
            usuarios: filteredUsers.length.toString(),
            ativos: filteredUsers.filter(u => u.ativo).length.toString()
        });

        // Draw summary table
        await doc.table(summaryTableData, {
            prepareHeader: () => doc.font('Helvetica-Bold').fontSize(10),
            prepareRow: (row, indexColumn, indexRow, rectRow) => {
                doc.font('Helvetica').fontSize(10);
                if (indexRow === summaryTableData.datas.length - 1) {
                    doc.font('Helvetica-Bold');
                }
                return doc;
            }
        });

        doc.moveDown();

        // For each store, create a detailed table
        for (const store of Object.values(storeGroups)) {
            // Add page break if not the first store
            if (store !== Object.values(storeGroups)[0]) {
                doc.addPage();
            } else {
                doc.moveDown();
            }

            // Add store title
            doc.fontSize(14).text(`Loja: ${store.nome}`, { align: 'left' });
            doc.moveDown();

            // Prepare table data - removed ID, profile_img, created_at, updated_at
            const tableData = {
                title: `Usuários - ${store.nome}`,
                headers: [
                    { label: "Username", property: 'username', width: 80 },
                    { label: "Nome Completo", property: 'nome', width: 100 },
                    { label: "Email", property: 'email', width: 100 },
                    { label: "Status", property: 'ativo', width: 50 }
                ],
                datas: store.users.map(user => ({
                    nome: user.fullName || user.display_name || '',
                    username: user.username || '',
                    email: user.email || '',
                    permissoes: (user.permissoes || []).map(p => p.nome || p.name).join(', '),
                    ativo: user.ativo ? 'Ativo' : 'Inativo'
                }))
            };

            // Draw table
            await doc.table(tableData, {
                prepareHeader: () => doc.font('Helvetica-Bold').fontSize(8),
                prepareRow: (row, indexColumn, indexRow, rectRow) => {
                    doc.font('Helvetica').fontSize(8);
                    return doc;
                }
            });
        }
    } else {
        // Sort users alphabetically by fullName
        const sortedUsers = [...filteredUsers].sort((a, b) => {
            const nameA = a.fullName || a.username || '';
            const nameB = b.fullName || b.username || '';
            return nameA.localeCompare(nameB);
        });

        // Prepare table data - removed ID, profile_img, created_at, updated_at
        const tableData = {
            title: "Usuários",
            headers: [
                { label: "Username", property: 'username', width: 80 },
                { label: "Nome Completo", property: 'fullName', width: 100 },
                { label: "Email", property: 'email', width: 100 },
                { label: "Status", property: 'ativo', width: 50 },
            ],
            datas: sortedUsers.map(user => ({
                fullName: user.fullName || '',
                username: user.username || '',
                email: user.email || '',
                lojaPadrao: user.lojaPadrao?.nome || 'N/A', // Using loja name instead of ID
                ativo: user.ativo ? 'Ativo' : 'Inativo',
                ultimoAcesso: formatDate(user.ultimo_acesso)
            }))
        };

        // Draw table
        await doc.table(tableData, {
            prepareHeader: () => doc.font('Helvetica-Bold').fontSize(8),
            prepareRow: (row, indexColumn, indexRow, rectRow) => {
                doc.font('Helvetica').fontSize(8);
                return doc;
            }
        });

        // Add summary
        doc.moveDown();
        doc.fontSize(10).text(`Total de Usuários: ${filteredUsers.length}`, { continued: true });
        doc.text(`    Ativos: ${filteredUsers.filter(u => u.ativo).length}`, { continued: true });
        doc.text(`    Inativos: ${filteredUsers.filter(u => !u.ativo).length}`);
    }

    // Finalize PDF
    doc.end();

    // Return a promise that resolves when the stream is finished
    return new Promise((resolve, reject) => {
        stream.on('finish', () => {
            resolve({ filepath, filename });
        });
        stream.on('error', reject);
    });
};

// Generate Excel file for Registro Caixa Ponto Extra
export const generateRegistroCaixaPontoExtraExcel = async (registros) => {
    // Group data by ponto extra
    const pontoExtraGroups = {};
    let totalValue = 0;

    // Process registros data
    registros.forEach(registro => {
        // Determine the ponto extra
        const pontoExtraId = registro.ponto_extra_id || 'unknown';
        const pontoExtraNome = registro.pontoExtra?.nome || 'Ponto Extra Desconhecido';
        const lojaNome = registro.pontoExtra?.loja?.nome || 'Loja Desconhecida';

        if (!pontoExtraGroups[pontoExtraId]) {
            pontoExtraGroups[pontoExtraId] = {
                id: pontoExtraId,
                nome: pontoExtraNome,
                loja: lojaNome,
                registros: [],
                totalValue: 0
            };
        }

        // Add registro to ponto extra group
        pontoExtraGroups[pontoExtraId].registros.push(registro);

        // Parse value for calculations
        const valorAsNumber = parseBRLStringToNumber(registro.valor);

        pontoExtraGroups[pontoExtraId].totalValue += valorAsNumber;
        totalValue += valorAsNumber;
    });

    // Create workbook and worksheet
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Registros Ponto Extra');

    // Define columns
    worksheet.columns = [
        { header: 'Ponto Extra', key: 'pontoExtra', width: 20 },
        { header: 'Loja', key: 'loja', width: 20 },
        { header: 'Data', key: 'data', width: 15 },
        { header: 'Descrição', key: 'descricao', width: 30 },
        { header: 'Valor', key: 'valor', width: 15 },
        { header: 'Tipo de Pagamento', key: 'tipoPagamento', width: 20 },
        { header: 'Categoria', key: 'categoria', width: 20 },
        { header: 'Usuário', key: 'usuario', width: 20 },
        { header: 'Sistema', key: 'sistema', width: 10 }
    ];

    // Style header row
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD3D3D3' }
    };

    // Add rows grouped by ponto extra
    Object.values(pontoExtraGroups).forEach(group => {
        // Format the group total in BRL format
        const groupTotalValue = centsToMoneyBRL(group.totalValue * 100); // Convert to cents first

        // Add ponto extra header row
        const groupRow = worksheet.addRow({
            pontoExtra: group.nome,
            loja: group.loja,
            valor: groupTotalValue // Use BRL formatted value
        });
        groupRow.font = { bold: true };
        groupRow.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFEEEEEE' }
        };

        // Add ponto extra registros
        group.registros.forEach(registro => {
            worksheet.addRow({
                pontoExtra: '',  // Leave blank as the ponto extra name is in the header
                loja: '',  // Leave blank as the loja name is in the header
                data: formatDate(registro.data),
                descricao: registro.descricao || '',
                valor: registro.valor, // Already in BRL format
                tipoPagamento: registro.tipoPagamento?.descricao || 'N/A',
                categoria: registro.categoriaPagamento?.nome || 'N/A',
                usuario: registro.usuario?.fullName || registro.usuario?.username || 'N/A',
                sistema: registro.sistema ? 'Sim' : 'Não'
            });
        });

        // Add empty row after each ponto extra group
        worksheet.addRow({});
    });

    // Format the grand total in BRL format
    const grandTotalValue = centsToMoneyBRL(totalValue * 100); // Convert to cents first

    // Add grand total row
    const totalRow = worksheet.addRow({
        pontoExtra: 'TOTAL GERAL',
        valor: grandTotalValue // Use BRL formatted value
    });
    totalRow.font = { bold: true };
    totalRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD3D3D3' }
    };

    // Set filename
    const filename = `registros_ponto_extra_${new Date().toISOString().split('T')[0]}.xlsx`;
    const tempDir = ensureTempDirExists();
    const filepath = path.join(tempDir, filename);

    // Write file
    await workbook.xlsx.writeFile(filepath);

    return { filepath, filename };
};

// PDF export service for Registro Caixa Ponto Extra
export const generateRegistroCaixaPontoExtraPDF = async (registros, dateRange = {}) => {
    // Group data by ponto extra
    const pontoExtraGroups = {};
    let totalValue = 0;
    let totalRecords = 0;

    // Process registros data
    registros.forEach(registro => {
        // Determine the ponto extra
        const pontoExtraId = registro.ponto_extra_id || 'unknown';
        const pontoExtraNome = registro.pontoExtra?.nome || 'Ponto Extra Desconhecido';
        const lojaNome = registro.pontoExtra?.loja?.nome || 'Loja Desconhecida';

        if (!pontoExtraGroups[pontoExtraId]) {
            pontoExtraGroups[pontoExtraId] = {
                id: pontoExtraId,
                nome: pontoExtraNome,
                loja: lojaNome,
                registros: [],
                totalValue: 0
            };
        }

        // Add registro to ponto extra group
        pontoExtraGroups[pontoExtraId].registros.push(registro);

        // Parse value for calculations
        const valorAsNumber = parseBRLStringToNumber(registro.valor);

        pontoExtraGroups[pontoExtraId].totalValue += valorAsNumber;
        totalValue += valorAsNumber;
        totalRecords++;
    });

    // Set filename
    const filename = `registros_ponto_extra_${new Date().toISOString().split('T')[0]}.pdf`;
    const tempDir = ensureTempDirExists();
    const filepath = path.join(tempDir, filename);

    // Create a PDF document
    const doc = new PDFDocument({ margin: 30, size: 'A4', layout: 'landscape' });
    const stream = fs.createWriteStream(filepath);
    doc.pipe(stream);

    // Add title
    doc.fontSize(18).text('Registros de Ponto Extra', { align: 'center' });
    doc.moveDown();

    // Add date range if provided
    if (dateRange.startDate && dateRange.endDate) {
        doc.fontSize(12).text(`Período: ${formatDate(dateRange.startDate)} a ${formatDate(dateRange.endDate)}`, { align: 'center' });
        doc.moveDown();
    }

    // Add summary table
    const summaryTableData = {
        title: "Resumo por Ponto Extra",
        headers: [
            { label: "Ponto Extra", property: 'pontoExtra', width: 150 },
            { label: "Loja", property: 'loja', width: 150 },
            { label: "Registros", property: 'registros', width: 80 },
            { label: "Valor Total", property: 'valor', width: 100 }
        ],
        datas: Object.values(pontoExtraGroups).map(group => ({
            pontoExtra: group.nome,
            loja: group.loja,
            registros: group.registros.length.toString(),
            valor: centsToMoneyBRL(group.totalValue * 100) // Format group total
        }))
    };

    // Add grand total row
    summaryTableData.datas.push({
        pontoExtra: 'TOTAL GERAL',
        loja: '',
        registros: totalRecords.toString(),
        valor: centsToMoneyBRL(totalValue * 100) // Format grand total
    });

    // Draw summary table
    await doc.table(summaryTableData, {
        prepareHeader: () => doc.font('Helvetica-Bold').fontSize(10),
        prepareRow: (row, indexColumn, indexRow, rectRow) => {
            doc.font('Helvetica').fontSize(10);
            if (indexRow === summaryTableData.datas.length - 1) {
                doc.font('Helvetica-Bold');
            }
            return doc;
        }
    });

    doc.moveDown();

    // For each ponto extra, create a detailed table
    for (const group of Object.values(pontoExtraGroups)) {
        // Add page break if not the first ponto extra
        if (group !== Object.values(pontoExtraGroups)[0]) {
            doc.addPage();
        } else {
            doc.moveDown();
        }

        // Add ponto extra title
        doc.fontSize(14).text(`Ponto Extra: ${group.nome} (${group.loja})`, { align: 'left' });
        doc.moveDown();

        // Prepare table data
        const tableData = {
            title: `Registros de Ponto Extra - ${group.nome}`,
            headers: [
                { label: "Data", property: 'data', width: 70 },
                { label: "Descrição", property: 'descricao', width: 150 },
                { label: "Valor", property: 'valor', width: 80 },
                { label: "Tipo", property: 'tipoPagamento', width: 100 },
                { label: "Categoria", property: 'categoria', width: 100 },
                { label: "Usuário", property: 'usuario', width: 100 }
            ],
            datas: group.registros.map(registro => ({
                data: formatDate(registro.data),
                descricao: registro.descricao || '',
                valor: registro.valor, // Already in BRL format
                tipoPagamento: registro.tipoPagamento?.descricao || 'N/A',
                categoria: registro.categoriaPagamento?.nome || 'N/A',
                usuario: registro.usuario?.fullName || registro.usuario?.username || 'N/A'
            }))
        };

        // Add total row
        tableData.datas.push({
            data: '',
            descricao: 'TOTAL',
            valor: centsToMoneyBRL(group.totalValue * 100), // Format group total
            tipoPagamento: '',
            categoria: '',
            usuario: ''
        });

        // Draw table
        await doc.table(tableData, {
            prepareHeader: () => doc.font('Helvetica-Bold').fontSize(8),
            prepareRow: (row, indexColumn, indexRow, rectRow) => {
                doc.font('Helvetica').fontSize(8);
                if (indexRow === tableData.datas.length - 1) {
                    doc.font('Helvetica-Bold');
                }
                return doc;
            }
        });
    }

    // Finalize PDF
    doc.end();

    // Return a promise that resolves when the stream is finished
    return new Promise((resolve, reject) => {
        stream.on('finish', () => {
            resolve({ filepath, filename });
        });
        stream.on('error', reject);
    });
};

// Excel export service for Registro Caixa Venda Corporativa
export const generateRegistroCaixaVendaCorporativaExcel = async (registros) => {
    // Group data by venda corporativa
    const vendaCorporativaGroups = {};
    let totalValue = 0;

    // Process registros data
    registros.forEach(registro => {
        // Determine the venda corporativa
        const vendaCorporativaId = registro.venda_corporativa_id || 'unknown';
        const vendaCorporativaNome = registro.vendaCorporativa?.nome || 'Venda Corporativa Desconhecida';
        const lojaNome = registro.vendaCorporativa?.loja?.nome || 'Loja Desconhecida';

        if (!vendaCorporativaGroups[vendaCorporativaId]) {
            vendaCorporativaGroups[vendaCorporativaId] = {
                id: vendaCorporativaId,
                nome: vendaCorporativaNome,
                loja: lojaNome,
                registros: [],
                totalValue: 0
            };
        }

        // Add registro to venda corporativa group
        vendaCorporativaGroups[vendaCorporativaId].registros.push(registro);

        // Parse value for calculations
        const valorAsNumber = parseBRLStringToNumber(registro.valor);

        vendaCorporativaGroups[vendaCorporativaId].totalValue += valorAsNumber;
        totalValue += valorAsNumber;
    });

    // Create workbook and worksheet
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Registros Venda Corporativa');

    // Define columns
    worksheet.columns = [
        { header: 'Venda Corporativa', key: 'vendaCorporativa', width: 25 },
        { header: 'Loja', key: 'loja', width: 20 },
        { header: 'Data', key: 'data', width: 15 },
        { header: 'Descrição', key: 'descricao', width: 30 },
        { header: 'Valor', key: 'valor', width: 15 },
        { header: 'Tipo de Pagamento', key: 'tipoPagamento', width: 20 },
        { header: 'Categoria', key: 'categoria', width: 20 },
        { header: 'Usuário', key: 'usuario', width: 20 },
        { header: 'Sistema', key: 'sistema', width: 10 }
    ];

    // Style header row
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD3D3D3' }
    };

    // Add rows grouped by venda corporativa
    Object.values(vendaCorporativaGroups).forEach(group => {
        // Format the group total in BRL format
        const groupTotalValue = centsToMoneyBRL(group.totalValue * 100); // Convert to cents first

        // Add venda corporativa header row
        const groupRow = worksheet.addRow({
            vendaCorporativa: group.nome,
            loja: group.loja,
            valor: groupTotalValue // Use BRL formatted value
        });
        groupRow.font = { bold: true };
        groupRow.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFEEEEEE' }
        };

        // Add venda corporativa registros
        group.registros.forEach(registro => {
            worksheet.addRow({
                vendaCorporativa: '',  // Leave blank as the venda corporativa name is in the header
                loja: '',  // Leave blank as the loja name is in the header
                data: formatDate(registro.data),
                descricao: registro.descricao || '',
                valor: registro.valor, // Already in BRL format
                tipoPagamento: registro.tipoPagamento?.descricao || 'N/A',
                categoria: registro.categoriaPagamento?.nome || 'N/A',
                usuario: registro.usuario?.fullName || registro.usuario?.username || 'N/A',
                sistema: registro.sistema ? 'Sim' : 'Não'
            });
        });

        // Add empty row after each venda corporativa group
        worksheet.addRow({});
    });

    // Format the grand total in BRL format
    const grandTotalValue = centsToMoneyBRL(totalValue * 100); // Convert to cents first

    // Add grand total row
    const totalRow = worksheet.addRow({
        vendaCorporativa: 'TOTAL GERAL',
        valor: grandTotalValue // Use BRL formatted value
    });
    totalRow.font = { bold: true };
    totalRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD3D3D3' }
    };

    // Set filename
    const filename = `registros_venda_corporativa_${new Date().toISOString().split('T')[0]}.xlsx`;
    const tempDir = ensureTempDirExists();
    const filepath = path.join(tempDir, filename);

    // Write file
    await workbook.xlsx.writeFile(filepath);

    return { filepath, filename };
};

// PDF export service for Registro Caixa Venda Corporativa
export const generateRegistroCaixaVendaCorporativaPDF = async (registros, dateRange = {}) => {
    // Group data by venda corporativa
    const vendaCorporativaGroups = {};
    let totalValue = 0;
    let totalRecords = 0;

    // Process registros data
    registros.forEach(registro => {
        // Determine the venda corporativa
        const vendaCorporativaId = registro.venda_corporativa_id || 'unknown';
        const vendaCorporativaNome = registro.vendaCorporativa?.nome || 'Venda Corporativa Desconhecida';
        const lojaNome = registro.vendaCorporativa?.loja?.nome || 'Loja Desconhecida';

        if (!vendaCorporativaGroups[vendaCorporativaId]) {
            vendaCorporativaGroups[vendaCorporativaId] = {
                id: vendaCorporativaId,
                nome: vendaCorporativaNome,
                loja: lojaNome,
                registros: [],
                totalValue: 0
            };
        }

        // Add registro to venda corporativa group
        vendaCorporativaGroups[vendaCorporativaId].registros.push(registro);

        // Parse value for calculations
        const valorAsNumber = parseBRLStringToNumber(registro.valor);

        vendaCorporativaGroups[vendaCorporativaId].totalValue += valorAsNumber;
        totalValue += valorAsNumber;
        totalRecords++;
    });

    // Set filename
    const filename = `registros_venda_corporativa_${new Date().toISOString().split('T')[0]}.pdf`;
    const tempDir = ensureTempDirExists();
    const filepath = path.join(tempDir, filename);

    // Create a PDF document
    const doc = new PDFDocument({ margin: 30, size: 'A4', layout: 'landscape' });
    const stream = fs.createWriteStream(filepath);
    doc.pipe(stream);

    // Add title
    doc.fontSize(18).text('Registros de Venda Corporativa', { align: 'center' });
    doc.moveDown();

    // Add date range if provided
    if (dateRange.startDate && dateRange.endDate) {
        doc.fontSize(12).text(`Período: ${formatDate(dateRange.startDate)} a ${formatDate(dateRange.endDate)}`, { align: 'center' });
        doc.moveDown();
    }

    // Add summary table
    const summaryTableData = {
        title: "Resumo por Venda Corporativa",
        headers: [
            { label: "Venda Corporativa", property: 'vendaCorporativa', width: 150 },
            { label: "Loja", property: 'loja', width: 150 },
            { label: "Registros", property: 'registros', width: 80 },
            { label: "Valor Total", property: 'valor', width: 100 }
        ],
        datas: Object.values(vendaCorporativaGroups).map(group => ({
            vendaCorporativa: group.nome,
            loja: group.loja,
            registros: group.registros.length.toString(),
            valor: centsToMoneyBRL(group.totalValue * 100) // Format group total
        }))
    };

    // Add grand total row
    summaryTableData.datas.push({
        vendaCorporativa: 'TOTAL GERAL',
        loja: '',
        registros: totalRecords.toString(),
        valor: centsToMoneyBRL(totalValue * 100) // Format grand total
    });

    // Draw summary table
    await doc.table(summaryTableData, {
        prepareHeader: () => doc.font('Helvetica-Bold').fontSize(10),
        prepareRow: (row, indexColumn, indexRow, rectRow) => {
            doc.font('Helvetica').fontSize(10);
            if (indexRow === summaryTableData.datas.length - 1) {
                doc.font('Helvetica-Bold');
            }
            return doc;
        }
    });

    doc.moveDown();

    // For each venda corporativa, create a detailed table
    for (const group of Object.values(vendaCorporativaGroups)) {
        // Add page break if not the first venda corporativa
        if (group !== Object.values(vendaCorporativaGroups)[0]) {
            doc.addPage();
        } else {
            doc.moveDown();
        }

        // Add venda corporativa title
        doc.fontSize(14).text(`Venda Corporativa: ${group.nome} (${group.loja})`, { align: 'left' });
        doc.moveDown();

        // Prepare table data
        const tableData = {
            title: `Registros de Venda Corporativa - ${group.nome}`,
            headers: [
                { label: "Data", property: 'data', width: 70 },
                { label: "Descrição", property: 'descricao', width: 150 },
                { label: "Valor", property: 'valor', width: 80 },
                { label: "Tipo", property: 'tipoPagamento', width: 100 },
                { label: "Categoria", property: 'categoria', width: 100 },
                { label: "Usuário", property: 'usuario', width: 100 }
            ],
            datas: group.registros.map(registro => ({
                data: formatDate(registro.data),
                descricao: registro.descricao || '',
                valor: registro.valor, // Already in BRL format
                tipoPagamento: registro.tipoPagamento?.descricao || 'N/A',
                categoria: registro.categoriaPagamento?.nome || 'N/A',
                usuario: registro.usuario?.fullName || registro.usuario?.username || 'N/A'
            }))
        };

        // Add total row
        tableData.datas.push({
            data: '',
            descricao: 'TOTAL',
            valor: centsToMoneyBRL(group.totalValue * 100), // Format group total
            tipoPagamento: '',
            categoria: '',
            usuario: ''
        });

        // Draw table
        await doc.table(tableData, {
            prepareHeader: () => doc.font('Helvetica-Bold').fontSize(8),
            prepareRow: (row, indexColumn, indexRow, rectRow) => {
                doc.font('Helvetica').fontSize(8);
                if (indexRow === tableData.datas.length - 1) {
                    doc.font('Helvetica-Bold');
                }
                return doc;
            }
        });
    }

    // Finalize PDF
    doc.end();

    // Return a promise that resolves when the stream is finished
    return new Promise((resolve, reject) => {
        stream.on('finish', () => {
            resolve({ filepath, filename });
        });
        stream.on('error', reject);
    });
};




