import React, { useState, useCallback, useMemo } from 'react';
import { FaPlus, FaFilter, FaMoneyBill, FaCreditCard, FaWallet, FaCalendarAlt, FaChartLine, FaBuilding, FaChevronDown, FaChevronUp, FaEdit, FaTrash } from 'react-icons/fa';
import Loading from '../../components/Loading';
import RegistroCaixaVendaCorporativaModal from '../../components/modal/RegistroCaixaVendaCorporativaModal';
import { useRegistroCaixaVendaCorporativa } from '../../hooks/useRegistroCaixaVendaCorporativa';
import { useLojas } from '../../hooks/useLojas';
import { useTipoPagamento } from '../../hooks/useTipoPagamento';
import { useCategoriaPagamento } from '../../hooks/useCategoriaPagamento';
import { useVendaCorporativa } from '../../hooks/useVendaCorporativa';
import { usePermissions } from '../../hooks/usePermissions';
import { calculateDateSummaries, formatCurrency, getDateRangeForFilter } from '../../utils/formattDateCurrency';
import { useDebounce } from '../../hooks/useDebounce';
import { toast } from 'react-toastify';

// Import the components
import DateFilterButtons from '../../components/filters/DateFilterButtons';
import SummaryCards from '../../components/summary/SummaryCards';
import FiltersPanel from '../../components/filters/FiltersPanel';
import AdvancedExportButtons from '../../components/export/AdvancedExportButtons';

