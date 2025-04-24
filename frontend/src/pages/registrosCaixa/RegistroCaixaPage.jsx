import React, { useState, useCallback, useMemo } from 'react';
import { FaPlus, FaFilter, FaMoneyBill, FaCreditCard, FaWallet, FaCalendarAlt, FaChartLine } from 'react-icons/fa';
import Loading from '../../components/Loading';
import RegistroCaixaModal from '../../components/modal/RegistroCaixaModal';
import { useRegistroCaixa } from '../../hooks/useRegistroCaixa';
import { useLojas } from '../../hooks/useLojas';
import { useTipoPagamento } from '../../hooks/useTipoPagamento';
import { useCategoriaPagamento } from '../../hooks/useCategoriaPagamento';
import { usePermissions } from '../../hooks/usePermissions';
import { calculateDateSummaries, formatCurrency, getDateRangeForFilter } from '../../utils/formattDateCurrency';
import { useDebounce } from '../../hooks/useDebounce';
import { toast } from 'react-toastify';

// Import the components
import DateFilterButtons from '../../components/filters/DateFilterButtons';
import SummaryCards from '../../components/summary/SummaryCards';
import FiltersPanel from '../../components/filters/FiltersPanel';
import CaixaGroupItem from '../../components/caixa/CaixaGroupItem';
import AdvancedExportButtons from '../../components/export/AdvancedExportButtons';

import * as XLSX from 'xlsx';




