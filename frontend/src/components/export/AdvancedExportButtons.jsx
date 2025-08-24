import React, { useState, useMemo } from 'react';
import { FaFileExcel, FaFilePdf, FaDownload, FaServer, FaFilter, FaTimes, FaLayerGroup } from 'react-icons/fa';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { toast } from 'react-toastify';
import { useExport } from '../../hooks/useExport';

export default function AdvancedExportButtons({
    data,
    fileName = 'export',
    title = 'Relatório',
    type = 'default', // 'caixa', 'pontoExtra', 'vendaCorporativa', 'campanhas', 'metas', 'metasIndividuais'
    showToast = true,
    disabled = false,
    // For server-side export
    filterParams = {},
    initialServerSide = false,
    // For dropdown options
    showOptions = false,
    // For advanced filters
    lojas = [],
    tiposPagamento = [],
    categoriasPagamento = [],
    pontosExtra = [],
    vendasCorporativas = [],
    // For field exclusion
    excludeFields = ['id', 'created_at', 'updated_at', 'deleted_at'],
    // Button size
    size = 'sm' // 'xs', 'sm', 'md', 'lg'
}) {

    const [useServerSide, setUseServerSide] = useState(initialServerSide);
    const [showFilterDialog, setShowFilterDialog] = useState(false);

    // Filter states
    const [selectedLoja, setSelectedLoja] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [selectedTipo, setSelectedTipo] = useState('');
    const [selectedCategoria, setSelectedCategoria] = useState('');
    const [selectedPontoExtra, setSelectedPontoExtra] = useState('');
    const [selectedVendaCorporativa, setSelectedVendaCorporativa] = useState('');
    const [groupByStore, setGroupByStore] = useState(false);

    // Use useMemo instead of useState + useEffect for filtered lists
    // This avoids the infinite update loop
    const filteredPontosExtra = useMemo(() => {
        if (selectedLoja && pontosExtra?.length > 0) {
            return pontosExtra.filter(pe => pe.loja_id === selectedLoja);
        }
        return pontosExtra || [];
    }, [selectedLoja, pontosExtra]);

    const filteredVendasCorporativas = useMemo(() => {
        if (selectedLoja && vendasCorporativas?.length > 0) {
            return vendasCorporativas.filter(vc => vc.loja_id === selectedLoja);
        }
        return vendasCorporativas || [];
    }, [selectedLoja, vendasCorporativas]);

    // Reset selected values if they're no longer valid after filtering
    const handleLojaChange = (value) => {
        setSelectedLoja(value);

        // Check if current selections are still valid with the new loja
        if (value) {
            // For Ponto Extra
            const validPontosExtra = pontosExtra.filter(pe => pe.loja_id === value);
            if (selectedPontoExtra && !validPontosExtra.some(pe => pe.id === selectedPontoExtra)) {
                setSelectedPontoExtra('');
            }

            // For Venda Corporativa
            const validVendasCorp = vendasCorporativas.filter(vc => vc.loja_id === value);
            if (selectedVendaCorporativa && !validVendasCorp.some(vc => vc.id === selectedVendaCorporativa)) {
                setSelectedVendaCorporativa('');
            }
        }
    };

    const {
        isExporting,
        // Caixa exports
        exportCaixaToExcel,
        exportCaixaToPDF,
        // Ponto Extra exports
        exportPontoExtraToExcel,
        exportPontoExtraToPDF,
        // Venda Corporativa exports
        exportVendaCorporativaToExcel,
        exportVendaCorporativaToPDF,
        // Metas exports
        exportMetasToExcel,
        exportMetasToPDF,
        // Metas Individuais exports
        exportMetasIndividuaisToExcel,
        exportMetasIndividuaisToPDF,
        // Campanhas exports
        exportCampanhasToExcel,
        exportCampanhasToPDF,
        // Lojas exports
        exportLojasToExcel,
        exportLojasToPDF,
        // Usuarios exports
        exportUsuariosToExcel,
        exportUsuariosToPDF
    } = useExport();

    // Format data based on type - client-side
    const formatDataForExport = () => {
        if (!data || data.length === 0) {
            toast.warning('Não há dados para exportar');
            return [];
        }

        // Common formatter for date
        const formatDate = (dateString) => {
            if (!dateString) return 'N/A';
            const date = new Date(dateString);
            return date.toLocaleDateString('pt-BR');
        };

        // Helper function to exclude specified fields
        const excludeSpecifiedFields = (item) => {
            const formattedItem = {};
            Object.keys(item).forEach(key => {
                // Skip excluded fields and nested objects/arrays
                if (!excludeFields.includes(key) && typeof item[key] !== 'object' && !Array.isArray(item[key])) {
                    formattedItem[key] = item[key];
                }
            });
            return formattedItem;
        };

        // Format based on record type
        switch (type) {
            case 'caixa':
                return data.map(item => ({
                    'Data': formatDate(item.data),
                    'Descrição': item.descricao || '',
                    'Valor': item.valor,
                    'Loja': item.loja?.nome || 'N/A',
                    'Tipo de Pagamento': item.tipoPagamento?.descricao || 'N/A',
                    'Categoria': item.categoriaPagamento?.nome || 'N/A',
                    'Usuário': item.usuario?.fullName || item.usuario?.username || 'N/A',
                    'Sistema': item.sistema ? 'Sim' : 'Não'
                }));

            case 'pontoExtra':
                return data.map(item => ({
                    'Data': formatDate(item.data),
                    'Descrição': item.descricao || '',
                    'Valor': item.valor,
                    'Loja': item.pontoExtra?.loja?.nome || 'N/A',
                    'Ponto Extra': item.pontoExtra?.nome || 'N/A',
                    'Tipo de Pagamento': item.tipoPagamento?.descricao || 'N/A',
                    'Categoria': item.categoriaPagamento?.nome || 'N/A',
                    'Usuário': item.usuario?.fullName || item.usuario?.username || 'N/A',
                    'Sistema': item.sistema ? 'Sim' : 'Não'
                }));

            case 'vendaCorporativa':
                return data.map(item => ({
                    'Data': formatDate(item.data),
                    'Descrição': item.descricao || '',
                    'Valor': item.valor,
                    'Loja': item.vendaCorporativa?.loja?.nome || 'N/A',
                    'Venda Corporativa': item.vendaCorporativa?.nome || 'N/A',
                    'Tipo de Pagamento': item.tipoPagamento?.descricao || 'N/A',
                    'Categoria': item.categoriaPagamento?.nome || 'N/A',
                    'Usuário': item.usuario?.fullName || item.usuario?.username || 'N/A',
                    'Sistema': item.sistema ? 'Sim' : 'Não'
                }));

            case 'campanhas':
                return data.map(item => ({
                    'Nome': item.nome || '',
                    'Descrição': item.descricao || '',
                    'Data Início': formatDate(item.data_inicial),
                    'Data Fim': formatDate(item.data_final),
                    'Status': item.ativo ? 'Ativo' : 'Inativo',
                    'Lojas': item.lojaCampanhas?.map(lc => lc.loja?.nome).join(', ') || 'N/A'
                }));

            case 'metas':
                return data.map(item => ({
                    'Nome': item.nome || '',
                    'Valor Meta': item.valor,
                    'Valor Realizado': item.valor_realizado,
                    'Progresso': `${Math.round((item.valor_realizado / item.valor) * 100)}%`,
                    'Desafio': `${item.desafio_percentual || 30}%`,
                    'Super Meta': `${item.super_meta_percentual || 50}%`,
                    'Data Início': formatDate(item.data_inicial),
                    'Data Fim': formatDate(item.data_final),
                    'Loja': item.lojaCampanha?.loja?.nome || 'N/A',
                    'Campanha': item.lojaCampanha?.campanha?.nome || 'N/A',
                    'Status': item.ativo ? 'Ativo' : 'Inativo'
                }));

            case 'metasIndividuais':
                return data.map(item => ({
                    'Meta': item.meta?.nome || 'N/A',
                    'Colaborador': item.colaborador?.username || item.colaborador?.email || 'N/A',
                    'Valor Meta': item.valor_meta,
                    'Valor Realizado': item.valor_realizado,
                    'Progresso': `${Math.round((item.valor_realizado / item.valor_meta) * 100)}%`,
                    'Desafio': `${item.desafio_percentual || 30}%`,
                    'Super Meta': `${item.super_meta_percentual || 50}%`,
                    'Data Início': formatDate(item.data_inicial),
                    'Data Fim': formatDate(item.data_final),
                    'Status': item.ativo ? 'Ativo' : 'Inativo'
                }));

            default:
                // Generic formatter for any data structure
                return data.map(item => excludeSpecifiedFields(item));
        }
    };

    // Get combined filter parameters
    const getCombinedFilterParams = () => {
        const params = {
            ...filterParams,
            lojaId: selectedLoja || undefined,
            startDate: startDate || undefined,
            endDate: endDate || undefined,
            groupByStore: groupByStore || undefined
        };

        // Add type-specific parameters
        if (type === 'caixa' || type === 'pontoExtra' || type === 'vendaCorporativa') {
            params.tipoPagamentoId = selectedTipo || undefined;
            params.categoriaPagamentoId = selectedCategoria || undefined;
        }

        if (type === 'pontoExtra') {
            params.pontoExtraId = selectedPontoExtra || undefined;
        } else if (type === 'vendaCorporativa') {
            params.vendaCorporativaId = selectedVendaCorporativa || undefined;
        }

        return params;
    };

    // Export to Excel - client-side
    const handleExportExcel = async () => {
        if (useServerSide) {
            // Use server-side export with combined filters
            let success = false;
            try {
                const combinedFilters = getCombinedFilterParams();
                console.log('Using combined filters for Excel export:', combinedFilters);

                switch (type) {
                    case 'caixa':
                        success = await exportCaixaToExcel(combinedFilters, `${fileName}.xlsx`);
                        break;
                    case 'pontoExtra':
                        success = await exportPontoExtraToExcel(combinedFilters, `${fileName}.xlsx`);
                        break;
                    case 'vendaCorporativa':
                        success = await exportVendaCorporativaToExcel(combinedFilters, `${fileName}.xlsx`);
                        break;
                    case 'metas':
                        success = await exportMetasToExcel(combinedFilters, `${fileName}.xlsx`);
                        break;
                    case 'metasIndividuais':
                        success = await exportMetasIndividuaisToExcel(combinedFilters, `${fileName}.xlsx`);
                        break;
                    case 'campanhas':
                        success = await exportCampanhasToExcel(combinedFilters, `${fileName}.xlsx`);
                        break;
                    case 'lojas':
                        success = await exportLojasToExcel(combinedFilters, `${fileName}.xlsx`);
                        break;
                    case 'usuarios':
                        success = await exportUsuariosToExcel(combinedFilters, `${fileName}.xlsx`);
                        break;
                    default:
                        toast.error('Tipo de exportação não suportado');
                        return;
                }

                if (success && showToast) {
                    toast.success('Arquivo Excel exportado com sucesso!');
                }
            } catch (error) {
                console.error('Error in server-side Excel export:', error);
                toast.error('Erro ao exportar para Excel');
            }
            return;
        }

        // Client-side export
        try {
            const formattedData = formatDataForExport();
            if (formattedData.length === 0) return;

            const worksheet = XLSX.utils.json_to_sheet(formattedData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Dados');

            // Auto-size columns
            const colWidths = formattedData.reduce((acc, row) => {
                Object.keys(row).forEach(key => {
                    const length = (row[key] || '').toString().length;
                    acc[key] = Math.max(acc[key] || 0, length, key.length);
                });
                return acc;
            }, {});

            worksheet['!cols'] = Object.keys(colWidths).map(key => ({ wch: colWidths[key] + 2 }));

            // Generate Excel file
            XLSX.writeFile(workbook, `${fileName}.xlsx`);

            if (showToast) {
                toast.success('Arquivo Excel exportado com sucesso!');
            }
        } catch (error) {
            console.error('Error exporting to Excel:', error);
            toast.error('Erro ao exportar para Excel');
        }
    };

    // Export to PDF - client-side
    const handleExportPDF = async () => {
        if (useServerSide) {
            // Use server-side export with combined filters
            let success = false;
            try {
                const combinedFilters = getCombinedFilterParams();
                console.log('Using combined filters for PDF export:', combinedFilters);

                switch (type) {
                    case 'caixa':
                        success = await exportCaixaToPDF(combinedFilters, `${fileName}.pdf`);
                        break;
                    case 'pontoExtra':
                        success = await exportPontoExtraToPDF(combinedFilters, `${fileName}.pdf`);
                        break;
                    case 'vendaCorporativa':
                        success = await exportVendaCorporativaToPDF(combinedFilters, `${fileName}.pdf`);
                        break;
                    case 'metas':
                        success = await exportMetasToPDF(combinedFilters, `${fileName}.pdf`);
                        break;
                    case 'metasIndividuais':
                        success = await exportMetasIndividuaisToPDF(combinedFilters, `${fileName}.pdf`);
                        break;
                    case 'campanhas':
                        success = await exportCampanhasToPDF(combinedFilters, `${fileName}.pdf`);
                        break;
                    case 'lojas':
                        success = await exportLojasToPDF(combinedFilters, `${fileName}.pdf`);
                        break;
                    case 'usuarios':
                        success = await exportUsuariosToPDF(combinedFilters, `${fileName}.pdf`);
                        break;
                    default:
                        toast.error('Tipo de exportação não suportado');
                        return;
                }

                if (success && showToast) {
                    toast.success('Arquivo PDF exportado com sucesso!');
                }
            } catch (error) {
                console.error('Error in server-side PDF export:', error);
                toast.error('Erro ao exportar para PDF');
            }
            return;
        }

        // Client-side export
        try {
            const formattedData = formatDataForExport();
            if (formattedData.length === 0) return;

            const doc = new jsPDF('landscape');

            // Add title
            doc.setFontSize(18);
            doc.text(title, 14, 22);

            // Add date
            doc.setFontSize(11);
            doc.text(`Exportado em: ${new Date().toLocaleDateString('pt-BR')}`, 14, 30);

            // Prepare table data
            const headers = Object.keys(formattedData[0]);
            const rows = formattedData.map(item => Object.values(item));

            // Generate table - using autoTable directly
            autoTable(doc, {
                head: [headers],
                body: rows,
                startY: 35,
                styles: { fontSize: 8, cellPadding: 2 },
                headStyles: { fillColor: [66, 66, 66] },
                alternateRowStyles: { fillColor: [240, 240, 240] },
                margin: { top: 35 }
            });

            // Save PDF
            doc.save(`${fileName}.pdf`);

            if (showToast) {
                toast.success('Arquivo PDF exportado com sucesso!');
            }
        } catch (error) {
            console.error('Error exporting to PDF:', error);
            toast.error('Erro ao exportar para PDF');
        }
    };

    // Toggle server-side export
    const toggleServerSide = () => {
        setUseServerSide(!useServerSide);
    };

    // Reset filters
    const resetFilters = () => {
        setSelectedLoja('');
        setStartDate('');
        setEndDate('');
        setSelectedTipo('');
        setSelectedCategoria('');
        setSelectedPontoExtra('');
        setSelectedVendaCorporativa('');
        setGroupByStore(false);
    };

    // Open filter dialog
    const openFilterDialog = () => {
        setShowFilterDialog(true);
    };

    // Close filter dialog
    const closeFilterDialog = () => {
        setShowFilterDialog(false);
    };

    // Apply filters and close dialog
    const applyFilters = () => {
        closeFilterDialog();
        // You could add a toast notification here if you want
        toast.info('Filtros aplicados para exportação');
    };

    // Determine which filter fields to show based on the export type
    const showTipoPagamento = type === 'caixa' || type === 'pontoExtra' || type === 'vendaCorporativa';
    const showCategoriaPagamento = type === 'caixa' || type === 'pontoExtra' || type === 'vendaCorporativa';
    const showPontoExtra = type === 'pontoExtra';
    const showVendaCorporativa = type === 'vendaCorporativa';
    const showGroupByStore = type === 'caixa' || type === 'pontoExtra' || type === 'vendaCorporativa' || type === 'campanhas';

    return (
        <div className="relative">
            {showOptions ? (
                <div className="flex gap-2">
                    <div className="dropdown dropdown-end">
                        <label tabIndex={0} className={`btn btn-${size} btn-outline`}>
                            <FaDownload className="mr-1" />
                            Exportar
                        </label>
                        <ul tabIndex={0} className="dropdown-content menu p-2 shadow bg-base-100 rounded-box w-52">
                            <li><a onClick={handleExportExcel}><FaFileExcel className="text-success" /> Excel</a></li>
                            <li><a onClick={handleExportPDF}><FaFilePdf className="text-error" /> PDF</a></li>
                            <li className="border-t border-gray-200 mt-1 pt-1">
                                <a onClick={toggleServerSide} className={useServerSide ? "bg-base-200" : ""}>
                                    <FaServer className={useServerSide ? "text-primary" : ""} />
                                    Usar servidor
                                    {useServerSide && <span className="badge badge-xs badge-primary ml-1">ON</span>}
                                </a>
                            </li>
                            {useServerSide && (
                                <li>
                                    <a onClick={openFilterDialog}>
                                        <FaFilter />
                                        Filtros avançados
                                    </a>
                                </li>
                            )}
                        </ul>
                    </div>
                </div>
            ) : (
                <div className="flex gap-2">
                    <button
                        onClick={handleExportExcel}
                        className={`btn btn-${size} btn-outline`}
                        disabled={disabled || isExporting}
                        title="Exportar para Excel"
                    >
                        <FaFileExcel className="text-success" />
                        <span className="ml-1 hidden sm:inline">Excel</span>
                    </button>

                    <button
                        onClick={handleExportPDF}
                        className={`btn btn-${size} btn-outline`}
                        disabled={disabled || isExporting}
                        title="Exportar para PDF"
                    >
                        <FaFilePdf className="text-error" />
                        <span className="ml-1 hidden sm:inline">PDF</span>
                    </button>

                    {useServerSide && (
                        <button
                            onClick={openFilterDialog}
                            className={`btn btn-${size} btn-outline`}
                            disabled={disabled || isExporting}
                            title="Filtros Avançados"
                        >
                            <FaFilter />
                        </button>
                    )}
                </div>
            )}

            {/* Filter Dialog Modal - More compact version */}
            {showFilterDialog && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                    <div className="bg-base-100 rounded-lg shadow-xl w-full max-w-md mx-4">
                        {/* Dialog Header */}
                        <div className="flex justify-between items-center p-2 border-b">
                            <h3 className="text-sm font-medium flex items-center">
                                <FaFilter className="mr-2 text-primary" />
                                Filtros para Exportação
                            </h3>
                            <button
                                onClick={closeFilterDialog}
                                className="btn btn-xs btn-ghost"
                            >
                                <FaTimes />
                            </button>
                        </div>

                        {/* Dialog Body */}
                        <div className="p-3">
                            <div className="grid grid-cols-1 gap-2">
                                {/* Date Range */}
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="label py-0 label-text text-xs">Data Inicial</label>
                                        <input
                                            type="date"
                                            className="input input-xs input-bordered w-full"
                                            value={startDate}
                                            onChange={(e) => setStartDate(e.target.value)}
                                        />
                                    </div>
                                    <div>
                                        <label className="label py-0 label-text text-xs">Data Final</label>
                                        <input
                                            type="date"
                                            className="input input-xs input-bordered w-full"
                                            value={endDate}
                                            onChange={(e) => setEndDate(e.target.value)}
                                        />
                                    </div>
                                </div>

                                {/* Loja Selection */}
                                <div>
                                    <label className="label py-0 label-text text-xs">Loja</label>
                                    <select
                                        className="select select-xs select-bordered w-full"
                                        value={selectedLoja}
                                        onChange={(e) => handleLojaChange(e.target.value)}
                                    >
                                        <option value="">Todas as Lojas</option>
                                        {lojas.map(loja => (
                                            <option key={loja.id} value={loja.id}>
                                                {loja.nome}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Tipo Pagamento Selection - Only show for relevant types */}
                                {showTipoPagamento && tiposPagamento?.length > 0 && (
                                    <div>
                                        <label className="label py-0 label-text text-xs">Tipo de Pagamento</label>
                                        <select
                                            className="select select-xs select-bordered w-full"
                                            value={selectedTipo}
                                            onChange={(e) => setSelectedTipo(e.target.value)}
                                        >
                                            <option value="">Todos os Tipos</option>
                                            {tiposPagamento.map(tipo => (
                                                <option key={tipo.id} value={tipo.id}>
                                                    {tipo.descricao}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                {/* Categoria Selection - Only show for relevant types */}
                                {showCategoriaPagamento && categoriasPagamento?.length > 0 && (
                                    <div>
                                        <label className="label py-0 label-text text-xs">Categoria</label>
                                        <select
                                            className="select select-xs select-bordered w-full"
                                            value={selectedCategoria}
                                            onChange={(e) => setSelectedCategoria(e.target.value)}
                                        >
                                            <option value="">Todas as Categorias</option>
                                            {categoriasPagamento.map(categoria => (
                                                <option key={categoria.id} value={categoria.id}>
                                                    {categoria.nome}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                {/* Type-specific selections */}
                                {showPontoExtra && filteredPontosExtra?.length > 0 && (
                                    <div>
                                        <label className="label py-0 label-text text-xs">Ponto Extra</label>
                                        <select
                                            className="select select-xs select-bordered w-full"
                                            value={selectedPontoExtra}
                                            onChange={(e) => setSelectedPontoExtra(e.target.value)}
                                        >
                                            <option value="">Todos os Pontos Extras</option>
                                            {filteredPontosExtra.map(pontoExtra => (
                                                <option key={pontoExtra.id} value={pontoExtra.id}>
                                                    {pontoExtra.nome}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                {showVendaCorporativa && filteredVendasCorporativas?.length > 0 && (
                                    <div>
                                        <label className="label py-0 label-text text-xs">Venda Corporativa</label>
                                        <select
                                            className="select select-xs select-bordered w-full"
                                            value={selectedVendaCorporativa}
                                            onChange={(e) => setSelectedVendaCorporativa(e.target.value)}
                                        >
                                            <option value="">Todas as Vendas Corporativas</option>
                                            {filteredVendasCorporativas.map(vendaCorp => (
                                                <option key={vendaCorp.id} value={vendaCorp.id}>
                                                    {vendaCorp.nome}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                {/* Group By Store Option */}
                                {showGroupByStore && (
                                    <div className="form-control">
                                        <label className="label cursor-pointer justify-start gap-2 py-1">
                                            <input
                                                type="checkbox"
                                                className="checkbox checkbox-xs checkbox-primary"
                                                checked={groupByStore}
                                                onChange={(e) => setGroupByStore(e.target.checked)}
                                            />
                                            <span className="label-text text-xs">Agrupar por Loja</span>
                                        </label>
                                    </div>
                                )}

                                {/* Filter Summary */}
                                <div className="bg-base-200 p-2 rounded-lg mt-1">
                                    <h4 className="text-xs font-medium mb-1">Resumo dos Filtros</h4>
                                    <ul className="text-xs space-y-0.5">
                                        <li className="flex justify-between">
                                            <span className="font-medium">Período:</span>
                                            <span className="text-right">
                                                {startDate && endDate
                                                    ? `${new Date(startDate).toLocaleDateString('pt-BR')} até ${new Date(endDate).toLocaleDateString('pt-BR')}`
                                                    : 'Todo o período'}
                                            </span>
                                        </li>
                                        <li className="flex justify-between">
                                            <span className="font-medium">Loja:</span>
                                            <span className="text-right">
                                                {selectedLoja
                                                    ? lojas.find(l => l.id === selectedLoja)?.nome || selectedLoja
                                                    : 'Todas as lojas'}
                                            </span>
                                        </li>
                                        {showTipoPagamento && (
                                            <li className="flex justify-between">
                                                <span className="font-medium">Tipo de Pagamento:</span>
                                                <span className="text-right">
                                                    {selectedTipo
                                                        ? tiposPagamento.find(t => t.id === selectedTipo)?.descricao || selectedTipo
                                                        : 'Todos os tipos'}
                                                </span>
                                            </li>
                                        )}
                                        {showCategoriaPagamento && (
                                            <li className="flex justify-between">
                                                <span className="font-medium">Categoria:</span>
                                                <span className="text-right">
                                                    {selectedCategoria
                                                        ? categoriasPagamento.find(c => c.id === selectedCategoria)?.nome || selectedCategoria
                                                        : 'Todas as categorias'}
                                                </span>
                                            </li>
                                        )}
                                        {showPontoExtra && (
                                            <li className="flex justify-between">
                                                <span className="font-medium">Ponto Extra:</span>
                                                <span className="text-right">
                                                    {selectedPontoExtra
                                                        ? filteredPontosExtra.find(p => p.id === selectedPontoExtra)?.nome || selectedPontoExtra
                                                        : 'Todos os pontos extras'}
                                                </span>
                                            </li>
                                        )}
                                        {showVendaCorporativa && (
                                            <li className="flex justify-between">
                                                <span className="font-medium">Venda Corporativa:</span>
                                                <span className="text-right">
                                                    {selectedVendaCorporativa
                                                        ? filteredVendasCorporativas.find(v => v.id === selectedVendaCorporativa)?.nome || selectedVendaCorporativa
                                                        : 'Todas as vendas corporativas'}
                                                </span>
                                            </li>
                                        )}
                                        {showGroupByStore && (
                                            <li className="flex justify-between">
                                                <span className="font-medium">Agrupamento:</span>
                                                <span className="text-right">
                                                    {groupByStore ? 'Por loja' : 'Padrão'}
                                                </span>
                                            </li>
                                        )}
                                    </ul>
                                </div>
                            </div>
                        </div>

                        {/* Dialog Footer */}
                        <div className="flex justify-end gap-2 p-2 border-t">
                            <button
                                onClick={resetFilters}
                                className="btn btn-xs btn-ghost"
                            >
                                Limpar
                            </button>
                            <button
                                onClick={closeFilterDialog}
                                className="btn btn-xs btn-ghost"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={applyFilters}
                                className="btn btn-xs btn-primary"
                            >
                                Aplicar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Active Filter Indicator - Show when filters are applied */}
            {useServerSide && (startDate || endDate || selectedLoja || selectedTipo || selectedCategoria ||
                selectedPontoExtra || selectedVendaCorporativa || groupByStore) && (
                    <div className="mt-1 p-1 bg-base-200 rounded-lg text-xs flex items-center justify-between">
                        <div className="flex items-center">
                            <FaFilter className="text-primary mr-1" />
                            <span className="text-xs">
                                {groupByStore ? (
                                    <span className="flex items-center gap-1">
                                        <FaLayerGroup size={10} /> Agrupado por loja
                                    </span>
                                ) : 'Filtros ativos'}
                            </span>
                        </div>
                        <button
                            onClick={openFilterDialog}
                            className="btn btn-xs btn-ghost"
                        >
                            Editar
                        </button>
                    </div>
                )}
        </div>
    );
}