export default function RegistroCaixaVendaCorporativaPage() {
    // Custom hooks
    const { user, isAdmin, checkPermission } = usePermissions();
    const {
        registrosCaixaVendaCorporativa,
        isLoading,
        deleteRegistroCaixaVendaCorporativa,
        deleteManyRegistroCaixaVendaCorporativa,
        refetchRegistrosCaixaVendaCorporativa,
        filterRegistrosCaixaVendaCorporativa,
        filterRegistrosCaixaVendaCorporativaByDateRange,
        calculateTotal
    } = useRegistroCaixaVendaCorporativa();
    const { lojas } = useLojas();
    const { tiposPagamento } = useTipoPagamento();
    const { categoriasPagamento } = useCategoriaPagamento();
    const { vendasCorporativas } = useVendaCorporativa();

    // Filters state
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedLoja, setSelectedLoja] = useState('');
    const [selectedTipo, setSelectedTipo] = useState('');
    const [selectedVendaCorporativa, setSelectedVendaCorporativa] = useState('');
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

    // Group data by date and venda corporativa
    const groupedData = useMemo(() => {
        if (!registrosCaixaVendaCorporativa) return [];

        // Start with all records
        let filtered = [...registrosCaixaVendaCorporativa];

        // Apply search filter if provided
        if (searchQuery.trim()) {
            filtered = filterRegistrosCaixaVendaCorporativa(searchQuery);
        }

        // Apply date filter ONLY if both dates are provided
        if (startDate && endDate) {
            filtered = filterRegistrosCaixaVendaCorporativaByDateRange(filtered, startDate, endDate);
        }

        // Apply loja filter if selected
        if (selectedLoja) {
            filtered = filtered.filter(registro =>
                registro.loja_id === selectedLoja ||
                registro.vendaCorporativa?.loja_id === selectedLoja
            );
        }

        // Apply venda corporativa filter if selected
        if (selectedVendaCorporativa) {
            filtered = filtered.filter(registro =>
                registro.venda_corporativa_id === selectedVendaCorporativa
            );
        }

        // Apply tipo filter if selected
        if (selectedTipo) {
            filtered = filtered.filter(registro =>
                registro.tipo_pagamento_id === selectedTipo ||
                registro.tipoPagamento?.id === selectedTipo
            );
        }

        // Apply categoria filter if selected
        if (selectedCategoria) {
            filtered = filtered.filter(registro =>
                registro.categoria_pagamento_id === selectedCategoria ||
                registro.categoriaPagamento?.id === selectedCategoria
            );
        }

        // Group by date and venda corporativa
        const grouped = filtered.reduce((acc, registro) => {
            // Extract just the date part from the ISO string
            const datePart = registro.data.split('T')[0];

            // Create a date object with noon time to avoid timezone issues
            const dateObj = new Date(`${datePart}T12:00:00`);

            // Format the date for display using the browser's locale
            const date = dateObj.toLocaleDateString('pt-BR');

            const vendaCorporativaId = registro.venda_corporativa_id;
            const vendaCorporativaNome = registro.vendaCorporativa?.nome ||
                vendasCorporativas?.find(v => v.id === vendaCorporativaId)?.nome ||
                'Venda Corporativa Desconhecida';
            const lojaNome = registro.vendaCorporativa?.loja?.nome ||
                lojas?.find(l => l.id === registro.loja_id)?.nome ||
                'Loja Desconhecida';
            const key = `${date}-${vendaCorporativaId}`;

            if (!acc[key]) {
                acc[key] = {
                    id: key,
                    date,
                    vendaCorporativaId,
                    vendaCorporativaNome,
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
    }, [registrosCaixaVendaCorporativa, searchQuery, startDate, endDate, selectedLoja, selectedTipo, selectedCategoria, selectedVendaCorporativa, filterRegistrosCaixaVendaCorporativa, filterRegistrosCaixaVendaCorporativaByDateRange, vendasCorporativas, lojas]);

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
        setSelectedVendaCorporativa('');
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

        setModalData(registro);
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
            initialRegistros: group.registros,
            // Include metadata about the group
            vendaCorporativaId: group.vendaCorporativaId,
            date: group.date
        });
        setModalOpen(true);
    }, [checkPermission]);

    // Close modal handler
    const handleCloseModal = useCallback((shouldRefresh = false) => {
        setModalOpen(false);
        setModalData(null);

        if (shouldRefresh) {
            refetchRegistrosCaixaVendaCorporativa();
        }
    }, [refetchRegistrosCaixaVendaCorporativa]);

    // Delete handlers with toast confirmation
    const confirmDelete = useCallback(async (id) => {
        try {
            // Show loading toast
            const loadingToast = toast.loading("Excluindo registro...");

            await deleteRegistroCaixaVendaCorporativa(id);

            // Update toast to success
            toast.update(loadingToast, {
                render: "Registro de caixa venda corporativa excluído com sucesso",
                type: "success",
                isLoading: false,
                autoClose: 3000
            });

            refetchRegistrosCaixaVendaCorporativa();
        } catch (error) {
            console.error('Error deleting registro caixa venda corporativa:', error);
            toast.error('Erro ao excluir registro de caixa venda corporativa');
        }
    }, [deleteRegistroCaixaVendaCorporativa, refetchRegistrosCaixaVendaCorporativa]);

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

            // Get all IDs
            const ids = registros.map(registro => registro.id);

            // Delete all at once
            await deleteManyRegistroCaixaVendaCorporativa(ids);

            // Update toast to success
            toast.update(loadingToast, {
                render: `${registros.length} registros de caixa venda corporativa excluídos com sucesso`,
                type: "success",
                isLoading: false,
                autoClose: 3000
            });

            refetchRegistrosCaixaVendaCorporativa();
        } catch (error) {
            console.error('Error deleting multiple registros caixa venda corporativa:', error);
            toast.error('Erro ao excluir registros de caixa venda corporativa');
        }
    }, [deleteManyRegistroCaixaVendaCorporativa, refetchRegistrosCaixaVendaCorporativa]);

    const handleMultiDeleteClick = useCallback((group) => {
        if (!checkPermission(['DELETE_CAIXA', 'ADMIN', 'GERENCIAR_CAIXA'])) {
            toast.warning('Você não tem permissão para excluir registros de caixa');
            return;
        }

        // Show confirmation toast
        toast.info(
            <div>
                <p>Excluir todos os {group.registros.length} registros deste dia desta venda corporativa?</p>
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
        return calculateDateSummaries(registrosCaixaVendaCorporativa);
    }, [registrosCaixaVendaCorporativa]);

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
            <h2 className="text-xl md:text-2xl font-bold my-3 text-center">Registros de Caixa - Vendas Corporativas</h2>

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
                        {expandAll ? <FaChevronUp className="mr-1" /> : <FaChevronDown className="mr-1" />}
                        {expandAll ? 'Recolher Todos' : 'Expandir Todos'}
                    </button>
                    <AdvancedExportButtons
                        data={groupedData.flatMap(g => g.registros)}
                        fileName="registros_caixa_venda_corporativa"
                        title="Relatório de Registros de Caixa - Vendas Corporativas"
                        type="vendaCorporativa"
                        disabled={isLoading || groupedData.length === 0}
                        filterParams={{
                            startDate,
                            endDate,
                            lojaId: selectedLoja,
                            tipoPagamentoId: selectedTipo,
                            categoriaPagamentoId: selectedCategoria,
                            vendaCorporativaId: selectedVendaCorporativa,
                            searchQuery
                        }}
                        initialServerSide={false}
                        showOptions={true}
                        lojas={lojas}
                        tiposPagamento={tiposPagamento}
                        categoriasPagamento={categoriasPagamento}
                        vendasCorporativas={vendasCorporativas}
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
                    pageName="caixa-venda-corporativa"
                    // Additional props for venda corporativa
                    vendasCorporativas={vendasCorporativas}
                    selectedVendaCorporativa={selectedVendaCorporativa}
                    onVendaCorporativaChange={setSelectedVendaCorporativa}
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
                                            <span className="font-bold text-primary">{formatCurrency(calculateTotal(registrosCaixaVendaCorporativa || []))}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">Registros:</span>
                                            <span className="font-bold">{registrosCaixaVendaCorporativa?.length || 0}</span>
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
                                                    groupedData.filter(g => g.lojaNome === lojas?.find(l => l.id === selectedLoja)?.nome)
                                                        .flatMap(g => g.registros)
                                                ))}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">Registros:</span>
                                            <span className="font-bold">
                                                {groupedData.filter(g => g.lojaNome === lojas?.find(l => l.id === selectedLoja)?.nome)
                                                    .flatMap(g => g.registros).length}
                                            </span>
                                        </div>
                                    </div>
                                )}

                                {/* Venda Corporativa specific summary */}
                                {selectedVendaCorporativa && (
                                    <div className="bg-base-100 rounded-lg p-2">
                                        <div className="text-xs font-medium text-info mb-1">
                                            {vendasCorporativas?.find(v => v.id === selectedVendaCorporativa)?.nome || 'Venda Corporativa Selecionada'}
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">Total Venda Corporativa:</span>
                                            <span className="font-bold text-primary">
                                                {formatCurrency(calculateTotal(
                                                    groupedData.filter(g => g.vendaCorporativaId === selectedVendaCorporativa)
                                                        .flatMap(g => g.registros)
                                                ))}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">Registros:</span>
                                            <span className="font-bold">
                                                {groupedData.filter(g => g.vendaCorporativaId === selectedVendaCorporativa)
                                                    .flatMap(g => g.registros).length}
                                            </span>
                                        </div>
                                    </div>
                                )}

                                {/* Payment type summary */}
                                {checkPermission(['VIEW_CAIXA', 'GERENCIAR_CAIXA']) && selectedTipo && (
                                    <div className="bg-base-100 rounded-lg p-2">
                                        <div className="text-xs font-medium text-info mb-1 flex items-center gap-1">
                                            {getPaymentIcon(tiposPagamento?.find(t => t.id === selectedTipo)?.nome)}
                                            <span>{tiposPagamento?.find(t => t.id === selectedTipo)?.nome}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">Total {tiposPagamento?.find(t => t.id === selectedTipo)?.nome}:</span>
                                            <span className="font-bold text-primary">
                                                {formatCurrency(calculateTotal(
                                                    groupedData.flatMap(g => g.registros)
                                                        .filter(r => r.tipo_pagamento_id === selectedTipo)
                                                ))}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">% do Total:</span>
                                            <span className="font-bold">
                                                {(
                                                    calculateTotal(
                                                        groupedData.flatMap(g => g.registros)
                                                            .filter(r => r.tipo_pagamento_id === selectedTipo)
                                                    ) / (calculateTotal(groupedData.flatMap(g => g.registros)) || 1) * 100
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
                                                        ...groupedData.flatMap(g => g.registros).map(registro => {
                                                            if (typeof registro.valor === 'string') {
                                                                return parseFloat(registro.valor.replace(/\./g, '').replace(',', '.')) || 0;
                                                            }
                                                            return registro.valor || 0;
                                                        }),
                                                        0
                                                    ))}
                                                </span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className="text-xs">Vendas Corporativas Ativas:</span>
                                                <span className="font-bold">
                                                    {new Set(groupedData.map(g => g.vendaCorporativaId)).size}
                                                </span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className="text-xs">Tipos de Pagamento:</span>
                                                <span className="font-bold">
                                                    {new Set(groupedData.flatMap(g => g.registros).map(r => r.tipo_pagamento_id)).size}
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
                            <div key={group.id} className="card bg-base-100 shadow-sm overflow-hidden">
                                {/* Group Header */}
                                <div
                                    className="p-3 flex justify-between items-center cursor-pointer hover:bg-base-200"
                                    onClick={() => toggleGroup(group.id)}
                                >
                                    <div className="flex items-center gap-2">
                                        <div className={`transform transition-transform ${expandedGroups[group.id] ? 'rotate-180' : ''}`}>
                                            <FaChevronDown size={14} />
                                        </div>
                                        <div className="font-medium">{group.date}</div>
                                        <div className="badge badge-sm">{group.vendaCorporativaNome}</div>
                                        <div className="badge badge-sm badge-outline">{group.lojaNome}</div>
                                        <div className="text-sm text-gray-500">{group.registros.length} registros</div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="font-bold text-primary">{formatCurrency(group.total)}</div>
                                        {canEdit && (
                                            <button
                                                className="btn btn-xs btn-ghost text-info"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleBatchEdit(group);
                                                }}
                                            >
                                                <FaEdit />
                                            </button>
                                        )}
                                        {canDelete && (
                                            <button
                                                className="btn btn-xs btn-ghost text-error"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleMultiDeleteClick(group);
                                                }}
                                            >
                                                <FaTrash />
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Expanded Content */}
                                {expandedGroups[group.id] && (
                                    <div className="p-2 bg-base-200">
                                        <div className="overflow-x-auto">
                                            <table className="table table-xs table-zebra w-full">
                                                <thead>
                                                    <tr>
                                                        <th>Descrição</th>
                                                        <th>Valor</th>
                                                        <th>Tipo</th>
                                                        <th>Categoria</th>
                                                        <th className="text-right">Ações</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {group.registros.map(registro => (
                                                        <tr key={registro.id}>
                                                            <td>{registro.descricao}</td>
                                                            <td className="font-medium">{formatCurrency(registro.valor)}</td>
                                                            <td>
                                                                {registro.tipoPagamento?.nome ||
                                                                    tiposPagamento?.find(t => t.id === registro.tipo_pagamento_id)?.nome ||
                                                                    '-'}
                                                            </td>
                                                            <td>
                                                                {registro.categoriaPagamento?.nome ||
                                                                    categoriasPagamento?.find(c => c.id === registro.categoria_pagamento_id)?.nome ||
                                                                    '-'}
                                                            </td>
                                                            <td className="text-right">
                                                                <div className="flex justify-end gap-1">
                                                                    {canEdit && (
                                                                        <button
                                                                            className="btn btn-xs btn-ghost text-info"
                                                                            onClick={() => handleEditRegistro(registro)}
                                                                        >
                                                                            <FaEdit />
                                                                        </button>
                                                                    )}
                                                                    {canDelete && (
                                                                        <button
                                                                            className="btn btn-xs btn-ghost text-error"
                                                                            onClick={() => handleDeleteClick(registro)}
                                                                        >
                                                                            <FaTrash />
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-6">
                            <p className="text-gray-500">Nenhum registro de caixa venda corporativa encontrado</p>
                        </div>
                    )}
                </div>
            )}

            {/* Edit Modal */}
            {modalOpen && (
                <RegistroCaixaVendaCorporativaModal
                    isOpen={modalOpen}
                    onClose={() => handleCloseModal(false)}
                    registroCaixaVendaCorporativa={modalData && !modalData.batchEdit ? modalData : null}
                    multipleEntries={modalData?.batchEdit || false}
                    initialRegistros={modalData?.batchEdit ? modalData.initialRegistros : []}
                    onSave={() => handleCloseModal(true)}
                    tiposPagamento={tiposPagamento}
                    categoriasPagamento={categoriasPagamento}
                    lojas={lojas}
                    vendasCorporativas={vendasCorporativas}
                    userId={user?.id}
                    isSistema={false}
                    allowEditSistema={checkPermission(['EDIT_SISTEMA_CAIXA', 'ADMIN'])}
                />
            )}
        </div>
    );
}

