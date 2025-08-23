import React, { useState, useCallback, useMemo } from 'react';
import { FaPlus, FaFilter, FaMoneyBill, FaCreditCard, FaWallet, FaCalendarAlt, FaChartLine, FaBuilding, FaChevronDown, FaChevronUp, FaEdit, FaTrash } from 'react-icons/fa';
import Loading from '../../components/Loading';
import RegistroCaixaPontoExtraModal from '../../components/modal/RegistroCaixaPontoExtraModal';
import { useRegistroCaixaPontoExtra } from '../../hooks/useRegistroCaixaPontoExtra';
import { useLojas } from '../../hooks/useLojas';
import { useTipoPagamento } from '../../hooks/useTipoPagamento';
import { useCategoriaPagamento } from '../../hooks/useCategoriaPagamento';
import { usePontoExtra } from '../../hooks/usePontoExtra';
import { usePermissions } from '../../hooks/usePermissions';
import { calculateDateSummaries, formatCurrency, getDateRangeForFilter } from '../../utils/formattDateCurrency';
import { useDebounce } from '../../hooks/useDebounce';
import { toast } from 'react-toastify';

// Import the components
import SummaryCards from '../../components/summary/SummaryCards';
import AdvancedExportButtons from '../../components/export/AdvancedExportButtons';