export default function RegistroCaixaPage() {
    // Custom hooks
    const { user, isAdmin, checkPermission } = usePermissions();
    const {
        registrosCaixa,
        isLoading,
        deleteRegistroCaixa,
        refetchRegistrosCaixa,
        filterRegistrosCaixa,
        filterRegistrosCaixaByDateRange,
        calculateTotal
    } = useRegistroCaixa();
    const { lojas } = useLojas();
    const { tiposPagamento } = useTipoPagamento();
    const { categoriasPagamento } = useCategoriaPagamento();

    // Filters state
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedLoja, setSelectedLoja] = useState('');
    const [selectedTipo, setSelectedTipo] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [dateFilter, setDateFilter] = useState('');
    const [searchInputValue, setSearchInputValue] = useState('');
    const [selectedCategoria, setSelectedCategoria] = useState('');

    // UI state
    const [expandedGroups, setExpandedGroups] = useState({});
    const [expandAll, setExpandAll] = useState(false);
    const [showCapacitySummary, setShowCapacitySummary] = useState(false);
    const [showAdminInsights, setShowAdminInsights] = useState(false);

    // Modal states
    const [modalOpen, setModalOpen] = useState(false);
    const [modalData, setModalData] = useState(null);

    /////DELETER
    const SimpleExportButton = ({ data }) => {
        const handleExport = () => {
            // Format data
            const formattedData = data.map(item => ({
                'Data': new Date(item.data).toLocaleDateString('pt-BR'),
                'Descrição': item.descricao || '',
                'Valor': item.valor
            }));

            // Create worksheet
            const worksheet = XLSX.utils.json_to_sheet(formattedData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Dados');

            // Generate file
            XLSX.writeFile(workbook, 'simple_export.xlsx');

            toast.success('Arquivo exportado com sucesso!');
        };

        return (
            <button
                onClick={handleExport}
                className="btn btn-sm btn-primary"
            >
                Export Simples
            </button>
        );
    };

    // Handle date filter changes
    const handleDateFilterChange = useCallback((filter) => {
        setDateFilter(filter);
        const { startDate: newStartDate, endDate: newEndDate } = getDateRangeForFilter(filter);
        setStartDate(newStartDate);
        setEndDate(newEndDate);
    }, []);

    // Debounced search
    const debouncedSearch = useDebounce((value) => {
        setSearchQuery(value);
    }, 300);

    const handleSearchChange = (value) => {
        setSearchInputValue(value);
        debouncedSearch(value);
    };

    // Group data by date and loja
    const groupedData = useMemo(() => {
        if (!registrosCaixa) return [];

        // Start with all records
        let filtered = [...registrosCaixa];

        // Apply search filter if provided
        if (searchQuery.trim()) {
            filtered = filterRegistrosCaixa(searchQuery);
        }

        // Apply date filter ONLY if both dates are provided
        if (startDate && endDate) {
            filtered = filterRegistrosCaixaByDateRange(filtered, startDate, endDate);
        }

        // Apply loja filter if selected
        if (selectedLoja) {
            filtered = filtered.filter(registro =>
                registro.loja_id === selectedLoja || registro.loja?.id === selectedLoja
            );
        }

        // Apply tipo filter if selected
        if (selectedTipo) {
            filtered = filtered.filter(registro =>
                registro.tipo_pagamento_id === selectedTipo ||
                registro.tipoPagamento?.id === selectedTipo
            );
        }

        if (selectedCategoria) {
            filtered = filtered.filter(registro =>
                registro.categoria_pagamento_id === selectedCategoria ||
                registro.categoriaPagamento?.id === selectedCategoria
            );
        }

        // Group by date and loja
        const grouped = filtered.reduce((acc, registro) => {
            // Extract just the date part from the ISO string
            const datePart = registro.data.split('T')[0];

            // Create a date object with noon time to avoid timezone issues
            const dateObj = new Date(`${datePart}T12:00:00`);

            // Format the date for display using the browser's locale
            const date = dateObj.toLocaleDateString('pt-BR');

            const lojaId = registro.loja_id || registro.loja?.id;
            const lojaNome = registro.loja?.nome || 'Loja Desconhecida';
            const key = `${date}-${lojaId}`;

            if (!acc[key]) {
                acc[key] = {
                    id: key,
                    date,
                    lojaId,
                    lojaNome,
                    registros: []
                };
            }

            // Add registro to the group
            acc[key].registros.push(registro);
            return acc;
        }, {});

        // Sort by date (newest first)
        return Object.values(grouped).sort((a, b) => {
            // Parse dates for comparison - use the first registro's data
            const dateA = new Date(a.registros[0].data.split('T')[0] + 'T12:00:00');
            const dateB = new Date(b.registros[0].data.split('T')[0] + 'T12:00:00');
            return dateB - dateA;
        });
    }, [registrosCaixa, searchQuery, startDate, endDate, selectedLoja, selectedTipo, selectedCategoria, filterRegistrosCaixa, filterRegistrosCaixaByDateRange]);

    // Calculate totals for each group
    const groupTotals = useMemo(() => {
        if (!groupedData || groupedData.length === 0) return [];

        return groupedData.map(group => {
            // Calculate total with proper decimal handling
            const total = group.registros.reduce((sum, registro) => {
                // Handle both string and number values for valor
                let valorAsNumber = 0;
                if (typeof registro.valor === 'string') {
                    valorAsNumber = parseFloat(registro.valor.replace(/\./g, '').replace(',', '.')) || 0;
                } else {
                    valorAsNumber = registro.valor || 0;
                }

                // Convert to cents to avoid floating point issues
                const valorInCents = Math.round(valorAsNumber * 100);
                return sum + valorInCents;
            }, 0) / 100; // Convert back from cents

            return {
                ...group,
                total
            };
        });
    }, [groupedData]);

    // Toggle expanded state for a group
    const toggleGroup = useCallback((groupId) => {
        setExpandedGroups(prev => ({ ...prev, [groupId]: !prev[groupId] }));
    }, []);

    // Toggle expand all groups
    const toggleExpandAll = useCallback(() => {
        const newExpandAll = !expandAll;
        setExpandAll(newExpandAll);

        const newExpandedGroups = {};
        groupTotals.forEach(group => {
            newExpandedGroups[group.id] = newExpandAll;
        });

        setExpandedGroups(newExpandedGroups);
    }, [expandAll, groupTotals]);

    // Reset filters
    const resetFilters = useCallback(() => {
        setSearchQuery('');
        setSelectedLoja('');
        setSelectedTipo('');
        setStartDate('');
        setEndDate('');
        setDateFilter('all');
        setSearchInputValue('');
        setSelectedCategoria('');
    }, []);

    // HANDLERS FOR MODALS

    // Open modal for new registro
    const handleNewRegistro = useCallback(() => {
        if (!checkPermission(['CREATE_CAIXA', 'ADMIN', 'GERENCIAR_CAIXA'])) {
            toast.warning('Você não tem permissão para criar registros de caixa');
            return;
        }

        setModalData(null);
        setModalOpen(true);
    }, [checkPermission]);

    // Open modal for editing a registro
    const handleEditRegistro = useCallback((registro) => {
        if (!checkPermission(['EDIT_CAIXA', 'ADMIN', 'GERENCIAR_CAIXA'])) {
            toast.warning('Você não tem permissão para editar registros de caixa');
            return;
        }

        // Format the data properly before passing to modal
        const formattedRegistro = {
            ...registro,
            // Ensure these fields are properly set for the modal
            id: registro.id,
            loja_id: registro.loja?.id || registro.loja_id,
            // Make sure pagamentos are properly formatted with display values
            pagamentos: (registro.pagamentos || []).map(payment => ({
                ...payment,
                id: payment.id,
                tipo_pagamento_id: payment.tipo_pagamento?.id || payment.tipo_pagamento_id,
                categoria_pagamento_id: payment.categoria_pagamento?.id || payment.categoria_pagamento_id,
                valor: payment.valor || 0,
                // Include the full objects for display
                tipoPagamento: payment.tipo_pagamento,
                categoriaPagamento: payment.categoria_pagamento,
                // Format display value for currency
                displayValue: typeof payment.valor === 'number'
                    ? payment.valor.toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    })
                    : payment.valor || '0,00'
            }))
        };

        setModalData(formattedRegistro);
        setModalOpen(true);
    }, [checkPermission]);

    // For batch edit:
    const handleBatchEdit = useCallback((group) => {
        if (!checkPermission(['EDIT_CAIXA', 'ADMIN', 'GERENCIAR_CAIXA'])) {
            toast.warning('Você não tem permissão para editar registros de caixa');
            return;
        }

        // Format the data in a way that the modal component can understand
        setModalData({
            // This signals to use the multiple entries mode
            batchEdit: true,
            // Pre-populate with the group's registros
            initialRegistros: group.registros.map(registro => ({
                ...registro,
                // Ensure these fields are properly set for the modal
                id: registro.id,
                loja_id: registro.loja?.id || registro.loja_id,
                // Format pagamentos properly with display values
                pagamentos: (registro.pagamentos || []).map(payment => ({
                    ...payment,
                    id: payment.id,
                    tipo_pagamento_id: payment.tipo_pagamento?.id || payment.tipo_pagamento_id,
                    categoria_pagamento_id: payment.categoria_pagamento?.id || payment.categoria_pagamento_id,
                    valor: payment.valor || 0,
                    // Include the full objects for display
                    tipoPagamento: payment.tipo_pagamento,
                    categoriaPagamento: payment.categoria_pagamento,
                    // Format display value for currency
                    displayValue: typeof payment.valor === 'number'
                        ? payment.valor.toLocaleString('pt-BR', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2
                        })
                        : payment.valor || '0,00'
                }))
            })),
            // Include metadata about the group
            lojaId: group.lojaId,
            date: group.date
        });
        setModalOpen(true);
    }, [checkPermission]);

    // Close modal handler
    const handleCloseModal = useCallback((shouldRefresh = false) => {
        setModalOpen(false);
        setModalData(null);

        if (shouldRefresh) {
            refetchRegistrosCaixa();
        }
    }, [refetchRegistrosCaixa]);

    // Delete handlers with toast confirmation
    const confirmDelete = useCallback(async (id) => {
        try {
            // Show loading toast
            const loadingToast = toast.loading("Excluindo registro...");

            await deleteRegistroCaixa(id);

            // Update toast to success
            toast.update(loadingToast, {
                render: "Registro de caixa excluído com sucesso",
                type: "success",
                isLoading: false,
                autoClose: 3000
            });

            refetchRegistrosCaixa();
        } catch (error) {
            console.error('Error deleting registro caixa:', error);
            toast.error('Erro ao excluir registro de caixa');
        }
    }, [deleteRegistroCaixa, refetchRegistrosCaixa]);

    const handleDeleteClick = useCallback((registro) => {
        if (!checkPermission(['DELETE_CAIXA', 'ADMIN', 'GERENCIAR_CAIXA'])) {
            toast.warning('Você não tem permissão para excluir registros de caixa');
            return;
        }

        // Show confirmation toast
        toast.info(
            <div>
                <p>Excluir registro "{registro.descricao || 'selecionado'}"?</p>
                <div className="mt-2 flex justify-end gap-2">
                    <button
                        onClick={() => toast.dismiss()}
                        className="btn btn-xs btn-ghost"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={() => {
                            toast.dismiss();
                            confirmDelete(registro.id);
                        }}
                        className="btn btn-xs btn-error"
                    >
                        Excluir
                    </button>
                </div>
            </div>,
            {
                autoClose: false,
                closeButton: false,
                closeOnClick: false,
                draggable: false
            }
        );
    }, [checkPermission, confirmDelete]);

    const confirmMultiDelete = useCallback(async (registros) => {
        if (!registros || !registros.length) return;

        try {
            // Show loading toast
            const loadingToast = toast.loading(`Excluindo ${registros.length} registros...`);

            // Process deletions sequentially to avoid overwhelming the server
            for (const registro of registros) {
                await deleteRegistroCaixa(registro.id);
            }

            // Update toast to success
            toast.update(loadingToast, {
                render: `${registros.length} registros de caixa excluídos com sucesso`,
                type: "success",
                isLoading: false,
                autoClose: 3000
            });

            refetchRegistrosCaixa();
        } catch (error) {
            console.error('Error deleting multiple registros caixa:', error);
            toast.error('Erro ao excluir registros de caixa');
        }
    }, [deleteRegistroCaixa, refetchRegistrosCaixa]);

    const handleMultiDeleteClick = useCallback((group) => {
        if (!checkPermission(['DELETE_CAIXA', 'ADMIN', 'GERENCIAR_CAIXA'])) {
            toast.warning('Você não tem permissão para excluir registros de caixa');
            return;
        }

        // Show confirmation toast
        toast.info(
            <div>
                <p>Excluir todos os {group.registros.length} registros deste dia desta loja?</p>
                <div className="mt-2 flex justify-end gap-2">
                    <button
                        onClick={() => toast.dismiss()}
                        className="btn btn-xs btn-ghost"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={() => {
                            toast.dismiss();
                            confirmMultiDelete(group.registros);
                        }}
                        className="btn btn-xs btn-error"
                    >
                        Excluir
                    </button>
                </div>
            </div>,
            {
                autoClose: false,
                closeButton: false,
                closeOnClick: false,
                draggable: false
            }
        );
    }, [checkPermission, confirmMultiDelete]);

    // Calculate summary data for cards
    const summaryData = useMemo(() => {
        return calculateDateSummaries(registrosCaixa);
    }, [registrosCaixa]);

    // Calculate grand total
    const grandTotal = useMemo(() => {
        return groupTotals.reduce((sum, group) => sum + group.total, 0);
    }, [groupTotals]);

    // Get payment type icon based on name
    const getPaymentIcon = (nome) => {
        const lowerName = typeof nome === 'string' ? nome.toLowerCase() : '';
        if (lowerName.includes('dinheiro')) return <FaMoneyBill className="text-success" />;
        if (lowerName.includes('crédito')) return <FaCreditCard className="text-primary" />;
        if (lowerName.includes('débito')) return <FaCreditCard className="text-info" />;
        if (lowerName.includes('pix')) return <FaWallet className="text-warning" />;
        return <FaWallet />;
    };

    // Permission checks
    const canCreate = checkPermission(['CREATE_CAIXA', 'ADMIN', 'GERENCIAR_CAIXA']);
    const canEdit = checkPermission(['EDIT_CAIXA', 'ADMIN', 'GERENCIAR_CAIXA']);
    const canDelete = checkPermission(['DELETE_CAIXA', 'ADMIN', 'GERENCIAR_CAIXA']);

    return (
        <div className="p-2 md:p-4 max-w-screen-lg mx-auto">
            <h2 className="text-xl md:text-2xl font-bold my-3 text-center">Registros de Caixa</h2>
            {/* Summary Cards */}
            <SummaryCards summaryData={summaryData} isIncome={true} />
            {/* Action Buttons */}
            <div className="w-full max-w-6xl mb-4">
                <div className="flex flex-wrap gap-2 justify-center">
                    <button
                        onClick={handleNewRegistro}
                        className={`btn btn-sm ${canCreate
                            ? 'btn-outline'
                            : 'btn-disabled'}`}
                        disabled={!canCreate}
                    >
                        <FaPlus className="mr-1" /> Novo Registro
                    </button>

                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        className={`btn btn-sm ${showFilters
                            ? 'bg-white border-white text-base-200'
                            : 'btn-outline'}`}
                    >
                        <FaFilter className="mr-1" /> {showFilters ? 'Ocultar Filtros' : 'Filtros'}
                    </button>

                    <button
                        onClick={toggleExpandAll}
                        className={`btn btn-sm ${expandAll
                            ? 'bg-white border-white text-base-200'
                            : 'btn-outline'}`}
                    >
                        {expandAll ? 'Recolher Todos' : 'Expandir Todos'}
                    </button>

                    {/* Add the AdvancedExportButtons component */}
                    <AdvancedExportButtons
                        data={groupedData.flatMap(g => g.registros)}
                        fileName="registros_caixa"
                        title="Relatório de Registros de Caixa"
                        type="caixa"
                        disabled={isLoading || groupedData.length === 0}
                        filterParams={{
                            startDate,
                            endDate,
                            lojaId: selectedLoja,
                            tipoPagamentoId: selectedTipo,
                            categoriaPagamentoId: selectedCategoria,
                            searchQuery: searchQuery
                        }}
                        initialServerSide={false}
                        showOptions={true}
                        lojas={lojas}
                        tiposPagamento={tiposPagamento}
                        categoriasPagamento={categoriasPagamento}
                    />

                </div>
            </div>
            {/* Date Filter Buttons */}
            <DateFilterButtons
                activeFilter={dateFilter}
                onChange={handleDateFilterChange}
            />

            {/* Filters Panel */}
            {showFilters && (
                <FiltersPanel
                    dateFilter={dateFilter}
                    startDate={startDate}
                    endDate={endDate}
                    selectedLoja={selectedLoja}
                    selectedTipo={selectedTipo}
                    selectedCategoria={selectedCategoria}
                    lojas={lojas}
                    tiposPagamento={tiposPagamento}
                    categoriasPagamento={categoriasPagamento}
                    searchValue={searchInputValue}
                    onStartDateChange={setStartDate}
                    onEndDateChange={setEndDate}
                    onLojaChange={setSelectedLoja}
                    onTipoChange={(value) => {
                        setSelectedTipo(value);
                        setSelectedCategoria(''); // Reset categoria when tipo changes
                    }}
                    onCategoriaChange={setSelectedCategoria}
                    onSearchChange={handleSearchChange}
                    onResetFilters={resetFilters}
                    pageName="caixa"
                />
            )}

            {/* Capability-based Summary Cards - Collapsible */}
            <div className="w-full max-w-6xl mb-4">
                <div className="card bg-base-200 shadow-sm">
                    <div className="card-body p-3">
                        <div
                            className="flex justify-between items-center mb-2 cursor-pointer"
                            onClick={() => setShowCapacitySummary(!showCapacitySummary)}
                        >
                            <h3 className="text-sm font-medium flex items-center">
                                <FaChartLine className="mr-2 text-accent" />
                                Resumo por Capacidades
                            </h3>
                            <button className="btn btn-xs btn-ghost">
                                {showCapacitySummary ? 'Ocultar' : 'Mostrar'}
                            </button>
                        </div>

                        {showCapacitySummary && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                                {/* Admin-only summary */}
                                {isAdmin && (
                                    <div className="bg-base-100 rounded-lg p-2">
                                        <div className="text-xs font-medium text-primary mb-1">Administrador</div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">Total Geral:</span>
                                            <span className="font-bold text-primary">{formatCurrency(calculateTotal(registrosCaixa || []))}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">Registros:</span>
                                            <span className="font-bold">{registrosCaixa?.length || 0}</span>
                                        </div>
                                    </div>
                                )}

                                {/* GERENCIAR_CAIXA capability */}
                                {checkPermission(['GERENCIAR_CAIXA']) && (
                                    <div className="bg-base-100 rounded-lg p-2">
                                        <div className="text-xs font-medium text-secondary mb-1">Gerenciamento de Caixa</div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">Período Atual:</span>
                                            <span className="font-bold text-primary">{formatCurrency(summaryData.month)}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">Média Diária:</span>
                                            <span className="font-bold text-primary">
                                                {formatCurrency(summaryData.month / (new Date().getDate() || 1))}
                                            </span>
                                        </div>
                                    </div>
                                )}

                                {/* Loja-specific summary for users with specific capabilities */}
                                {checkPermission(['VIEW_CAIXA', 'GERENCIAR_CAIXA']) && selectedLoja && (
                                    <div className="bg-base-100 rounded-lg p-2">
                                        <div className="text-xs font-medium text-success mb-1">
                                            {lojas?.find(l => l.id === selectedLoja)?.nome || 'Loja Selecionada'}
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">Total Loja:</span>
                                            <span className="font-bold text-primary">
                                                {formatCurrency(calculateTotal(
                                                    groupedData.filter(g => g.lojaId === selectedLoja)
                                                        .flatMap(g => g.registros)
                                                ))}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">Registros:</span>
                                            <span className="font-bold">
                                                {groupedData.filter(g => g.lojaId === selectedLoja)
                                                    .flatMap(g => g.registros).length}
                                            </span>
                                        </div>
                                    </div>
                                )}

                                {/* Payment type summary */}
                                {checkPermission(['VIEW_CAIXA', 'GERENCIAR_CAIXA']) && selectedTipo && (
                                    <div className="bg-base-100 rounded-lg p-2">
                                        <div className="text-xs font-medium text-info mb-1 flex items-center gap-1">
                                            {getPaymentIcon(selectedTipo)}
                                            <span>{selectedTipo}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">Total {selectedTipo}:</span>
                                            <span className="font-bold text-primary">
                                                {formatCurrency(
                                                    groupedData.flatMap(g => g.registros).reduce((sum, registro) => {
                                                        const pagamentos = registro.pagamentos || [];
                                                        const tipoSum = pagamentos
                                                            .filter(p => p.tipo_pagamento?.nome?.toLowerCase().includes(selectedTipo.toLowerCase()))
                                                            .reduce((s, p) => s + (p.valor || 0), 0);
                                                        return sum + tipoSum;
                                                    }, 0)
                                                )}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">% do Total:</span>
                                            <span className="font-bold">
                                                {(
                                                    groupedData.flatMap(g => g.registros).reduce((sum, registro) => {
                                                        const pagamentos = registro.pagamentos || [];
                                                        const tipoSum = pagamentos
                                                            .filter(p => p.tipo_pagamento?.nome?.toLowerCase().includes(selectedTipo.toLowerCase()))
                                                            .reduce((s, p) => s + (p.valor || 0), 0);
                                                        return sum + tipoSum;
                                                    }, 0) / (calculateTotal(groupedData.flatMap(g => g.registros)) || 1) * 100
                                                ).toFixed(1)}%
                                            </span>
                                        </div>
                                    </div>
                                )}

                                {/* Date range summary */}
                                {startDate && endDate && (
                                    <div className="bg-base-100 rounded-lg p-2">
                                        <div className="text-xs font-medium text-warning mb-1 flex items-center gap-1">
                                            <FaCalendarAlt size={10} />
                                            <span>Período Selecionado</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">Total Período:</span>
                                            <span className="font-bold text-primary">{formatCurrency(grandTotal)}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">Dias:</span>
                                            <span className="font-bold">
                                                {Math.max(1, Math.floor((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)) + 1)}
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Additional insights for admin users - Collapsible */}
                        {isAdmin && showCapacitySummary && (
                            <div className="mt-2">
                                <div
                                    className="flex justify-between items-center mb-2 cursor-pointer"
                                    onClick={() => setShowAdminInsights(!showAdminInsights)}
                                >
                                    <div className="text-xs font-medium">Insights Administrativos</div>
                                    <button className="btn btn-xs btn-ghost">
                                        {showAdminInsights ? 'Ocultar' : 'Mostrar'}
                                    </button>
                                </div>

                                {showAdminInsights && (
                                    <div className="bg-base-100 rounded-lg p-2">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                                            <div className="flex justify-between items-center">
                                                <span className="text-xs">Média por Registro:</span>
                                                <span className="font-bold text-primary">
                                                    {formatCurrency(grandTotal / (groupedData.flatMap(g => g.registros).length || 1))}
                                                </span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className="text-xs">Maior Registro:</span>
                                                <span className="font-bold text-primary">
                                                    {formatCurrency(Math.max(
                                                        ...groupedData.flatMap(g => g.registros).map(registro =>
                                                            (registro.pagamentos || []).reduce((sum, p) => sum + (p.valor || 0), 0)
                                                        ),
                                                        0
                                                    ))}
                                                </span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className="text-xs">Lojas Ativas:</span>
                                                <span className="font-bold">
                                                    {new Set(groupedData.map(g => g.lojaId)).size}
                                                </span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className="text-xs">Tipos de Pagamento:</span>
                                                <span className="font-bold">
                                                    {tiposPagamento?.length || 0}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Results Summary */}
            <div className="card bg-base-200 shadow-sm mb-4">
                <div className="card-body p-3">
                    <div className="flex justify-between items-center">
                        <h3 className="text-sm font-medium">Resultados</h3>
                        <div className="text-sm">
                            <span className="font-bold">{groupTotals.length}</span> grupos |
                            <span className="font-bold ml-1">{groupTotals.reduce((sum, group) => sum + group.registros.length, 0)}</span> registros |
                            <span className="font-bold ml-1 text-primary">{formatCurrency(grandTotal)}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            {isLoading ? (
                <Loading />
            ) : (
                <div className="space-y-2">
                    {groupTotals.length > 0 ? (
                        groupTotals.map(group => (
                            <CaixaGroupItem
                                key={group.id}
                                group={group}
                                isExpanded={expandedGroups[group.id] || false}
                                onToggle={() => toggleGroup(group.id)}
                                onEdit={() => handleBatchEdit(group)}
                                onDelete={() => handleMultiDeleteClick(group)}
                                onEditItem={handleEditRegistro}
                                onDeleteItem={handleDeleteClick}
                                canEdit={canEdit}
                                canDelete={canDelete}
                            />
                        ))
                    ) : (
                        <div className="text-center py-6">
                            <p className="text-gray-500">Nenhum registro de caixa encontrado</p>
                        </div>
                    )}
                </div>
            )}

            {/* Edit Modal */}
            {modalOpen && (
                <RegistroCaixaModal
                    isOpen={modalOpen}
                    onClose={() => handleCloseModal(false)}
                    registroCaixa={modalData && !modalData.batchEdit ? modalData : null}
                    multipleEntries={modalData?.batchEdit || false}
                    initialRegistros={modalData?.batchEdit ? modalData.initialRegistros : []}
                    onSave={() => handleCloseModal(true)}
                    tiposPagamento={tiposPagamento}
                    categoriasPagamento={categoriasPagamento}
                    lojas={lojas}
                    userId={user?.id}
                    isSistema={false}
                    allowEditSistema={checkPermission(['EDIT_SISTEMA_CAIXA', 'ADMIN'])}
                />
            )}
        </div>
    );
}


