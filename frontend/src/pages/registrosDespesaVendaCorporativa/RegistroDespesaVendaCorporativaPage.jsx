import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { FaPlus, FaFilter } from 'react-icons/fa';
import Loading from '../../components/Loading';
import RegistroDespesaVendaCorporativaModal from '../../components/modal/RegistroDespesaVendaCorporativaModal';
import ComprovanteModal from '../../components/modal/ComprovanteModal';
import { useRegistroDespesaVendaCorporativa } from '../../hooks/useRegistroDespesaVendaCorporativa';
import { useLojas } from '../../hooks/useLojas';
import { useCategoriaDespesa } from '../../hooks/useCategoriaDespesa';
import { useTipoDespesa } from '../../hooks/useTipoDespesa';
import { useVendaCorporativa } from '../../hooks/useVendaCorporativa';
import { usePermissions } from '../../hooks/usePermissions';
import { calculateDateSummaries, formatCurrency, getDateRangeForFilter, parseCurrencyValue } from '../../utils/formattDateCurrency';
import { useDebounce } from '../../hooks/useDebounce';
import { toast } from 'react-toastify';

// Import the components
import DateFilterButtons from '../../components/filters/DateFilterButtons';
import SummaryCards from '../../components/summary/SummaryCards';
import FiltersPanel from '../../components/filters/FiltersPanel';
import DespesaGroupItem from '../../components/despesa/DespesaGroupItem';

