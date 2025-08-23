import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { FaPlus, FaFilter } from 'react-icons/fa';
import Loading from '../../components/Loading';
import RegistroDespesaPontoExtraModal from '../../components/modal/RegistroDespesaPontoExtraModal';
import ComprovanteModal from '../../components/modal/ComprovanteModal';
import { useRegistroDespesaPontoExtra } from '../../hooks/useRegistroDespesaPontoExtra';
import { useLojas } from '../../hooks/useLojas';
import { useCategoriaDespesa } from '../../hooks/useCategoriaDespesa';
import { useTipoDespesa } from '../../hooks/useTipoDespesa';
import { usePontoExtra } from '../../hooks/usePontoExtra'; // New hook for Ponto Extra
import { usePermissions } from '../../hooks/usePermissions';
import { calculateDateSummaries, formatCurrency, getDateRangeForFilter } from '../../utils/formattDateCurrency';
import { useDebounce } from '../../hooks/useDebounce';
import { toast } from 'react-toastify';

// Import the components
import DateFilterButtons from '../../components/filters/DateFilterButtons';
import SummaryCards from '../../components/summary/SummaryCards';
import FiltersPanel from '../../components/filters/FiltersPanel';
import DespesaPontoExtraGroupItem from '../../components/despesa/DespesaPontoExtraGroupItem';