export default function RegistroCaixaPontoExtraPage() {
    // Custom hooks
    const { user, isAdmin, checkPermission } = usePermissions();
    const {
        registrosCaixaPontoExtra,
        isLoading,
        deleteRegistroCaixaPontoExtra,
        deleteManyRegistroCaixaPontoExtra,
        refetchRegistrosCaixaPontoExtra,
        filterRegistrosCaixaPontoExtra,
        filterRegistrosCaixaPontoExtraByDateRange,
        calculateTotal
    } = useRegistroCaixaPontoExtra();
    const { lojas } = useLojas();
    const { tiposPagamento } = useTipoPagamento();
    const { categoriasPagamento } = useCategoriaPagamento();
    const { pontosExtras } = usePontoExtra();

    // Filters state
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedLoja, setSelectedLoja] = useState('');
    const [selectedTipo, setSelectedTipo] = useState('');
    const [selectedPontoExtra, setSelectedPontoExtra] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [dateFilter, setDateFilter] = useState('');
    const [searchInputValue, setSearchInputValue] = useState('');
    const [selectedCategoria, setSelectedCategoria] = useState('');
    const [selectedYears, setSelectedYears] = useState([new Date().getFullYear()]); // Year filter state

    // UI state
    const [expandedGroups, setExpandedGroups] = useState({});
    const [expandAll, setExpandAll] = useState(false);
    const [showCapacitySummary, setShowCapacitySummary] = useState(false);
    const [showAdminInsights, setShowAdminInsights] = useState(false);

    // Modal states
    const [modalOpen, setModalOpen] = useState(false);
    const [modalData, setModalData] = useState(null);

    console.log('pontosExtras from hook:', pontosExtras);

    // Handle date filter changes
    const handleDateFilterChange = useCallback((filter) => {
        setDateFilter(filter);
        const { startDate: newStartDate, endDate: newEndDate } = getDateRangeForFilter(filter);
        setStartDate(newStartDate);
        setEndDate(newEndDate);
    }, []);

    // Year filter handler
    const handleYearToggle = useCallback((year) => {
        if (year === 'all') {
            const currentYear = new Date().getFullYear();
            setSelectedYears([currentYear, currentYear - 1, currentYear - 2, currentYear - 3]);
            // Clear date filters when selecting multiple years
            setDateFilter('');
            setStartDate('');
            setEndDate('');
        } else {
            setSelectedYears(prev => {
                const newYears = prev.includes(year)
                    ? prev.length > 1 ? prev.filter(y => y !== year) : prev
                    : [...prev, year].sort((a, b) => b - a);

                // Clear date filters if selecting multiple years or non-current year
                if (newYears.length > 1 || !newYears.includes(new Date().getFullYear())) {
                    setDateFilter('');
                    setStartDate('');
                    setEndDate('');
                }

                return newYears;
            });
        }
    }, []);

    // Debounced search
    const debouncedSearch = useDebounce((value) => {
        setSearchQuery(value);
    }, 300);

    const handleSearchChange = (value) => {
        setSearchInputValue(value);
        debouncedSearch(value);
    };

    // Group data by date and ponto extra
    const groupedData = useMemo(() => {
        if (!registrosCaixaPontoExtra) return [];

        // Start with all records
        let filtered = [...registrosCaixaPontoExtra];

        // Apply search filter if provided
        if (searchQuery.trim()) {
            filtered = filterRegistrosCaixaPontoExtra(searchQuery);
        }

        // Apply date filter ONLY if both dates are provided and no specific years are selected
        // If years are specifically selected, skip date range filter to avoid conflicts
        if (startDate && endDate && selectedYears.length === 1 && selectedYears.includes(new Date().getFullYear())) {
            // Only apply date filter if just current year is selected (normal date filtering)
            filtered = filterRegistrosCaixaPontoExtraByDateRange(filtered, startDate, endDate);
        } else if (selectedYears.length > 0) {
            // Apply year filter when multiple years or specific years are selected
            filtered = filtered.filter(registro => {
                const registroYear = new Date(registro.data).getFullYear();
                return selectedYears.includes(registroYear);
            });
        }

        // Apply loja filter if selected
        if (selectedLoja) {
            filtered = filtered.filter(registro =>
                registro.loja_id === selectedLoja ||
                registro.pontoExtra?.loja_id === selectedLoja
            );
        }

        // Apply ponto extra filter if selected
        if (selectedPontoExtra) {
            filtered = filtered.filter(registro =>
                registro.ponto_extra_id === selectedPontoExtra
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

        // Group by date and ponto extra
        const grouped = filtered.reduce((acc, registro) => {
            // Extract just the date part from the ISO string
            const datePart = registro.data.split('T')[0];

            // Create a date object with noon time to avoid timezone issues
            const dateObj = new Date(`${datePart}T12:00:00`);

            // Format the date for display using the browser's locale
            const date = dateObj.toLocaleDateString('pt-BR');

            const pontoExtraId = registro.ponto_extra_id;
            const pontoExtraNome = registro.pontoExtra?.nome || 'Ponto Extra Desconhecido';
            const lojaNome = registro.pontoExtra?.loja?.nome || 'Loja Desconhecida';
            const key = `${date}-${pontoExtraId}`;

            if (!acc[key]) {
                acc[key] = {
                    id: key,
                    date,
                    pontoExtraId,
                    pontoExtraNome,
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
    }, [registrosCaixaPontoExtra, searchQuery, startDate, endDate, selectedLoja, selectedTipo, selectedCategoria, selectedPontoExtra, selectedYears, filterRegistrosCaixaPontoExtra, filterRegistrosCaixaPontoExtraByDateRange]);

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
        setSelectedPontoExtra('');
        setStartDate('');
        setEndDate('');
        setDateFilter('all');
        setSearchInputValue('');
        setSelectedCategoria('');
        setSelectedYears([new Date().getFullYear()]); // Reset to current year only
    }, []);

    // HANDLERS FOR MODALS

    // Open modal for new registro
    const handleNewRegistro = useCallback(() => {
        if (!checkPermission(['CREATE_CAIXA', 'ADMIN', 'GERENCIAR_CAIXA'])) {
            toast.warning('Você não tem permissão para criar registros de caixa ponto extra');
            return;
        }

        setModalData(null);
        setModalOpen(true);
    }, [checkPermission]);

    // Open modal for editing a registro
    const handleEditRegistro = useCallback((registro) => {
        if (!checkPermission(['EDIT_CAIXA', 'ADMIN', 'GERENCIAR_CAIXA'])) {
            toast.warning('Você não tem permissão para editar registros de caixa ponto extra');
            return;
        }

        setModalData(registro);
        setModalOpen(true);
    }, [checkPermission]);

    // For batch edit:
    const handleBatchEdit = useCallback((group) => {
        if (!checkPermission(['EDIT_CAIXA', 'ADMIN', 'GERENCIAR_CAIXA'])) {
            toast.warning('Você não tem permissão para editar registros de caixa ponto extra');
            return;
        }

        // Format the data in a way that the modal component can understand
        setModalData({
            // This signals to use the multiple entries mode
            batchEdit: true,
            // Pre-populate with the group's registros
            initialRegistros: group.registros,
            // Include metadata about the group
            pontoExtraId: group.pontoExtraId,
            date: group.date
        });
        setModalOpen(true);
    }, [checkPermission]);

    // Close modal handler
    const handleCloseModal = useCallback((shouldRefresh = false) => {
        setModalOpen(false);
        setModalData(null);

        if (shouldRefresh) {
            refetchRegistrosCaixaPontoExtra();
        }
    }, [refetchRegistrosCaixaPontoExtra]);

    // Delete handlers with toast confirmation
    const confirmDelete = useCallback(async (id) => {
        try {
            // Show loading toast
            const loadingToast = toast.loading("Excluindo registro...");

            await deleteRegistroCaixaPontoExtra(id);

            // Update toast to success
            toast.update(loadingToast, {
                render: "Registro de caixa ponto extra excluído com sucesso",
                type: "success",
                isLoading: false,
                autoClose: 3000
            });

            refetchRegistrosCaixaPontoExtra();
        } catch (error) {
            console.error('Error deleting registro caixa ponto extra:', error);
            toast.error('Erro ao excluir registro de caixa ponto extra');
        }
    }, [deleteRegistroCaixaPontoExtra, refetchRegistrosCaixaPontoExtra]);

    const handleDeleteClick = useCallback((registro) => {
        if (!checkPermission(['DELETE_CAIXA', 'ADMIN', 'GERENCIAR_CAIXA'])) {
            toast.warning('Você não tem permissão para excluir registros de caixa ponto extra');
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

            // Delete many at once
            await deleteManyRegistroCaixaPontoExtra(ids);

            // Update toast to success
            toast.update(loadingToast, {
                render: `${registros.length} registros de caixa ponto extra excluídos com sucesso`,
                type: "success",
                isLoading: false,
                autoClose: 3000
            });

            refetchRegistrosCaixaPontoExtra();
        } catch (error) {
            console.error('Error deleting multiple registros caixa ponto extra:', error);
            toast.error('Erro ao excluir registros de caixa ponto extra');
        }
    }, [deleteManyRegistroCaixaPontoExtra, refetchRegistrosCaixaPontoExtra]);

    const handleMultiDeleteClick = useCallback((group) => {
        if (!checkPermission(['DELETE_CAIXA', 'ADMIN', 'GERENCIAR_CAIXA'])) {
            toast.warning('Você não tem permissão para excluir registros de caixa ponto extra');
            return;
        }

        // Show confirmation toast
        toast.info(
            <div>
                <p>Excluir todos os {group.registros.length} registros deste dia deste ponto extra?</p>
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

    // Calculate summary data for cards using groupedData to respect filters
    const summaryData = useMemo(() => {
        const allRegistros = groupedData.flatMap(g => g.registros);
        return calculateDateSummaries(allRegistros);
    }, [groupedData]);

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
            <h2 className="text-xl md:text-2xl font-bold my-3 text-center">Registros de Caixa - Pontos Extras</h2>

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
                    {/*  AdvancedExportButtons component */}
                    <AdvancedExportButtons
                        data={groupedData.flatMap(g => g.registros)}
                        fileName="registros_caixa_ponto_extra"
                        title="Relatório de Registros de Caixa - Pontos Extras"
                        type="pontoExtra"
                        disabled={isLoading || groupedData.length === 0}
                        filterParams={{
                            startDate,
                            endDate,
                            lojaId: selectedLoja,
                            tipoPagamentoId: selectedTipo,
                            categoriaPagamentoId: selectedCategoria,
                            pontoExtraId: selectedPontoExtra,
                            searchQuery
                        }}
                        initialServerSide={false}
                        showOptions={true}
                        lojas={lojas}
                        tiposPagamento={tiposPagamento}
                        categoriasPagamento={categoriasPagamento}
                        pontosExtra={pontosExtras}
                    />
                </div>
            </div>

            {/* Filters Panel */}
            {showFilters && (
                <div className="bg-base-200 p-4 rounded-lg mb-2">
                    {/* Date Filter Buttons */}
                    <div className="mb-4">
                        <h4 className="text-sm font-semibold mb-2 text-center">Filtros de Data</h4>
                        <div className="flex flex-wrap gap-2 justify-center">
                            <button
                                className={`btn btn-xs ${dateFilter === 'today' ? 'btn-primary' : 'btn-outline'}`}
                                onClick={() => handleDateFilterChange('today')}
                            >
                                Hoje
                            </button>
                            <button
                                className={`btn btn-xs ${dateFilter === 'yesterday' ? 'btn-primary' : 'btn-outline'}`}
                                onClick={() => handleDateFilterChange('yesterday')}
                            >
                                Ontem
                            </button>
                            <button
                                className={`btn btn-xs ${dateFilter === 'thisWeek' ? 'btn-primary' : 'btn-outline'}`}
                                onClick={() => handleDateFilterChange('thisWeek')}
                            >
                                Esta Semana
                            </button>
                            <button
                                className={`btn btn-xs ${dateFilter === 'lastWeek' ? 'btn-primary' : 'btn-outline'}`}
                                onClick={() => handleDateFilterChange('lastWeek')}
                            >
                                Semana Passada
                            </button>
                            <button
                                className={`btn btn-xs ${dateFilter === 'thisMonth' ? 'btn-primary' : 'btn-outline'}`}
                                onClick={() => handleDateFilterChange('thisMonth')}
                            >
                                Este Mês
                            </button>
                            <button
                                className={`btn btn-xs ${dateFilter === 'lastMonth' ? 'btn-primary' : 'btn-outline'}`}
                                onClick={() => handleDateFilterChange('lastMonth')}
                            >
                                Mês Passado
                            </button>
                        </div>
                    </div>

                    {/* Year Filter Buttons */}
                    <div className="mb-4">
                        <h4 className="text-sm font-semibold mb-2 text-center">Filtros de Ano</h4>
                        <div className="flex flex-wrap gap-2 justify-center">
                            {(() => {
                                const currentYear = new Date().getFullYear();
                                return [
                                    { year: currentYear, label: `${currentYear} (Atual)` },
                                    { year: currentYear - 1, label: `${currentYear - 1}` },
                                    { year: currentYear - 2, label: `${currentYear - 2}` },
                                    { year: currentYear - 3, label: `${currentYear - 3}` },
                                    { year: 'all', label: 'Todos os Anos' }
                                ].map(({ year, label }) => (
                                    <button
                                        key={year}
                                        className={`btn btn-xs transition-colors ${year === 'all'
                                                ? selectedYears.length === 4
                                                    ? 'btn-success'
                                                    : 'btn-outline'
                                                : selectedYears.includes(year)
                                                    ? year === currentYear
                                                        ? 'btn-primary'
                                                        : year === currentYear - 1
                                                            ? 'btn-secondary'
                                                            : year === currentYear - 2
                                                                ? 'btn-accent'
                                                                : 'btn-info'
                                                    : 'btn-outline'
                                            }`}
                                        onClick={() => handleYearToggle(year)}
                                    >
                                        {label}
                                    </button>
                                ));
                            })()}
                        </div>
                    </div>

                    {/* Divider */}
                    <div className="divider my-2">Filtros Avançados</div>

                    <div className="flex flex-wrap gap-4 items-center justify-center">
                        {/* Search */}
                        <div className="form-control">
                            <input
                                type="text"
                                placeholder="Pesquisar..."
                                className="input input-bordered input-sm min-w-[200px] w-auto"
                                value={searchInputValue}
                                onChange={(e) => handleSearchChange(e.target.value)}
                            />
                        </div>

                        {/* Loja Filter */}
                        <div className="form-control">
                            <select
                                className="select select-bordered select-sm min-w-[150px] w-auto"
                                value={selectedLoja}
                                onChange={(e) => setSelectedLoja(e.target.value)}
                            >
                                <option value="">Todas as Lojas</option>
                                {lojas.map(loja => (
                                    <option key={loja.id} value={loja.id}>
                                        {loja.nome}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Ponto Extra Filter */}
                        <div className="form-control">
                            <select
                                className="select select-bordered select-sm min-w-[150px] w-auto"
                                value={selectedPontoExtra}
                                onChange={(e) => setSelectedPontoExtra(e.target.value)}
                            >
                                <option value="">Todos os Pontos Extras</option>
                                {pontosExtras && pontosExtras.map(ponto => (
                                    <option key={ponto.id} value={ponto.id}>
                                        {ponto.nome}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Tipo Pagamento Filter */}
                        <div className="form-control">
                            <select
                                className="select select-bordered select-sm min-w-[150px] w-auto"
                                value={selectedTipo}
                                onChange={(e) => {
                                    setSelectedTipo(e.target.value);
                                    setSelectedCategoria(''); // Reset categoria when tipo changes
                                }}
                            >
                                <option value="">Todos os Tipos</option>
                                {tiposPagamento.map(tipo => (
                                    <option key={tipo.id} value={tipo.id}>
                                        {tipo.descricao}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Categoria Pagamento Filter */}
                        <div className="form-control">
                            <select
                                className="select select-bordered select-sm min-w-[150px] w-auto"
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

                        {/* Date Range Filters */}
                        <div className="form-control">
                            <input
                                type="date"
                                className="input input-bordered input-sm"
                                value={startDate}
                                onChange={(e) => {
                                    setStartDate(e.target.value);
                                    setDateFilter('custom');
                                }}
                            />
                        </div>
                        <div className="form-control">
                            <input
                                type="date"
                                className="input input-bordered input-sm"
                                value={endDate}
                                onChange={(e) => {
                                    setEndDate(e.target.value);
                                    setDateFilter('custom');
                                }}
                            />
                        </div>

                        {/* Reset Filters Button */}
                        <button
                            className="btn btn-sm btn-outline btn-error"
                            onClick={resetFilters}
                        >
                            Limpar Filtros
                        </button>
                    </div>
                </div>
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
                                            <span className="font-bold text-primary">{formatCurrency(calculateTotal(registrosCaixaPontoExtra || []))}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">Registros:</span>
                                            <span className="font-bold">{registrosCaixaPontoExtra?.length || 0}</span>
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

                                {/* Ponto Extra-specific summary */}
                                {checkPermission(['VIEW_CAIXA', 'GERENCIAR_CAIXA']) && selectedPontoExtra && (
                                    <div className="bg-base-100 rounded-lg p-2">
                                        <div className="text-xs font-medium text-success mb-1">
                                            {pontosExtras?.find(p => p.id === selectedPontoExtra)?.nome || 'Ponto Extra Selecionado'}
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">Total Ponto Extra:</span>
                                            <span className="font-bold text-primary">
                                                {formatCurrency(calculateTotal(
                                                    groupedData.filter(g => g.pontoExtraId === selectedPontoExtra)
                                                        .flatMap(g => g.registros)
                                                ))}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">Registros:</span>
                                            <span className="font-bold">
                                                {groupedData.filter(g => g.pontoExtraId === selectedPontoExtra)
                                                    .flatMap(g => g.registros).length}
                                            </span>
                                        </div>
                                    </div>
                                )}

                                {/* Payment type summary */}
                                {checkPermission(['VIEW_CAIXA', 'GERENCIAR_CAIXA']) && selectedTipo && (
                                    <div className="bg-base-100 rounded-lg p-2">
                                        <div className="text-xs font-medium text-info mb-1 flex items-center gap-1">
                                            {getPaymentIcon(tiposPagamento.find(t => t.id === selectedTipo)?.nome || '')}
                                            <span>{tiposPagamento.find(t => t.id === selectedTipo)?.nome || selectedTipo}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">Total {tiposPagamento.find(t => t.id === selectedTipo)?.nome || selectedTipo}:</span>
                                            <span className="font-bold text-primary">
                                                {formatCurrency(
                                                    groupedData.flatMap(g => g.registros)
                                                        .filter(r => r.tipo_pagamento_id === selectedTipo)
                                                        .reduce((sum, r) => {
                                                            let valor = 0;
                                                            if (typeof r.valor === 'string') {
                                                                valor = parseFloat(r.valor.replace(/\./g, '').replace(',', '.')) || 0;
                                                            } else {
                                                                valor = r.valor || 0;
                                                            }
                                                            return sum + valor;
                                                        }, 0)
                                                )}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs">% do Total:</span>
                                            <span className="font-bold">
                                                {(
                                                    groupedData.flatMap(g => g.registros)
                                                        .filter(r => r.tipo_pagamento_id === selectedTipo)
                                                        .reduce((sum, r) => {
                                                            let valor = 0;
                                                            if (typeof r.valor === 'string') {
                                                                valor = parseFloat(r.valor.replace(/\./g, '').replace(',', '.')) || 0;
                                                            } else {
                                                                valor = r.valor || 0;
                                                            }
                                                            return sum + valor;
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
                                                        ...groupedData.flatMap(g => g.registros).map(registro => {
                                                            if (typeof registro.valor === 'string') {
                                                                return parseFloat(registro.valor.replace(/\./g, '').replace(',', '.')) || 0;
                                                            } else {
                                                                return registro.valor || 0;
                                                            }
                                                        }),
                                                        0
                                                    ))}
                                                </span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className="text-xs">Pontos Extras Ativos:</span>
                                                <span className="font-bold">
                                                    {new Set(groupedData.map(g => g.pontoExtraId)).size}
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
                                        <div className="badge badge-sm">{group.pontoExtraNome}</div>
                                        <div className="badge badge-sm badge-ghost">{group.lojaNome}</div>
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
                                                            <td>{registro.descricao || '-'}</td>
                                                            <td className="font-medium">{formatCurrency(registro.valor)}</td>
                                                            <td>
                                                                <div className="flex items-center gap-1">
                                                                    {getPaymentIcon(registro.tipoPagamento?.nome)}
                                                                    <span>{registro.tipoPagamento?.nome || '-'}</span>
                                                                </div>
                                                            </td>
                                                            <td>{registro.categoriaPagamento?.nome || '-'}</td>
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
                            <p className="text-gray-500">Nenhum registro de caixa ponto extra encontrado</p>
                        </div>
                    )}
                </div>
            )}

            {/* Edit Modal */}
            {modalOpen && (
                console.log('pontosExtras being passed to modal:', pontosExtras),
                console.log('selectedLoja:', selectedLoja),
                console.log('lojas:', lojas),

                <RegistroCaixaPontoExtraModal
                    isOpen={modalOpen}
                    onClose={() => handleCloseModal(false)}
                    registroCaixaPontoExtra={modalData && !modalData.batchEdit ? modalData : null}
                    multipleEntries={modalData?.batchEdit || false}
                    initialRegistros={modalData?.batchEdit ? modalData.initialRegistros : []}
                    onSave={() => handleCloseModal(true)}
                    tiposPagamento={tiposPagamento}
                    categoriasPagamento={categoriasPagamento}
                    lojas={lojas}
                    pontosExtras={pontosExtras}
                    userId={user?.id}
                    isSistema={false}
                    allowEditSistema={checkPermission(['EDIT_SISTEMA_CAIXA', 'ADMIN'])}
                />
            )}
        </div>
    );
}


