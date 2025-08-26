import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import {
    FaEdit, FaFilter, FaSync, FaRobot, FaExchangeAlt, FaChevronDown, FaChevronUp,
    FaBuilding, FaTrash, FaMoneyBill, FaCreditCard, FaMoneyBillWave, FaCalendarAlt
} from 'react-icons/fa';
import Loading from '../../components/Loading';
import RegistroCaixaVendaCorporativaModal from '../../components/modal/RegistroCaixaVendaCorporativaModal';
import ReconciliationModal from '../../components/modal/ReconciliationModal';
import { useRegistroCaixaVendaCorporativa } from '../../hooks/useRegistroCaixaVendaCorporativa';
import { useLojas } from '../../hooks/useLojas';
import { useTipoPagamento } from '../../hooks/useTipoPagamento';
import { useCategoriaPagamento } from '../../hooks/useCategoriaPagamento';
import { useVendaCorporativa } from '../../hooks/useVendaCorporativa';
import { usePermissions } from '../../hooks/usePermissions';
import {
    calculateDateSummaries,
    formatCurrency,
    getDateRangeForFilter,
    parseCurrencyValue,
    formatDateWithSlashes
} from '../../utils/formattDateCurrency';
import { useDebounce } from '../../hooks/useDebounce';
import { toast } from 'react-toastify';
import AdvancedExportButtons from '../../components/export/AdvancedExportButtons';
import EnhancedDataTable from '../../components/common/EnhancedDataTable';
import DateFilterButtons from '../../components/filters/DateFilterButtons';
import FiltersPanel from '../../components/filters/FiltersPanel';

