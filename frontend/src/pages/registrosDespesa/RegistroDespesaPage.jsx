import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { FaPlus, FaFilter } from 'react-icons/fa';
import Loading from '../../components/Loading';
import RegistroDespesaModal from '../../components/modal/RegistroDespesaModal';
import DeleteModal from '../../components/modal/DeleteModal';
import ComprovanteModal from '../../components/modal/ComprovanteModal';
import { useRegistroDespesa } from '../../hooks/useRegistroDespesa';
import { useLojas } from '../../hooks/useLojas';
import { useCategoriaDespesa } from '../../hooks/useCategoriaDespesa';
import { useTipoDespesa } from '../../hooks/useTipoDespesa';
import { usePermissions } from '../../hooks/usePermissions';
import { calculateDateSummaries, formatCurrency, getDateRangeForFilter } from '../../utils/formattDateCurrency';
import { useDebounce } from '../../hooks/useDebounce';
import { toast } from 'react-toastify';
import { confirmToastObject } from '../../utils/toastObject';

// Import the new components
import SummaryCards from '../../components/summary/SummaryCards';
import DespesaGroupItem from '../../components/despesa/DespesaGroupItem';

export default function RegistroDespesaPage() {
    // Custom hooks
    const { user, checkPermission } = usePermissions();
    const {
        registrosDespesa,
        isLoading,
        deleteRegistroDespesa,
        refetchRegistrosDespesa,
        filterRegistrosDespesa,
        useComprovanteUrl // Get the custom hook for comprovante URLs
    } = useRegistroDespesa();
    const { lojas } = useLojas();
    const { categoriasDespesa } = useCategoriaDespesa();
    const { tiposDespesa } = useTipoDespesa();

    // Filters state
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedLoja, setSelectedLoja] = useState('');
    const [selectedTipo, setSelectedTipo] = useState('');
    const [selectedCategoria, setSelectedCategoria] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [dateFilter, setDateFilter] = useState('');
    const [searchInputValue, setSearchInputValue] = useState('');
    const [selectedYears, setSelectedYears] = useState([new Date().getFullYear()]); // Year filter state

    // UI state
    const [expandedGroups, setExpandedGroups] = useState({});
    const [expandAll, setExpandAll] = useState(false);

    // Modal states
    const [modalOpen, setModalOpen] = useState(false);
    const [modalData, setModalData] = useState(null);

    // Comprovante states
    const [comprovanteThumbnails, setComprovanteThumbnails] = useState({});
    const [currentComprovanteId, setCurrentComprovanteId] = useState(null);
    const [isComprovanteModalOpen, setIsComprovanteModalOpen] = useState(false);

    // Use the useComprovanteUrl hook to get the URL for the current comprovante
    const { data: currentComprovanteUrl, isLoading: isLoadingComprovante } =
        useComprovanteUrl(currentComprovanteId);

    // Update thumbnails cache when a new comprovante URL is loaded
    useEffect(() => {
        if (currentComprovanteUrl && currentComprovanteId) {
            setComprovanteThumbnails(prev => ({
                ...prev,
                [currentComprovanteId]: currentComprovanteUrl
            }));
        }
    }, [currentComprovanteUrl, currentComprovanteId]);

    // Handle date filter changes
    const handleDateFilterChange = useCallback((filter) => {
        setDateFilter(filter);
        const { startDate: newStartDate, endDate: newEndDate } = getDateRangeForFilter(filter);
        setStartDate(newStartDate);
        setEndDate(newEndDate);

        // Add debug logging
        console.log(`Date filter changed to: ${filter}`);
        console.log(`New date range: ${newStartDate} to ${newEndDate}`);

        // If it's a custom filter but no dates are set, don't apply filtering
        if (filter === 'custom' && (!newStartDate || !newEndDate)) {
            console.log('Custom filter with empty dates - not filtering');
        }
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

    // Debounced search - properly implemented
    const debouncedSearch = useDebounce((value) => {
        setSearchQuery(value);
    }, 300);

    const handleSearchChange = (value) => {
        setSearchInputValue(value);
        debouncedSearch(value);
    };

    // Group registros by date and loja
    const groupedData = useMemo(() => {
        if (!registrosDespesa) return [];

        // Start with all records
        let filtered = [...registrosDespesa];

        // Apply search filter if provided
        if (searchQuery.trim()) {
            filtered = filterRegistrosDespesa(searchQuery);
            console.log('After search filter:', filtered.length);
        }

        // Apply date filter ONLY if both dates are provided and no specific years are selected
        // If years are specifically selected, skip date range filter to avoid conflicts
        if (startDate && endDate && selectedYears.length === 1 && selectedYears.includes(new Date().getFullYear())) {
            // Only apply date filter if just current year is selected (normal date filtering)
            console.log(`Filtering by date range: ${startDate} to ${endDate}`);

            // Create date objects with fixed time to avoid timezone issues
            const start = new Date(`${startDate}T00:00:00`);
            const end = new Date(`${endDate}T23:59:59`);

            filtered = filtered.filter(registro => {
                // Parse the date from the registro, handling timezone issues
                const dateStr = registro.data.split('T')[0];
                const registroDate = new Date(`${dateStr}T12:00:00`);

                const isInRange = registroDate >= start && registroDate <= end;
                return isInRange;
            });

            console.log('After date filter:', filtered.length);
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
                registro.lojaId === selectedLoja || registro.loja?.id === selectedLoja
            );
            console.log('After loja filter:', filtered.length);
        }

        // Apply tipo filter if selected
        if (selectedTipo) {
            filtered = filtered.filter(registro =>
                registro.tipo_despesa_id === selectedTipo ||
                registro.tipoDespesa?.id === selectedTipo
            );
            console.log('After tipo filter:', filtered.length);
        }

        // Apply categoria filter if selected
        if (selectedCategoria) {
            filtered = filtered.filter(registro =>
                registro.categoria_despesa_id === selectedCategoria ||
                registro.categoriaDespesa?.id === selectedCategoria
            );
            console.log('After categoria filter:', filtered.length);
        }

        // Group by date and loja - FIXED VERSION
        const grouped = filtered.reduce((acc, registro) => {
            // Extract just the date part from the ISO string
            const datePart = registro.data.split('T')[0];

            // Create a date object with noon time to avoid timezone issues
            const dateObj = new Date(`${datePart}T12:00:00`);

            // Format the date for display using the browser's locale
            const date = dateObj.toLocaleDateString('pt-BR');

            const lojaId = registro.lojaId || registro.loja?.id;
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
    }, [registrosDespesa, searchQuery, startDate, endDate, selectedLoja, selectedTipo, selectedCategoria, selectedYears, filterRegistrosDespesa]);


    // Calculate totals for each group
    const groupTotals = useMemo(() => {
        return groupedData.map(group => {
            // Calculate total with proper decimal handling
            const total = group.registros.reduce((sum, registro) => {
                // Handle both string and number values
                let valorAsNumber = 0;
                if (typeof registro.valor === 'string') {
                    valorAsNumber = parseFloat(registro.valor.replace(/\./g, '').replace(',', '.')) || 0;
                } else {
                    valorAsNumber = registro.valor || 0;
                }

                // Convert to cents to avoid floating point issues
                const valorInCents = Math.round((valorAsNumber) * 100);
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
        setSearchInputValue('');
        setSelectedLoja('');
        setSelectedTipo('');
        setSelectedCategoria('');
        setStartDate('');
        setEndDate('');
        setDateFilter('');
        setSelectedYears([new Date().getFullYear()]); // Reset to current year only
        // Reset search input if it's a controlled component
        const searchInput = document.querySelector('input[placeholder="Buscar..."]');
        if (searchInput) searchInput.value = '';
    }, []);

    // Handle view comprovante - Updated to use the useComprovanteUrl hook
    const handleViewComprovante = useCallback((registro) => {
        console.log('View comprovante clicked for registro:', registro);
        if (!registro.comprovante) return;

        // Set the current comprovante ID to trigger the useComprovanteUrl hook
        setCurrentComprovanteId(registro.comprovante);

        // Open the modal
        setIsComprovanteModalOpen(true);
    }, []);

    // HANDLERS FOR MODALS

    // Open modal for new registro
    const handleNewRegistro = useCallback(() => {
        if (!checkPermission(['CREATE_DESPESA', 'ADMIN', 'GERENCIAR_DESPESAS'])) {
            toast.warning('Você não tem permissão para criar despesas');
            return;
        }

        setModalData(null);
        setModalOpen(true);
    }, [checkPermission]);

    // Open modal for editing a registro
    const handleEditRegistro = useCallback((registro) => {
        if (!checkPermission(['EDIT_DESPESA', 'ADMIN', 'GERENCIAR_DESPESAS'])) {
            toast.warning('Você não tem permissão para editar despesas');
            return;
        }

        // Format the data properly before passing to modal
        const formattedRegistro = {
            ...registro,
            // Ensure these fields are properly set for the modal
            id: registro.id,
            tipo_despesa_id: registro.tipoDespesa?.id || registro.tipo_despesa_id,
            categoria_despesa_id: registro.categoriaDespesa?.id || registro.categoria_despesa_id,
            loja_id: registro.loja?.id || registro.loja_id,
            // Make sure valor is a number
            valor: typeof registro.valor === 'string'
                ? parseFloat(registro.valor.replace(/\./g, '').replace(',', '.'))
                : registro.valor,
            // Include comprovante URL if available
            comprovanteUrl: registro.comprovante_id ? comprovanteThumbnails[registro.comprovante_id] : null
        };

        setModalData(formattedRegistro);
        setModalOpen(true);
    }, [checkPermission, comprovanteThumbnails]);

    // Open modal for batch editing
    const handleBatchEdit = useCallback((group) => {
        if (!checkPermission(['EDIT_DESPESA', 'ADMIN', 'GERENCIAR_DESPESAS'])) {
            toast.warning('Você não tem permissão para editar despesas');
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
                tipo_despesa_id: registro.tipoDespesa?.id || registro.tipo_despesa_id,
                categoria_despesa_id: registro.categoriaDespesa?.id || registro.categoria_despesa_id,
                loja_id: registro.loja?.id || registro.loja_id,
                // Format the display value for the modal
                displayValue: typeof registro.valor === 'number'
                    ? registro.valor.toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    })
                    : registro.valor,
                // Include comprovante URL if available
                comprovanteUrl: registro.comprovante_id ? comprovanteThumbnails[registro.comprovante_id] : null
            })),
            // Include metadata about the group
            lojaId: group.lojaId,
            date: group.date
        });
        setModalOpen(true);
    }, [checkPermission, comprovanteThumbnails]);

    // Close modal handler
    const handleCloseModal = useCallback((shouldRefresh = false) => {
        setModalOpen(false);
        setModalData(null);

        if (shouldRefresh) {
            refetchRegistrosDespesa();
        }
    }, [refetchRegistrosDespesa]);

    // Confirm delete handler
    const confirmDelete = useCallback(async (id) => {
        try {
            await deleteRegistroDespesa(id);
            toast.success('Registro de despesa excluído com sucesso');
            refetchRegistrosDespesa();
        } catch (error) {
            console.error('Error deleting registro despesa:', error);
            toast.error('Erro ao excluir registro de despesa');
        }
    }, [deleteRegistroDespesa, refetchRegistrosDespesa]);

    // Confirm multi-delete handler
    const confirmMultiDelete = useCallback(async (registros) => {
        if (!registros.length) return;

        try {
            // Show loading toast
            const loadingToast = toast.loading(`Excluindo ${registros.length} registros...`);

            // Process deletions sequentially to avoid overwhelming the server
            for (const registro of registros) {
                await deleteRegistroDespesa(registro.id);
            }

            // Update toast to success
            toast.update(loadingToast, {
                render: `${registros.length} registros de despesa excluídos com sucesso`,
                type: "success",
                isLoading: false,
                autoClose: 3000
            });

            refetchRegistrosDespesa();
        } catch (error) {
            console.error('Error deleting multiple registros despesa:', error);
            toast.error('Erro ao excluir registros de despesa');
        }
    }, [deleteRegistroDespesa, refetchRegistrosDespesa]);

    // Delete handlers
    const handleDeleteClick = useCallback((registro) => {
        if (!checkPermission(['DELETE_DESPESA', 'ADMIN', 'GERENCIAR_DESPESAS'])) {
            toast.warning('Você não tem permissão para excluir despesas');
            return;
        }

        toast.warn(
            <div>
                <p>Tem certeza que deseja excluir a despesa "{registro.descricao}"?</p>
                <p className="text-xs mt-1">Esta ação não pode ser desfeita.</p>
                <div className="flex justify-end mt-2 gap-2">
                    <button
                        className="btn btn-xs btn-outline"
                        onClick={() => toast.dismiss()}
                    >
                        Cancelar
                    </button>
                    <button
                        className="btn btn-xs btn-error"
                        onClick={() => {
                            toast.dismiss();
                            confirmDelete(registro.id);
                        }}
                    >
                        Excluir
                    </button>
                </div>
            </div>,
            confirmToastObject
        );
    }, [checkPermission, confirmDelete]);

    const handleMultiDeleteClick = useCallback((group) => {
        if (!checkPermission(['DELETE_DESPESA', 'ADMIN', 'GERENCIAR_DESPESAS'])) {
            toast.warning('Você não tem permissão para excluir despesas');
            return;
        }

        toast.warn(
            <div>
                <p>Tem certeza que deseja excluir todos os {group.registros.length} registros deste dia desta loja?</p>
                <p className="text-xs mt-1">Esta ação não pode ser desfeita.</p>
                <div className="flex justify-end mt-2 gap-2">
                    <button
                        className="btn btn-xs btn-outline"
                        onClick={() => toast.dismiss()}
                    >
                        Cancelar
                    </button>
                    <button
                        className="btn btn-xs btn-error"
                        onClick={() => {
                            toast.dismiss();
                            confirmMultiDelete(group.registros);
                        }}
                    >
                        Excluir
                    </button>
                </div>
            </div>,
            confirmToastObject
        );
    }, [checkPermission, confirmMultiDelete]);

    // Calculate summary data for cards
    const summaryData = useMemo(() => {
        return calculateDateSummaries(groupedData.flatMap(group => group.registros));
    }, [groupedData]);

    // Calculate grand total
    const grandTotal = useMemo(() => {
        return groupTotals.reduce((sum, group) => sum + group.total, 0);
    }, [groupTotals]);

    // Permission checks
    const canCreate = checkPermission(['CREATE_DESPESA', 'ADMIN', 'GERENCIAR_DESPESAS']);
    const canEdit = checkPermission(['EDIT_DESPESA', 'ADMIN', 'GERENCIAR_DESPESAS']);
    const canDelete = checkPermission(['DELETE_DESPESA', 'ADMIN', 'GERENCIAR_DESPESAS']);

    return (
        <div className="p-2 md:p-4 max-w-screen-lg mx-auto">
            <h2 className="text-xl md:text-2xl font-bold my-3 text-center">Registros de Despesas</h2>

            {/* Summary Cards */}
            <SummaryCards summaryData={summaryData} />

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
                        <FaPlus className="mr-1" /> Nova Despesa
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

                        {/* Tipo Despesa Filter */}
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
                                {tiposDespesa.map(tipo => (
                                    <option key={tipo.id} value={tipo.id}>
                                        {tipo.descricao}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Categoria Despesa Filter */}
                        <div className="form-control">
                            <select
                                className="select select-bordered select-sm min-w-[150px] w-auto"
                                value={selectedCategoria}
                                onChange={(e) => setSelectedCategoria(e.target.value)}
                            >
                                <option value="">Todas as Categorias</option>
                                {categoriasDespesa.map(categoria => (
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

            {/* Results Summary */}
            <div className="card bg-base-200 shadow-sm mb-4">
                <div className="card-body p-3">
                    <div className="flex justify-between items-center">
                        <h3 className="text-sm font-medium">Resultados</h3>
                        <div className="text-sm">
                            <span className="font-bold">{groupTotals.length}</span> grupos |
                            <span className="font-bold ml-1">{groupTotals.reduce((sum, group) => sum + group.registros.length, 0)}</span> registros |
                            <span className="font-bold ml-1 text-error">{formatCurrency(grandTotal)}</span>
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
                            <DespesaGroupItem
                                key={group.id}
                                group={group}
                                isExpanded={expandedGroups[group.id] || false}
                                onToggle={() => toggleGroup(group.id)}
                                onEdit={() => handleBatchEdit(group)}
                                onDelete={() => handleMultiDeleteClick(group)}
                                onEditItem={handleEditRegistro}
                                onDeleteItem={handleDeleteClick}
                                onViewComprovante={handleViewComprovante}
                                canEdit={canEdit}
                                canDelete={canDelete}
                                comprovanteThumbnails={comprovanteThumbnails}
                            />
                        ))
                    ) : (
                        <div className="text-center py-6">
                            <p className="text-gray-500">Nenhum registro de despesa encontrado</p>
                        </div>
                    )}
                </div>
            )}

            {/* Edit Modal */}
            {modalOpen && (
                <RegistroDespesaModal
                    isOpen={modalOpen}
                    onClose={() => handleCloseModal(false)}
                    registroDespesa={modalData && !modalData.batchEdit ? modalData : null}
                    multipleEntries={modalData?.batchEdit || false}
                    initialRegistros={modalData?.batchEdit ? modalData.initialRegistros : []}
                    onSave={() => handleCloseModal(true)}
                    categoriasDespesa={categoriasDespesa}
                    tiposDespesa={tiposDespesa}
                    lojas={lojas}
                    userId={user?.id}
                />
            )}

            {/* Comprovante Modal */}
            {isComprovanteModalOpen && (
                <ComprovanteModal
                    isOpen={isComprovanteModalOpen}
                    onClose={() => {
                        setIsComprovanteModalOpen(false);
                        setCurrentComprovanteId(null);
                    }}
                    imageUrl={currentComprovanteUrl}
                    isLoading={isLoadingComprovante}
                />
            )}
        </div>
    );
}