export default function RegistroDespesaVendaCorporativaPage() {
    // Custom hooks
    const { user, checkPermission } = usePermissions();
    const {
        registrosDespesaVendaCorporativa,
        isLoading,
        deleteRegistroDespesaVendaCorporativa,
        deleteManyRegistrosDespesaVendaCorporativa,
        refetchRegistrosDespesaVendaCorporativa,
        filterRegistrosDespesaVendaCorporativa,
        useComprovanteVendaCorporativaUrl
    } = useRegistroDespesaVendaCorporativa();
    const { lojas } = useLojas();
    const { categoriasDespesa } = useCategoriaDespesa();
    const { tiposDespesa } = useTipoDespesa();
    const { vendasCorporativas } = useVendaCorporativa();

    // Filters state
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedLoja, setSelectedLoja] = useState('');
    const [selectedTipo, setSelectedTipo] = useState('');
    const [selectedCategoria, setSelectedCategoria] = useState('');
    const [selectedVendaCorporativa, setSelectedVendaCorporativa] = useState('');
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
        useComprovanteVendaCorporativaUrl(currentComprovanteId);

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
        if (!registrosDespesaVendaCorporativa) return [];

        // Start with all records
        let filtered = [...registrosDespesaVendaCorporativa];

        // Apply search filter if provided
        if (searchQuery.trim()) {
            filtered = filterRegistrosDespesaVendaCorporativa(searchQuery);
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

        // Apply venda corporativa filter if selected
        if (selectedVendaCorporativa) {
            filtered = filtered.filter(registro =>
                registro.venda_corporativa_id === selectedVendaCorporativa ||
                registro.vendaCorporativa?.id === selectedVendaCorporativa
            );
            console.log('After venda corporativa filter:', filtered.length);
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
    }, [registrosDespesaVendaCorporativa, searchQuery, startDate, endDate, selectedLoja, selectedTipo, selectedCategoria, selectedVendaCorporativa, selectedYears, filterRegistrosDespesaVendaCorporativa]);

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
        setSelectedVendaCorporativa('');
        setStartDate('');
        setEndDate('');
        setDateFilter('all');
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

        // Check if there are any vendas corporativas available
        if (!vendasCorporativas || vendasCorporativas.length === 0) {
            toast.warning('Você precisa cadastrar uma venda corporativa antes de registrar despesas');
            return;
        }

        setModalData(null);
        setModalOpen(true);
    }, [checkPermission, vendasCorporativas]);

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
            venda_corporativa_id: registro.vendaCorporativa?.id || registro.venda_corporativa_id,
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
                venda_corporativa_id: registro.vendaCorporativa?.id || registro.venda_corporativa_id,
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
            refetchRegistrosDespesaVendaCorporativa();
        }
    }, [refetchRegistrosDespesaVendaCorporativa]);

    // Delete handlers with toast confirmation instead of modal
    const handleDeleteClick = useCallback((registro) => {
        if (!checkPermission(['DELETE_DESPESA', 'ADMIN', 'GERENCIAR_DESPESAS'])) {
            toast.warning('Você não tem permissão para excluir despesas');
            return;
        }

        // Define confirmDelete inside the callback
        const confirmDelete = async (id) => {
            if (!id) return;

            try {
                const loadingToast = toast.loading('Excluindo registro...');
                await deleteRegistroDespesaVendaCorporativa(id);

                toast.update(loadingToast, {
                    render: 'Registro de despesa excluído com sucesso',
                    type: 'success',
                    isLoading: false,
                    autoClose: 3000
                });

                refetchRegistrosDespesaVendaCorporativa();
            } catch (error) {
                console.error('Error deleting registro despesa venda corporativa:', error);
                toast.error('Erro ao excluir registro de despesa');
            }
        };

        // Use toast for confirmation instead of modal
        toast.info(
            <div>
                <p className="mb-2">Tem certeza que deseja excluir a despesa "{registro.descricao}"?</p>
                <div className="flex justify-end gap-2">
                    <button
                        className="btn btn-xs btn-ghost"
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
            {
                position: "top-center",
                autoClose: false,
                closeOnClick: false,
                draggable: false,
                closeButton: false,
                toastId: "delete-confirm"
            }
        );
    }, [checkPermission, deleteRegistroDespesaVendaCorporativa, refetchRegistrosDespesaVendaCorporativa]);




    const handleMultiDeleteClick = useCallback((group) => {
        if (!checkPermission(['DELETE_DESPESA', 'ADMIN', 'GERENCIAR_DESPESAS'])) {
            toast.warning('Você não tem permissão para excluir despesas');
            return;
        }

        // Define confirmMultiDelete inside the callback
        const confirmMultiDelete = async (registros) => {
            if (!registros.length) return;

            try {
                // Show loading toast
                const loadingToast = toast.loading(`Excluindo ${registros.length} registros...`);

                // Extract IDs for batch deletion
                const ids = registros.map(registro => registro.id);
                await deleteManyRegistrosDespesaVendaCorporativa(ids);

                // Update toast to success
                toast.update(loadingToast, {
                    render: `${registros.length} registros de despesa excluídos com sucesso`,
                    type: "success",
                    isLoading: false,
                    autoClose: 3000
                });

                refetchRegistrosDespesaVendaCorporativa();
            } catch (error) {
                console.error('Error deleting multiple registros despesa venda corporativa:', error);
                toast.error('Erro ao excluir registros de despesa');
            }
        };

        // Use toast for confirmation instead of modal
        toast.info(
            <div>
                <p className="mb-2">Tem certeza que deseja excluir todos os {group.registros.length} registros deste dia desta loja?</p>
                <div className="flex justify-end gap-2">
                    <button
                        className="btn btn-xs btn-ghost"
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
                        Excluir Todos
                    </button>
                </div>
            </div>,
            {
                position: "top-center",
                autoClose: false,
                closeOnClick: false,
                draggable: false,
                closeButton: false,
                toastId: "multi-delete-confirm"
            }
        );
    }, [checkPermission, deleteManyRegistrosDespesaVendaCorporativa, refetchRegistrosDespesaVendaCorporativa]);

    // Calculate summary data for cards based on filtered data (respecting all filters)
    const summaryData = useMemo(() => {
        // Get all filtered records from groupedData
        const filteredRecords = groupedData.flatMap(group => group.registros);
        
        if (filteredRecords.length === 0) {
            return { total: 0, today: 0, week: 0, month: 0 };
        }

        // Calculate total - ensure we're using the proper calculation method
        const total = filteredRecords.reduce((sum, registro) => {
            return sum + parseCurrencyValue(registro.valor);
        }, 0);

        // Calculate date-based summaries using filtered data
        const dateSummaries = calculateDateSummaries(filteredRecords);

        return {
            total,
            ...dateSummaries
        };
    }, [groupedData]);

    // Calculate totals by tipo despesa for summary cards (using filtered data)
    const tipoDespesaTotals = useMemo(() => {
        if (!tiposDespesa) return [];

        // Get all filtered records from groupedData
        const filteredRecords = groupedData.flatMap(group => group.registros);
        
        if (filteredRecords.length === 0) return [];

        // Create a map to store totals by tipo despesa
        const totalsMap = {};

        // Initialize totals for each tipo despesa
        tiposDespesa.forEach(tipo => {
            totalsMap[tipo.id] = {
                id: tipo.id,
                nome: tipo.nome,
                total: 0
            };
        });

        // Calculate totals using the utility function for consistent parsing
        filteredRecords.forEach(registro => {
            const tipoId = registro.tipo_despesa_id || registro.tipoDespesa?.id;
            if (tipoId && totalsMap[tipoId]) {
                totalsMap[tipoId].total += parseCurrencyValue(registro.valor);
            }
        });

        // Convert to array and sort by total (highest first)
        return Object.values(totalsMap).sort((a, b) => b.total - a.total);
    }, [groupedData, tiposDespesa]);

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
            <h2 className="text-xl md:text-2xl font-bold my-3 text-center">Despesas de Vendas Corporativas</h2>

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
                    tiposDespesa={tiposDespesa}
                    categoriasDespesa={categoriasDespesa}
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
                    pageName="despesa-venda-corporativa"
                    // Additional props for venda corporativa
                    selectedVendaCorporativa={selectedVendaCorporativa}
                    vendasCorporativas={vendasCorporativas}
                    onVendaCorporativaChange={setSelectedVendaCorporativa}
                />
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
                <RegistroDespesaVendaCorporativaModal
                    isOpen={modalOpen}
                    onClose={() => handleCloseModal(false)}
                    registroDespesaVendaCorporativa={modalData && !modalData.batchEdit ? modalData : null}
                    multipleEntries={modalData?.batchEdit || false}
                    initialRegistros={modalData?.batchEdit ? modalData.initialRegistros : []}
                    onSave={() => handleCloseModal(true)}
                    categoriasDespesa={categoriasDespesa}
                    tiposDespesa={tiposDespesa}
                    lojas={lojas}
                    vendasCorporativas={vendasCorporativas}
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