export default function RegistroCaixaVendaCorporativaSistemaPage() {
    // Custom hooks
    const { user, checkPermission } = usePermissions();
    const {
        systemRegistros,
        isLoadingSystem,
        isReconciling,
        getSystemRegistros,
        reconcileRecords,
        resolveRecordDiscrepancies,
        deleteRegistroCaixaVendaCorporativa,
        deleteManyRegistroCaixaVendaCorporativa,
        updateRegistroCaixaVendaCorporativa,
        updateManyRegistrosCaixaVendaCorporativa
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
    const [selectedYears, setSelectedYears] = useState([new Date().getFullYear()]); // Year filter state

    // UI state
    const [expandedGroups, setExpandedGroups] = useState({});
    const [expandAll, setExpandAll] = useState(false);

    // Modal states
    const [modalOpen, setModalOpen] = useState(false);
    const [modalData, setModalData] = useState(null);
    const [reconciliationModalOpen, setReconciliationModalOpen] = useState(false);
    const [localDiscrepancies, setLocalDiscrepancies] = useState([]);

    // All stores loading state
    const [isLoadingAllStores, setIsLoadingAllStores] = useState(false);
    const [hasLoadedAllStores, setHasLoadedAllStores] = useState(false);
    const [additionalRecords, setAdditionalRecords] = useState([]);

    // Ref to track initial load
    const isInitialLoad = useRef(true);

    // Check if user can manage system records
    const canManageSystem = checkPermission(['ADMIN', 'GERENCIAR_SISTEMA']);

    // Permission checks for VendaCorporativa
    const hasFullAccess = useMemo(() =>
        checkPermission(['ADMIN', 'ALL-REGISTROS-CAIXAS-VENDA-CORPORATIVA']),
        [checkPermission]
    );

    const canViewSummaries = useMemo(() =>
        hasFullAccess || checkPermission(['SUMMARIES-REGISTRO-CAIXA-VENDA-CORPORATIVA', 'ALL-SUMMARIES']),
        [hasFullAccess, checkPermission]
    );

    const canCreate = useMemo(() =>
        hasFullAccess || checkPermission(['ADD-REGISTRO-CAIXA-VENDA-CORPORATIVA']),
        [hasFullAccess, checkPermission]
    );

    const canEdit = useMemo(() =>
        hasFullAccess || checkPermission(['EDIT-REGISTRO-CAIXA-VENDA-CORPORATIVA']),
        [hasFullAccess, checkPermission]
    );

    const canDelete = useMemo(() =>
        hasFullAccess || checkPermission(['DELETE-REGISTRO-CAIXA-VENDA-CORPORATIVA']),
        [hasFullAccess, checkPermission]
    );

    const canExport = useMemo(() =>
        hasFullAccess || checkPermission(['EXPORT-REGISTRO-CAIXA-VENDA-CORPORATIVA']),
        [hasFullAccess, checkPermission]
    );

    // Helper function to set last 30 days date range
    const setLast30DaysRange = useCallback(() => {
        const today = new Date();
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(today.getDate() - 30);

        setStartDate(thirtyDaysAgo.toISOString().split('T')[0]);
        setEndDate(today.toISOString().split('T')[0]);
        setDateFilter('last30');
    }, []);

    // Validate filters helper function
    const validateFilters = useCallback((showToast = true) => {
        // When loading all stores, we don't need a specific store selected
        const isLoadingAllStores = !selectedLoja && !selectedVendaCorporativa;

        // If we're loading a specific store or venda corporativa, make sure one is selected
        if (!isLoadingAllStores && !selectedLoja && !selectedVendaCorporativa) {
            if (showToast) toast.warning('Selecione uma loja ou venda corporativa para carregar os registros do sistema');
            return false;
        }

        if (dateFilter !== 'todos' && dateFilter !== 'all' && (!startDate || !endDate)) {
            if (showToast) toast.warning('Selecione um período para carregar os registros');
            return false;
        }

        return true;
    }, [selectedLoja, selectedVendaCorporativa, dateFilter, startDate, endDate]);

    // Function to load system records
    const loadSystemRecords = useCallback(async (showToasts = true) => {
        if (!validateFilters(!showToasts)) return { success: false };

        try {
            // Create params object
            const params = {
                data_inicio: startDate,
                data_fim: endDate,
                sistema: true
            };

            // Add filters if selected
            if (selectedLoja) {
                params.loja_id = selectedLoja;
            }

            if (selectedVendaCorporativa) {
                params.venda_corporativa_id = selectedVendaCorporativa;
            }

            if (selectedTipo) {
                params.tipo_pagamento_id = selectedTipo;
            }

            if (selectedCategoria) {
                params.categoria_pagamento_id = selectedCategoria;
            }

            console.log("Loading system records with params:", params);

            const result = await getSystemRegistros(params);

            console.log("System records response:", result);

            if (result && result.length > 0) {
                console.log(`Found ${result.length} system records`);
                if (showToasts) {
                    toast.success(`Carregados ${result.length} registros do sistema`);
                }
                return { success: true, data: result };
            } else {
                console.log("No system records found");
                if (showToasts) {
                    if (reconciliationModalOpen) {
                        toast.info('Reconciliação concluída, mas não há registros para exibir com os filtros atuais.');
                    } else {
                        toast.info('Nenhum registro do sistema encontrado para os critérios selecionados');
                    }
                }
                return { success: false, message: 'No records found' };
            }
        } catch (error) {
            console.error('Error loading system records:', error);
            if (showToasts) {
                toast.error('Erro ao carregar registros do sistema: ' + (error.response?.data?.message || error.message));
            }
            return { success: false, error };
        }
    }, [selectedLoja, selectedVendaCorporativa, selectedTipo, selectedCategoria, startDate, endDate, getSystemRegistros, reconciliationModalOpen, validateFilters]);

    // Function to load data from all stores
    // Function to load data from all stores
    const loadAllStoresData = useCallback(async () => {
        if (!validateFilters(false)) return;

        try {
            setIsLoadingAllStores(true);

            const loadingToastId = toast.loading(`Carregando registros de todas as lojas...`);

            // Create a Set of existing record IDs for quick lookup
            const existingRecordIds = new Set(systemRegistros.map(record => record.id));

            // Create a params object without loja_id for fetching all stores
            const params = {
                data_inicio: startDate,
                data_fim: endDate,
                sistema: true
                // No loja_id or venda_corporativa_id here to get records from all stores
            };

            console.log("Fetching all stores with params:", params);

            try {
                // Make a direct API call without loja_id
                const result = await getSystemRegistros(params);

                if (result && result.length > 0) {
                    console.log(`Found ${result.length} total records from all stores`);

                    // Filter out records from the currently selected store/venda and already loaded records
                    const newRecords = result.filter(record => {
                        const isFromSelectedLoja = selectedLoja && record.loja_id === selectedLoja;
                        const isFromSelectedVendaCorporativa = selectedVendaCorporativa && record.venda_corporativa_id === selectedVendaCorporativa;
                        const isAlreadyLoaded = existingRecordIds.has(record.id);

                        return !isFromSelectedLoja && !isFromSelectedVendaCorporativa && !isAlreadyLoaded;
                    });

                    console.log(`After filtering, ${newRecords.length} new records remain`);

                    if (newRecords.length > 0) {
                        // Group records by store for better reporting
                        const storeRecordCounts = {};
                        newRecords.forEach(record => {
                            const vendaCorporativaId = record.venda_corporativa_id;
                            const vendaCorporativaNome = vendasCorporativas.find(v => v.id === vendaCorporativaId)?.nome || 'Unknown Venda';
                            storeRecordCounts[vendaCorporativaNome] = (storeRecordCounts[vendaCorporativaNome] || 0) + 1;
                        });

                        const storeInfo = Object.entries(storeRecordCounts)
                            .map(([store, count]) => `${store}: ${count}`)
                            .join(', ');

                        toast.update(loadingToastId, {
                            render: `Carregados ${newRecords.length} registros adicionais (${storeInfo})`,
                            type: "success",
                            isLoading: false,
                            autoClose: 5000
                        });

                        setAdditionalRecords(newRecords);
                        setHasLoadedAllStores(true);
                    } else {
                        toast.update(loadingToastId, {
                            render: `Nenhum registro adicional encontrado nas outras lojas para o período selecionado`,
                            type: "info",
                            isLoading: false,
                            autoClose: 3000
                        });
                        setHasLoadedAllStores(true);
                    }
                } else {
                    toast.update(loadingToastId, {
                        render: `Nenhum registro encontrado nas outras lojas para o período selecionado`,
                        type: "info",
                        isLoading: false,
                        autoClose: 3000
                    });
                    setHasLoadedAllStores(true);
                }
            } catch (error) {
                console.error("Error loading all stores:", error);
                toast.error('Erro ao carregar registros de todas as lojas');
            }
        } catch (error) {
            console.error('Error in loadAllStoresData:', error);
            toast.error('Erro ao carregar registros de todas as lojas');
        } finally {
            setIsLoadingAllStores(false);
        }
    }, [vendasCorporativas, selectedLoja, selectedVendaCorporativa, startDate, endDate, systemRegistros, getSystemRegistros, validateFilters]);


    // Handle date filter changes
    const handleDateFilterChange = useCallback((filter) => {
        setDateFilter(filter);

        if (filter === 'all' || filter === 'todos') {
            // For "Todos" option, clear the date filters
            setStartDate('');
            setEndDate('');
        } else {
            // For other filters, set the date range
            const { startDate: newStartDate, endDate: newEndDate } = getDateRangeForFilter(filter);
            setStartDate(newStartDate);
            setEndDate(newEndDate);
        }

        // Reset the all stores loaded flag and additional records when date filter changes
        setHasLoadedAllStores(false);
        setAdditionalRecords([]);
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

        // Reset the all stores loaded flag and additional records when year filter changes
        setHasLoadedAllStores(false);
        setAdditionalRecords([]);
    }, []);

    // Load initial data when component mounts
    useEffect(() => {
        const fetchInitialData = async () => {
            if (!lojas || lojas.length === 0) return;

            setLast30DaysRange();
        };

        fetchInitialData();
    }, [lojas, setLast30DaysRange]);

    // Load system records when filters change
    useEffect(() => {
        // Skip if this is the initial load
        if (isInitialLoad.current) {
            isInitialLoad.current = false;
            return;
        }

        // If we have valid filters, load system records
        if (validateFilters(false)) {
            loadSystemRecords();
            // Reset the all stores loaded flag and additional records when filters change
            setHasLoadedAllStores(false);
            setAdditionalRecords([]);
        }
    }, [selectedLoja, selectedVendaCorporativa, selectedTipo, selectedCategoria, startDate, endDate, selectedYears, validateFilters, loadSystemRecords]);

    // Handle reconciliation
    const handleReconcile = useCallback(async () => {
        if (!validateFilters()) return;

        try {
            const params = {
                data_inicio: startDate || undefined,
                data_fim: endDate || undefined,
            };

            if (selectedLoja) {
                params.loja_id = selectedLoja;
            }

            if (selectedVendaCorporativa) {
                params.venda_corporativa_id = selectedVendaCorporativa;
            }

            const result = await reconcileRecords(params);

            if (result.discrepancies.length === 0) {
                toast.success('Não foram encontradas discrepâncias entre os registros do sistema e do usuário');
            } else {
                setLocalDiscrepancies(result.discrepancies);
                setReconciliationModalOpen(true);
            }
        } catch (error) {
            console.error('Error during reconciliation:', error);
            toast.error('Falha ao reconciliar registros');
        }
    }, [selectedLoja, selectedVendaCorporativa, startDate, endDate, reconcileRecords, validateFilters]);

    // Handle resolve discrepancies
    const handleResolveDiscrepancies = async (resolutions) => {
        try {
            // Show a loading toast
            const loadingToastId = toast.loading("Aplicando resoluções...");

            // Resolve the discrepancies
            const result = await resolveRecordDiscrepancies(resolutions);

            // Update the loading toast to success
            toast.update(loadingToastId, {
                render: `Resoluções aplicadas com sucesso: ${result.created} criados, ${result.updated} atualizados`,
                type: "success",
                isLoading: false,
                autoClose: 3000
            });

            // Close the reconciliation modal
            setReconciliationModalOpen(false);

            // Wait a moment before reloading to ensure backend processing is complete
            setTimeout(() => {
                // Reload the data with the same criteria
                loadSystemRecords().catch(error => {
                    console.error("Error reloading system records after reconciliation:", error);

                    // If no records are found, show a more informative message
                    if (error.response?.status === 404 || systemRegistros?.length === 0) {
                        toast.info("Reconciliação concluída, mas não há registros para exibir com os filtros atuais. Tente ajustar os filtros.");
                    }
                });
            }, 1000);
        } catch (error) {
            console.error('Error resolving discrepancies:', error);
            toast.error("Erro ao aplicar resoluções: " + (error.response?.data?.message || error.message));
        }
    };

    // Delete handlers
    const handleDeleteClick = useCallback((registro) => {
        if (!canManageSystem) {
            toast.warning('Você não tem permissão para excluir registros de sistema');
            return;
        }

        // Use toast with confirmation instead of modal
        toast.info(
            <div>
                <p>Tem certeza que deseja excluir o registro "{registro.descricao || 'selecionado'}"?</p>
                <div className="mt-2 flex justify-end gap-2">
                    <button
                        className="btn btn-xs btn-error"
                        onClick={() => {
                            toast.dismiss();
                            deleteRegistroCaixaVendaCorporativa(registro.id)
                                .then(() => {
                                    toast.success('Registro de sistema excluído com sucesso');
                                    loadSystemRecords();
                                })
                                .catch(error => {
                                    console.error('Error deleting registro sistema:', error);
                                    toast.error('Erro ao excluir registro de sistema');
                                });
                        }}
                    >
                        Excluir
                    </button>
                    <button
                        className="btn btn-xs"
                        onClick={() => toast.dismiss()}
                    >
                        Cancelar
                    </button>
                </div>
            </div>,
            {
                autoClose: false,
                closeButton: true,
                closeOnClick: false,
            }
        );
    }, [canManageSystem, deleteRegistroCaixaVendaCorporativa, loadSystemRecords]);

    // Batch delete handler
    const handleBatchDelete = useCallback((group) => {
        if (!canManageSystem) {
            toast.warning('Você não tem permissão para excluir registros de sistema');
            return;
        }

        const ids = group.registros.map(registro => registro.id);
        const count = ids.length;

        // Use toast with confirmation
        toast.info(
            <div>
                <p>Tem certeza que deseja excluir {count} registros de {group.vendaCorporativaNome} em {group.date}?</p>
                <div className="mt-2 flex justify-end gap-2">
                    <button
                        className="btn btn-xs btn-error"
                        onClick={() => {
                            toast.dismiss();
                            deleteManyRegistroCaixaVendaCorporativa(ids)
                                .then(() => {
                                    toast.success(`${count} registros de sistema excluídos com sucesso`);
                                    loadSystemRecords();
                                })
                                .catch(error => {
                                    console.error('Error deleting multiple registros sistema:', error);
                                    toast.error('Erro ao excluir registros de sistema');
                                });
                        }}
                    >
                        Excluir Todos
                    </button>
                    <button
                        className="btn btn-xs"
                        onClick={() => toast.dismiss()}
                    >
                        Cancelar
                    </button>
                </div>
            </div>,
            {
                autoClose: false,
                closeButton: true,
                closeOnClick: false,
            }
        );
    }, [canManageSystem, deleteManyRegistroCaixaVendaCorporativa, loadSystemRecords]);

    // Debounced search - properly implemented
    const debouncedSearch = useDebounce((value) => {
        setSearchQuery(value);
    }, 300);

    const handleSearchChange = (value) => {
        setSearchInputValue(value);
        debouncedSearch(value);
    };

    // Reset filters
    const resetFilters = useCallback(() => {
        setSearchQuery('');
        setSearchInputValue('');
        setSelectedTipo('');
        setSelectedCategoria('');
        setSelectedLoja('');
        setSelectedVendaCorporativa('');
        setSelectedYears([new Date().getFullYear()]); // Reset to current year
        setDateFilter('');
        setStartDate('');
        setEndDate('');
        setHasLoadedAllStores(false); // Reset all stores loaded flag
        setAdditionalRecords([]); // Clear additional records
    }, []);

    // Combine system records with additional records
    const allRecords = useMemo(() => {
        return [...systemRegistros, ...additionalRecords];
    }, [systemRegistros, additionalRecords]);

    // Group the system records by date and venda corporativa
    const groupedData = useMemo(() => {
        if (!allRecords || !Array.isArray(allRecords) || allRecords.length === 0) return [];

        // Start with all records
        let filtered = [...allRecords];

        // Apply search filter if provided
        if (searchQuery.trim()) {
            filtered = filtered.filter(registro =>
                registro.descricao?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                registro.vendaCorporativa?.nome?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                registro.loja?.nome?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                registro.tipoPagamento?.nome?.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }

        // Apply date filter ONLY if both dates are provided and no specific years are selected
        // If years are specifically selected, skip date range filter to avoid conflicts
        if (startDate && endDate && selectedYears.length === 1 && selectedYears.includes(new Date().getFullYear())) {
            // Only apply date filter if just current year is selected (normal date filtering)
            filtered = filtered.filter(registro => {
                const registroDate = new Date(registro.data).toISOString().split('T')[0];
                return registroDate >= startDate && registroDate <= endDate;
            });
        } else if (selectedYears.length > 0) {
            // Apply year filter when multiple years or specific years are selected
            filtered = filtered.filter(registro => {
                const registroYear = new Date(registro.data).getFullYear();
                return selectedYears.includes(registroYear);
            });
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
            // Format the date using utility function
            const date = formatDateWithSlashes(registro.data);

            const vendaCorporativaId = registro.venda_corporativa_id || registro.vendaCorporativa?.id;
            const vendaCorporativaNome = registro.vendaCorporativa?.nome ||
                vendasCorporativas.find(v => v.id === vendaCorporativaId)?.nome ||
                'Venda Corporativa Desconhecida';

            const lojaId = registro.loja_id || registro.loja?.id;
            const lojaNome = registro.loja?.nome ||
                lojas.find(l => l.id === lojaId)?.nome ||
                'Loja Desconhecida';

            const key = `${date}-${vendaCorporativaId}`;

            if (!acc[key]) {
                acc[key] = {
                    id: key,
                    date,
                    vendaCorporativaId,
                    vendaCorporativaNome,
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
            const dateA = new Date(a.registros[0].data);
            const dateB = new Date(b.registros[0].data);
            return dateB - dateA;
        });
    }, [allRecords, searchQuery, selectedTipo, selectedCategoria, selectedYears, startDate, endDate, vendasCorporativas, lojas]);

    // Calculate totals for each group
    const groupTotals = useMemo(() => {
        if (!groupedData || groupedData.length === 0) return [];

        return groupedData.map(group => {
            // Calculate total with proper decimal handling using utility function
            const total = group.registros.reduce((sum, registro) => {
                const valorAsNumber = parseCurrencyValue(registro.valor);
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

    // Batch edit handler
    const handleBatchEdit = useCallback((group) => {
        if (!canManageSystem) {
            toast.warning('Você não tem permissão para editar registros de sistema');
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
    }, [canManageSystem]);

    // Open modal for viewing/editing a registro
    const handleViewRegistro = useCallback((registro) => {
        setModalData(registro);
        setModalOpen(true);
    }, []);

    // Close modal handler with refresh option
    const handleCloseModal = useCallback((shouldRefresh = false) => {
        setModalOpen(false);
        setModalData(null);

        if (shouldRefresh) {
            loadSystemRecords();
        }
    }, [loadSystemRecords]);

    // Calculate summary data for cards
    const summaryData = useMemo(() => {
        return calculateDateSummaries(allRecords || []);
    }, [allRecords]);

    // Calculate grand total
    const grandTotal = useMemo(() => {
        return groupTotals.reduce((sum, group) => sum + group.total, 0);
    }, [groupTotals]);

    return (
        <div className="p-2 md:p-4 max-w-screen-lg mx-auto">
            <h2 className="text-xl md:text-2xl font-bold my-3 text-center flex items-center justify-center gap-2">
                <FaRobot className="text-info" />
                Registros de Caixa do Sistema - Vendas Corporativas
            </h2>

            {/* Summary Cards */}
            {canViewSummaries && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
                    <div className="card bg-gradient-to-r from-green-50 to-green-100 shadow-sm">
                        <div className="card-body p-3">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-green-700 font-medium">Hoje</p>
                                    <p className="text-lg font-bold text-green-800">{formatCurrency(summaryData.today.total || 0)}</p>
                                </div>
                                <FaMoneyBillWave className="text-2xl text-green-600" />
                            </div>
                        </div>
                    </div>
                    <div className="card bg-gradient-to-r from-blue-50 to-blue-100 shadow-sm">
                        <div className="card-body p-3">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-blue-700 font-medium">Esta Semana</p>
                                    <p className="text-lg font-bold text-blue-800">{formatCurrency(summaryData.thisWeek.total || 0)}</p>
                                </div>
                                <FaCalendarAlt className="text-2xl text-blue-600" />
                            </div>
                        </div>
                    </div>
                    <div className="card bg-gradient-to-r from-purple-50 to-purple-100 shadow-sm">
                        <div className="card-body p-3">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-purple-700 font-medium">Este Mês</p>
                                    <p className="text-lg font-bold text-purple-800">{formatCurrency(summaryData.thisMonth.total || 0)}</p>
                                </div>
                                <FaCreditCard className="text-2xl text-purple-600" />
                            </div>
                        </div>
                    </div>
                    <div className="card bg-gradient-to-r from-orange-50 to-orange-100 shadow-sm">
                        <div className="card-body p-3">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-orange-700 font-medium">Este Ano</p>
                                    <p className="text-lg font-bold text-orange-800">{formatCurrency(summaryData.thisYear.total || 0)}</p>
                                </div>
                                <FaMoneyBill className="text-2xl text-orange-600" />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Action Buttons */}
            <div className="w-full max-w-6xl mb-4">
                <div className="flex flex-wrap gap-2 justify-center">
                    <button
                        onClick={loadSystemRecords}
                        className="btn btn-sm btn-outline"
                        disabled={!validateFilters(false)}
                    >
                        <FaSync className={`mr-1 ${isLoadingSystem ? 'animate-spin' : ''}`} />
                        Carregar Registros
                    </button>

                    <button
                        onClick={loadAllStoresData}
                        className="btn btn-sm btn-secondary btn-outline"
                        disabled={isLoadingAllStores || hasLoadedAllStores || !validateFilters(false) || isLoadingSystem}
                    >
                        <FaBuilding className="mr-1" />
                        {hasLoadedAllStores ? 'Todas as Vendas Carregadas' : 'Carregar Todas as Vendas'}
                    </button>

                    {canManageSystem && (
                        <button
                            onClick={handleReconcile}
                            className="btn btn-sm btn-info btn-outline"
                            disabled={!validateFilters(false) || isReconciling}
                        >
                            <FaExchangeAlt className="mr-1" />
                            Reconciliar
                        </button>
                    )}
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
                </div>
            </div>

            {/* Date Filter Buttons */}
            <DateFilterButtons
                activeFilter={dateFilter}
                onChange={handleDateFilterChange}
            />

            {/* Year Filter Buttons */}
            <div className="flex flex-wrap gap-1 justify-center mb-2">
                {(() => {
                    const currentYear = new Date().getFullYear();
                    const years = [currentYear, currentYear - 1, currentYear - 2, currentYear - 3];
                    return years.map((year, index) => (
                        <button
                            key={year}
                            className={`btn btn-xs ${selectedYears.includes(year)
                                    ? index === 0 ? 'btn-primary' :
                                        index === 1 ? 'btn-secondary' :
                                            index === 2 ? 'btn-accent' : 'btn-info'
                                    : 'btn-outline btn-xs'
                                }`}
                            onClick={() => handleYearToggle(year)}
                        >
                            {year}
                        </button>
                    ));
                })()}
                <button
                    className={`btn btn-xs ${selectedYears.length > 1 ? 'btn-warning' : 'btn-outline'
                        }`}
                    onClick={() => handleYearToggle('all')}
                >
                    Todos os Anos
                </button>
            </div>

            {/* Filters Panel */}
            {showFilters && (
                <div className="bg-base-200 p-2 rounded-lg mb-3">
                    <div className="flex justify-between items-center mb-1">
                        <h3 className="text-sm font-medium">Filtros</h3>
                        <button className="btn btn-xs btn-ghost" onClick={resetFilters}>
                            <FaFilter className="mr-1" /> Limpar
                        </button>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        {dateFilter === 'custom' && (
                            <>
                                <div className="form-control">
                                    <label className="label py-0">
                                        <span className="label-text text-xs">Data Inicial</span>
                                    </label>
                                    <input
                                        type="date"
                                        className="input input-bordered input-xs md:input-sm w-full"
                                        value={startDate}
                                        onChange={(e) => setStartDate(e.target.value)}
                                    />
                                </div>

                                <div className="form-control">
                                    <label className="label py-0">
                                        <span className="label-text text-xs">Data Final</span>
                                    </label>
                                    <input
                                        type="date"
                                        className="input input-bordered input-xs md:input-sm w-full"
                                        value={endDate}
                                        onChange={(e) => setEndDate(e.target.value)}
                                    />
                                </div>
                            </>
                        )}

                        <div className="form-control">
                            <label className="label py-0">
                                <span className="label-text text-xs">Loja</span>
                            </label>
                            <select
                                className="select select-bordered select-xs md:select-sm w-full"
                                value={selectedLoja}
                                onChange={(e) => setSelectedLoja(e.target.value)}
                            >
                                <option value="">Todas</option>
                                {lojas.map(loja => (
                                    <option key={loja.id} value={loja.id}>{loja.nome}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-control">
                            <label className="label py-0">
                                <span className="label-text text-xs">Venda Corporativa</span>
                            </label>
                            <select
                                className="select select-bordered select-xs md:select-sm w-full"
                                value={selectedVendaCorporativa}
                                onChange={(e) => setSelectedVendaCorporativa(e.target.value)}
                            >
                                <option value="">Todas</option>
                                {vendasCorporativas.map(venda => (
                                    <option key={venda.id} value={venda.id}>{venda.nome}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-control">
                            <label className="label py-0">
                                <span className="label-text text-xs">Tipo de Pagamento</span>
                            </label>
                            <select
                                className="select select-bordered select-xs md:select-sm w-full"
                                value={selectedTipo}
                                onChange={(e) => {
                                    setSelectedTipo(e.target.value);
                                    setSelectedCategoria(''); // Reset categoria when tipo changes
                                }}
                            >
                                <option value="">Todos</option>
                                {tiposPagamento.map(tipo => (
                                    <option key={tipo.id} value={tipo.id}>{tipo.nome}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-control">
                            <label className="label py-0">
                                <span className="label-text text-xs">Categoria de Pagamento</span>
                            </label>
                            <select
                                className="select select-bordered select-xs md:select-sm w-full"
                                value={selectedCategoria}
                                onChange={(e) => setSelectedCategoria(e.target.value)}
                            >
                                <option value="">Todas</option>
                                {categoriasPagamento.map(categoria => (
                                    <option key={categoria.id} value={categoria.id}>{categoria.nome}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-control">
                            <label className="label py-0">
                                <span className="label-text text-xs">Buscar</span>
                            </label>
                            <input
                                type="text"
                                className="input input-bordered input-xs md:input-sm w-full"
                                placeholder="Descrição, tipo..."
                                value={searchInputValue}
                                onChange={(e) => handleSearchChange(e.target.value)}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* System Records Info Card */}
            <div className="card bg-base-200 shadow-sm mb-4">
                <div className="card-body p-3">
                    <div className="flex items-center gap-2 mb-2">
                        <FaRobot className="text-info" />
                        <h3 className="text-sm font-medium">Registros do Sistema</h3>
                    </div>
                    <div className="bg-base-100 p-2 rounded-lg">

                        {validateFilters(false) ? (
                            <div className="flex flex-wrap gap-2 items-center text-xs">
                                <span className="font-medium">Filtro atual:</span>
                                {selectedLoja && (
                                    <span className="badge badge-sm">{lojas.find(l => l.id === selectedLoja)?.nome}</span>
                                )}
                                {selectedVendaCorporativa && (
                                    <span className="badge badge-sm">{vendasCorporativas.find(v => v.id === selectedVendaCorporativa)?.nome}</span>
                                )}
                                {hasLoadedAllStores && <span className="badge badge-sm badge-secondary">+ Todas as Vendas</span>}
                                {dateFilter === 'todos' || dateFilter === 'all' ? (
                                    <span className="badge badge-sm">Todos os períodos</span>
                                ) : (
                                    <span className="badge badge-sm">{startDate} a {endDate}</span>
                                )}
                                <span className="font-medium ml-2">Total de registros:</span>
                                <span className="badge badge-sm badge-info">{allRecords?.length || 0}</span>
                            </div>
                        ) : (
                            <div className="alert alert-warning py-2">
                                <span className="text-xs">Selecione uma loja ou venda corporativa e um período para carregar os registros do sistema</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Results Summary */}
            {canViewSummaries && (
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
            )}

            {/* Main Content */}
            {isLoadingSystem || isLoadingAllStores ? (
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
                                        {canManageSystem && (
                                            <div className="flex gap-1">
                                                <button
                                                    className="btn btn-xs btn-ghost text-info"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleBatchEdit(group);
                                                    }}
                                                >
                                                    <FaEdit />
                                                </button>
                                                <button
                                                    className="btn btn-xs btn-ghost text-error"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleBatchDelete(group);
                                                    }}
                                                >
                                                    <FaTrash />
                                                </button>
                                            </div>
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
                                                                    tiposPagamento.find(t => t.id === registro.tipo_pagamento_id)?.nome ||
                                                                    '-'}
                                                            </td>
                                                            <td>
                                                                {registro.categoriaPagamento?.nome ||
                                                                    categoriasPagamento.find(c => c.id === registro.categoria_pagamento_id)?.nome ||
                                                                    '-'}
                                                            </td>
                                                            <td className="text-right">
                                                                <div className="flex justify-end gap-1">
                                                                    <button
                                                                        className="btn btn-xs btn-ghost text-info"
                                                                        onClick={() => handleViewRegistro(registro)}
                                                                    >
                                                                        <FaEdit />
                                                                    </button>
                                                                    {canManageSystem && (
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
                            <p className="text-gray-500">
                                {validateFilters(false)
                                    ? 'Nenhum registro de sistema encontrado para os filtros selecionados'
                                    : 'Selecione uma loja ou venda corporativa e um período para carregar os registros do sistema'}
                            </p>
                        </div>
                    )}
                </div>
            )}
            {/* View/Edit Modal */}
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
                    isSistema={true} // Indicate these are system records
                    allowEditSistema={canManageSystem} // Allow editing if user has permission
                    updateRegistroCaixaVendaCorporativa={updateRegistroCaixaVendaCorporativa}
                    updateManyRegistrosCaixaVendaCorporativa={updateManyRegistrosCaixaVendaCorporativa}
                />
            )}

            {/* Reconciliation Modal */}
            {reconciliationModalOpen && (
                <ReconciliationModal
                    isOpen={reconciliationModalOpen}
                    onClose={() => setReconciliationModalOpen(false)}
                    discrepancies={localDiscrepancies}
                    onResolve={handleResolveDiscrepancies}
                    isLoading={isReconciling}
                />
            )}
        </div>
    );
}