export default function RegistroDespesaPontoExtraPage() {
    // Custom hooks
    const { user, checkPermission } = usePermissions();
    const {
        registrosDespesaPontoExtra,
        isLoading,
        deleteRegistroDespesaPontoExtra,
        deleteManyRegistrosDespesaPontoExtra,
        refetchRegistrosDespesaPontoExtra,
        filterRegistrosDespesaPontoExtra,
        useComprovantePontoExtraUrl // Get the custom hook for comprovante URLs
    } = useRegistroDespesaPontoExtra();
    const { lojas } = useLojas();
    const { categoriasDespesa } = useCategoriaDespesa();
    const { tiposDespesa } = useTipoDespesa();
    const { pontosExtras } = usePontoExtra(); // New hook for fetching pontos extras

    // Filters state
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedLoja, setSelectedLoja] = useState('');
    const [selectedTipo, setSelectedTipo] = useState('');
    const [selectedCategoria, setSelectedCategoria] = useState('');
    const [selectedPontoExtra, setSelectedPontoExtra] = useState(''); // New filter for ponto extra
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [dateFilter, setDateFilter] = useState('');
    const [searchInputValue, setSearchInputValue] = useState('');
    const [selectedYears, setSelectedYears] = useState([new Date().getFullYear()]);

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
        useComprovantePontoExtraUrl(currentComprovanteId);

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

    // Handle year filter changes
    const handleYearToggle = useCallback((year) => {
        setSelectedYears(prev => {
            const isSelected = prev.includes(year);
            let newYears;

            if (isSelected) {
                // Remove year if already selected
                newYears = prev.filter(y => y !== year);
            } else {
                // Add year if not selected
                newYears = [...prev, year];
            }

            // If multiple years selected, clear date filters
            if (newYears.length > 1) {
                setDateFilter('');
                setStartDate('');
                setEndDate('');
            }

            return newYears;
        });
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
        if (!registrosDespesaPontoExtra) return [];

        // Start with all records
        let filtered = [...registrosDespesaPontoExtra];

        // Apply search filter if provided
        if (searchQuery.trim()) {
            filtered = filterRegistrosDespesaPontoExtra(searchQuery);
            console.log('After search filter:', filtered.length);
        }

        // Apply date filter ONLY if both dates are provided AND we have only one year selected
        if (startDate && endDate && selectedYears.length === 1) {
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
        }

        // Apply year filter if multiple years selected or no date filter
        if (selectedYears.length > 0 && (!startDate || !endDate || selectedYears.length > 1)) {
            filtered = filtered.filter(registro => {
                const dateStr = registro.data.split('T')[0];
                const registroDate = new Date(`${dateStr}T12:00:00`);
                const registroYear = registroDate.getFullYear();

                return selectedYears.includes(registroYear);
            });
            console.log('After year filter:', filtered.length);
        }

        // Apply loja filter if selected
        if (selectedLoja) {
            filtered = filtered.filter(registro =>
                registro.loja_id === selectedLoja || registro.loja?.id === selectedLoja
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

        // Apply ponto extra filter if selected
        if (selectedPontoExtra) {
            filtered = filtered.filter(registro =>
                registro.ponto_extra_id === selectedPontoExtra ||
                registro.pontosExtras?.id === selectedPontoExtra
            );
            console.log('After ponto extra filter:', filtered.length);
        }

        // Group by date and loja - FIXED VERSION
        const grouped = filtered.reduce((acc, registro) => {
            // Extract just the date part from the ISO string
            const datePart = registro.data.split('T')[0];

            // Create a date object with noon time to avoid timezone issues
            const dateObj = new Date(`${datePart}T12:00:00`);

            // Format the date for display using the browser's locale
            const date = dateObj.toLocaleDateString('pt-BR');

            const lojaId = registro.loja_id || registro.loja?.id;
            const lojaNome = registro.loja?.nome || 'Loja Desconhecida';
            const pontoExtraId = registro.ponto_extra_id || registro.pontosExtras?.id;
            const pontoExtraNome = registro.pontosExtras?.nome || 'Ponto Extra Desconhecido';
            const key = `${date}-${lojaId}-${pontoExtraId}`;

            if (!acc[key]) {
                acc[key] = {
                    id: key,
                    date,
                    lojaId,
                    lojaNome,
                    pontoExtraId,
                    pontoExtraNome,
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
    }, [registrosDespesaPontoExtra, searchQuery, startDate, endDate, selectedLoja, selectedTipo, selectedCategoria, selectedPontoExtra, selectedYears, filterRegistrosDespesaPontoExtra]);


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
        setSelectedPontoExtra('');
        setStartDate('');
        setEndDate('');
        setDateFilter('all');
        setSelectedYears([new Date().getFullYear()]);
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

        // Check if there are any pontos extras available
        if (!pontosExtras || pontosExtras.length === 0) {
            toast.warning('Você precisa cadastrar um ponto extra antes de registrar despesas');
            return;
        }

        setModalData(null);
        setModalOpen(true);
    }, [checkPermission, pontosExtras]);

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
            ponto_extra_id: registro.pontosExtras?.id || registro.ponto_extra_id,
            // Make sure valor is a number
            valor: typeof registro.valor === 'string'
                ? parseFloat(registro.valor.replace(/\./g, '').replace(',', '.'))
                : registro.valor,
            // Include comprovante URL if available
            comprovanteUrl: registro.comprovante ? comprovanteThumbnails[registro.comprovante] : null
        };

        console.log("Editing registro:", formattedRegistro);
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
                ponto_extra_id: registro.pontosExtras?.id || registro.ponto_extra_id,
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
            pontoExtraId: group.pontoExtraId,
            date: group.date
        });
        setModalOpen(true);
    }, [checkPermission, comprovanteThumbnails]);

    // Close modal handler
    const handleCloseModal = useCallback((shouldRefresh = false) => {
        setModalOpen(false);
        setModalData(null);

        if (shouldRefresh) {
            refetchRegistrosDespesaPontoExtra();
        }
    }, [refetchRegistrosDespesaPontoExtra]);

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
                await deleteRegistroDespesaPontoExtra(id);

                toast.update(loadingToast, {
                    render: 'Registro de despesa excluído com sucesso',
                    type: 'success',
                    isLoading: false,
                    autoClose: 3000
                });

                refetchRegistrosDespesaPontoExtra();
            } catch (error) {
                console.error('Error deleting registro despesa ponto extra:', error);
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
    }, [checkPermission, deleteRegistroDespesaPontoExtra, refetchRegistrosDespesaPontoExtra]);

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
                await deleteManyRegistrosDespesaPontoExtra(ids);

                // Update toast to success
                toast.update(loadingToast, {
                    render: `${registros.length} registros de despesa excluídos com sucesso`,
                    type: "success",
                    isLoading: false,
                    autoClose: 3000
                });

                refetchRegistrosDespesaPontoExtra();
            } catch (error) {
                console.error('Error deleting multiple registros despesa ponto extra:', error);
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
    }, [checkPermission, deleteManyRegistrosDespesaPontoExtra, refetchRegistrosDespesaPontoExtra]);

    // Calculate summary data for cards
    const summaryData = useMemo(() => {
        const filteredRegistros = groupedData.flatMap(group => group.registros);
        return calculateDateSummaries(filteredRegistros);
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
            <h2 className="text-xl md:text-2xl font-bold my-3 text-center">Despesas de Pontos Extras</h2>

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
                    pageName="despesa-ponto-extra"
                    // Additional props for ponto extra
                    selectedPontoExtra={selectedPontoExtra}
                    pontosExtras={pontosExtras}
                    onPontoExtraChange={setSelectedPontoExtra}
                    // Year filter props
                    selectedYears={selectedYears}
                    onYearToggle={handleYearToggle}
                    registros={registrosDespesaPontoExtra}
                    onDateFilterChange={handleDateFilterChange}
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
                            <DespesaPontoExtraGroupItem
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
                <RegistroDespesaPontoExtraModal
                    isOpen={modalOpen}
                    onClose={() => handleCloseModal(false)}
                    registroDespesaPontoExtra={modalData && !modalData.batchEdit ? modalData : null}  // <-- Fixed prop name
                    multipleEntries={modalData?.batchEdit || false}
                    initialRegistros={modalData?.batchEdit ? modalData.initialRegistros : []}
                    onSave={() => handleCloseModal(true)}
                    categoriasDespesa={categoriasDespesa}
                    tiposDespesa={tiposDespesa}
                    lojas={lojas}
                    pontosExtras={pontosExtras}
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

