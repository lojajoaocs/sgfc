import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import {
    FaEdit, FaFilter, FaSync, FaRobot, FaExchangeAlt, FaChevronDown, FaChevronUp, 
    FaBuilding, FaTrash, FaMoneyBill, FaCreditCard, FaMoneyBillWave, FaCalendarAlt
} from 'react-icons/fa';
import Loading from '../../components/Loading';
import RegistroCaixaModal from '../../components/modal/RegistroCaixaModal';
import ReconciliationModal from '../../components/modal/ReconciliationModal';
import { useRegistroCaixa } from '../../hooks/useRegistroCaixa';
import { useLojas } from '../../hooks/useLojas';
import { useTipoPagamento } from '../../hooks/useTipoPagamento';
import { useCategoriaPagamento } from '../../hooks/useCategoriaPagamento';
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

export default function RegistroCaixaSistemaPage() {
    // Custom hooks
    const { user, checkPermission } = usePermissions();
    const {
        systemRegistros,
        isLoadingSystem,
        isReconciling,
        getSystemRegistros,
        reconcileRecords,
        resolveRecordDiscrepancies,
        deleteRegistroCaixa,
        deleteManyRegistroCaixa,
        updateRegistroCaixa,
        updateManyRegistrosCaixa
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

    // Permission checks
    const hasFullAccess = useMemo(() =>
        checkPermission(['ADMIN', 'ALL-REGISTROS-CAIXAS']),
        [checkPermission]
    );

    const canViewSummaries = useMemo(() =>
        hasFullAccess || checkPermission(['SUMMARIES-REGISTRO-CAIXA', 'ALL-SUMMARIES']),
        [hasFullAccess, checkPermission]
    );

    const canCreate = useMemo(() =>
        hasFullAccess || checkPermission(['ADD-REGISTRO-CAIXA']),
        [hasFullAccess, checkPermission]
    );

    const canEdit = useMemo(() =>
        hasFullAccess || checkPermission(['EDIT-REGISTRO-CAIXA']),
        [hasFullAccess, checkPermission]
    );

    const canDelete = useMemo(() =>
        hasFullAccess || checkPermission(['DELETE-REGISTRO-CAIXA']),
        [hasFullAccess, checkPermission]
    );

    const canExport = useMemo(() =>
        hasFullAccess || checkPermission(['EXPORT-REGISTRO-CAIXA']),
        [hasFullAccess, checkPermission]
    );

    // Check if user can manage system records
    const canManageSystem = checkPermission(['ADMIN', 'GERENCIAR_SISTEMA']);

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
        // When reconciling all stores, we don't need a specific store selected
        const isAllStoresOperation = !selectedLoja;

        // If we're not doing an all-stores operation, make sure a store is selected
        if (!isAllStoresOperation && !selectedLoja) {
            if (showToast) toast.warning('Selecione uma loja para carregar os registros do sistema');
            return false;
        }

        // Always require date range for reconciliation
        if (dateFilter !== 'todos' && dateFilter !== 'all' && (!startDate || !endDate)) {
            if (showToast) toast.warning('Selecione um período para carregar os registros');
            return false;
        }

        return true;
    }, [selectedLoja, dateFilter, startDate, endDate]);


    // Function to load system records
    const loadSystemRecords = useCallback(async (showToasts = true) => {
        if (!validateFilters(!showToasts)) return { success: false };

        try {
            // Create params object
            const params = {
                data_inicio: startDate,
                data_fim: endDate
            };

            // Only add loja_id if a specific store is selected
            if (selectedLoja) {
                params.loja_id = selectedLoja;
            }

            console.log("Loading system records with params:", params);

            const result = await getSystemRegistros(params);

            console.log("System records response:", result);

            // Handle different response formats
            let records = [];

            // Check if result is an array
            if (Array.isArray(result)) {
                records = result;
            }
            // Check if result has a records property that is an array
            else if (result.records && Array.isArray(result.records)) {
                records = result.records;
            }
            // Check if result is a single record object (has id property)
            else if (result && result.id) {
                records = [result];
            }

            // Update the systemRegistros state with the records
            // This assumes you have a setSystemRegistros function from your hook
            // If not, you'll need to modify this part

            if (records.length > 0) {
                console.log(`Found ${records.length} system records`);
                if (showToasts) {
                    toast.success(`Carregados ${records.length} registros do sistema`);
                }
                return { success: true, data: { records } };
            } else {
                console.log("No system records found");
                // Only show toast if explicitly requested
                if (showToasts) {
                    // Check if this is after reconciliation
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
    }, [selectedLoja, startDate, endDate, getSystemRegistros, reconciliationModalOpen, validateFilters]);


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
                data_fim: endDate
                // No loja_id here to get records from all stores
            };

            console.log("Fetching all stores with params:", params);

            try {
                // Make a direct API call without loja_id
                const result = await getSystemRegistros(params);

                if (result && result.records && result.records.length > 0) {
                    console.log(`Found ${result.records.length} total records from all stores`);

                    // Filter out records from the currently selected store and already loaded records
                    const newRecords = result.records.filter(record =>
                        (selectedLoja ? record.loja_id !== selectedLoja : true) &&
                        !existingRecordIds.has(record.id)
                    );

                    console.log(`After filtering, ${newRecords.length} new records remain`);

                    if (newRecords.length > 0) {
                        // Group records by store for better reporting
                        const storeRecordCounts = {};
                        newRecords.forEach(record => {
                            const storeId = record.loja_id;
                            const storeName = lojas.find(l => l.id === storeId)?.nome || 'Unknown Store';
                            storeRecordCounts[storeName] = (storeRecordCounts[storeName] || 0) + 1;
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
    }, [lojas, selectedLoja, startDate, endDate, systemRegistros, getSystemRegistros, validateFilters]);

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
    }, []);

    // Load initial data when component mounts
    useEffect(() => {
        const fetchInitialData = async () => {
            if (!lojas || lojas.length === 0) return;

            const defaultLoja = lojas[0]?.id;
            if (!defaultLoja) return;

            //setSelectedLoja(defaultLoja);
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
    }, [selectedLoja, startDate, endDate, validateFilters, loadSystemRecords]);

    // Handle reconciliation
    const handleReconcile = useCallback(async () => {
        if (!validateFilters()) return;

        try {
            // Create params object for reconciliation
            const params = {
                data_inicio: startDate || undefined,
                data_fim: endDate || undefined,
            };

            // If a specific store is selected, add it to params
            if (selectedLoja) {
                params.loja_id = selectedLoja;
            } else {
                // If no store is selected, set flag to check all stores
                params.all_stores = true;
            }

            const loadingToastId = toast.loading("Reconciliando registros...");

            const result = await reconcileRecords(params);

            toast.dismiss(loadingToastId);

            if (result.discrepancies.length === 0) {
                toast.success('Não foram encontradas discrepâncias entre os registros do sistema e do usuário');
            } else {
                setLocalDiscrepancies(result.discrepancies);
                setReconciliationModalOpen(true);

                // Show summary of discrepancies by store
                const storeDiscrepancies = {};
                result.discrepancies.forEach(discrepancy => {
                    const record = discrepancy.systemRecord || discrepancy.userRecord;
                    const storeName = record?.loja?.nome || 'Loja Desconhecida';
                    storeDiscrepancies[storeName] = (storeDiscrepancies[storeName] || 0) + 1;
                });

                const storeInfo = Object.entries(storeDiscrepancies)
                    .map(([store, count]) => `${store}: ${count}`)
                    .join(', ');

                toast.info(`Encontradas ${result.discrepancies.length} discrepâncias (${storeInfo})`);
            }
        } catch (error) {
            console.error('Error during reconciliation:', error);
            toast.error('Falha ao reconciliar registros: ' + (error.response?.data?.message || error.message));
        }
    }, [selectedLoja, startDate, endDate, reconcileRecords, validateFilters]);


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
                            deleteRegistroCaixa(registro.id)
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
    }, [canManageSystem, deleteRegistroCaixa, loadSystemRecords]);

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
                <p>Tem certeza que deseja excluir {count} registros de {group.lojaNome} em {group.date}?</p>
                <div className="mt-2 flex justify-end gap-2">
                    <button
                        className="btn btn-xs btn-error"
                        onClick={() => {
                            toast.dismiss();
                            deleteManyRegistroCaixa(ids)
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
    }, [canManageSystem, deleteManyRegistroCaixa, loadSystemRecords]);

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
        setStartDate('');
        setEndDate('');
        setDateFilter('');
        setSelectedYears([new Date().getFullYear()]); // Reset to current year only
        setHasLoadedAllStores(false); // Reset all stores loaded flag
        setAdditionalRecords([]); // Clear additional records
    }, []);

    // Combine system records with additional records
    const allRecords = useMemo(() => {
        return [...systemRegistros, ...additionalRecords];
    }, [systemRegistros, additionalRecords]);

    // Group the system records by date and loja
    const groupedData = useMemo(() => {
        if (!allRecords || !Array.isArray(allRecords) || allRecords.length === 0) return [];

        // Start with all records
        let filtered = [...allRecords];

        // Apply search filter if provided
        if (searchQuery.trim()) {
            filtered = filtered.filter(registro =>
                registro.descricao?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                registro.loja?.nome?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                registro.tipoPagamento?.descricao?.toLowerCase().includes(searchQuery.toLowerCase())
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

        // Apply year filter when specific years are selected
        if (selectedYears.length > 0) {
            filtered = filtered.filter(registro => {
                const registroYear = new Date(registro.data).getFullYear();
                return selectedYears.includes(registroYear);
            });
        }

        // Group by date and loja
        const grouped = filtered.reduce((acc, registro) => {
            // Format the date using utility function
            const date = formatDateWithSlashes(registro.data);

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
    }, [allRecords, searchQuery, selectedTipo, selectedCategoria, selectedYears]);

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
            initialRegistros: group.registros.map(registro => ({
                ...registro,
                // Ensure these fields are properly set for the modal
                id: registro.id,
                loja_id: registro.loja?.id || registro.loja_id,
                sistema: true, // Mark as system record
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
                    // Format display value for currency using utility function
                    displayValue: formatCurrency(payment.valor).replace('R$ ', '')
                }))
            })),
            // Include metadata about the group
            lojaId: group.lojaId,
            date: group.date
        });
        setModalOpen(true);
    }, [canManageSystem]);

    // Open modal for viewing/editing a registro
    const handleViewRegistro = useCallback((registro) => {
        // Format the data properly before passing to modal
        const formattedRegistro = {
            ...registro,
            // Ensure these fields are properly set for the modal
            id: registro.id,
            loja_id: registro.loja?.id || registro.loja_id,
            sistema: true, // Mark as system record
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
                // Format display value for currency using utility function
                displayValue: formatCurrency(payment.valor).replace('R$ ', '')
            }))
        };

        setModalData(formattedRegistro);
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
            <h2 className="text-2xl font-bold mb-2 text-center flex items-center justify-center">
                <FaRobot className="mr-2 text-info" size={24} />
                Registros de Caixa do Sistema
            </h2>

            {/* Summary Cards - Only show if user has permission */}
            {canViewSummaries && (
                <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-1">
                        <div className="card bg-base-200 shadow-sm">
                            <div className="card-body p-2">
                                <div className="flex items-center gap-1">
                                    <FaMoneyBill className="text-primary text-xs" />
                                    <h3 className="card-title text-xs">Total</h3>
                                </div>
                                <p className="text-lg font-bold text-primary">{formatCurrency(summaryData.total)}</p>
                            </div>
                        </div>
                        <div className="card bg-base-200 shadow-sm">
                            <div className="card-body p-2">
                                <div className="flex items-center gap-1">
                                    <FaCalendarAlt className="text-success text-xs" />
                                    <h3 className="card-title text-xs">Hoje</h3>
                                </div>
                                <p className="text-lg font-bold text-success">{formatCurrency(summaryData.today)}</p>
                            </div>
                        </div>
                        <div className="card bg-base-200 shadow-sm">
                            <div className="card-body p-2">
                                <div className="flex items-center gap-1">
                                    <FaCalendarAlt className="text-info text-xs" />
                                    <h3 className="card-title text-xs">Semana</h3>
                                </div>
                                <p className="text-lg font-bold text-info">{formatCurrency(summaryData.week)}</p>
                            </div>
                        </div>
                        <div className="card bg-base-200 shadow-sm">
                            <div className="card-body p-2">
                                <div className="flex items-center gap-1">
                                    <FaCalendarAlt className="text-secondary text-xs" />
                                    <h3 className="card-title text-xs">Mês</h3>
                                </div>
                                <p className="text-lg font-bold text-secondary">{formatCurrency(summaryData.month)}</p>
                            </div>
                        </div>
                    </div>
                </>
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
                        {hasLoadedAllStores ? 'Todas as Lojas Carregadas' : 'Carregar Todas as Lojas'}
                    </button>

                    {canManageSystem && (
                        <>
                            <button
                                onClick={handleReconcile}
                                className="btn btn-sm btn-info btn-outline"
                                disabled={!validateFilters(false) || isReconciling}
                            >
                                <FaExchangeAlt className="mr-1" />
                                {selectedLoja ? 'Reconciliar Loja' : 'Reconciliar Todas as Lojas'}
                            </button>
                            <div className="tooltip" data-tip="Reconciliar registros de todas as lojas ou apenas da loja selecionada">
                                <div className="form-control">
                                    <label className="label cursor-pointer py-0">
                                        <span className="label-text text-xs mr-2">Todas as Lojas</span>
                                        <input
                                            type="checkbox"
                                            className="toggle toggle-xs toggle-info"
                                            checked={!selectedLoja}
                                            onChange={() => {
                                                if (selectedLoja) {
                                                    setSelectedLoja('');  // Clear selection to reconcile all stores
                                                } else if (lojas.length > 0) {
                                                    setSelectedLoja(lojas[0].id);  // Select first store
                                                }
                                            }}
                                        />
                                    </label>
                                </div>
                            </div>
                        </>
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
                                        className={`btn btn-xs transition-colors ${
                                            year === 'all'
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
                                {/* If not admin, only show assigned stores */}
                                {hasFullAccess
                                    ? lojas.map(loja => (
                                        <option key={loja.id} value={loja.id}>
                                            {loja.nome}
                                        </option>
                                    ))
                                    : lojas.filter(loja =>
                                        user?.colaboradores?.some(col => col.loja_id === loja.id)
                                    ).map(loja => (
                                        <option key={loja.id} value={loja.id}>
                                            {loja.nome}
                                        </option>
                                    ))
                                }
                            </select>
                        </div>

                        {/* Tipo Pagamento Filter */}
                        <div className="form-control">
                            <select
                                className="select select-bordered select-sm min-w-[150px] w-auto"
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
                                <span className="badge badge-sm">{lojas.find(l => l.id === selectedLoja)?.nome}</span>
                                {hasLoadedAllStores && <span className="badge badge-sm badge-secondary">+ Todas as Lojas</span>}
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
                                <span className="text-xs">Selecione uma loja e um período para carregar os registros do sistema</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Results Summary - Only show if user has permission */}
            {canViewSummaries && groupTotals.length > 0 && (
                <div className="bg-base-100 p-2 rounded-lg mb-2 shadow-sm text-xs">
                    <div className="flex justify-between items-center">
                        <div>
                            <span className="font-medium">Resultados:</span>
                            <span className="ml-1 badge badge-xs badge-primary">{groupTotals.length} grupos</span>
                            <span className="ml-1 badge badge-xs badge-secondary">
                                {groupTotals.reduce((sum, group) => sum + group.registros.length, 0)} registros
                            </span>
                        </div>
                        <div>
                            <span className="font-medium">Total:</span>
                            <span className="ml-1 text-base font-bold">
                                {formatCurrency(groupTotals.reduce((sum, group) => sum + group.total, 0))}
                            </span>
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
                                        <div className="badge badge-sm">{group.lojaNome}</div>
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
                                                                {registro.tipoPagamento?.descricao ||
                                                                    (registro.pagamentos && registro.pagamentos.length > 0
                                                                        ? registro.pagamentos.map(p => p.tipoPagamento?.descricao).join(', ')
                                                                        : '-')}
                                                            </td>
                                                            <td>
                                                                {registro.categoriaPagamento?.nome ||
                                                                    (registro.pagamentos && registro.pagamentos.length > 0
                                                                        ? registro.pagamentos.map(p => p.categoriaPagamento?.nome).join(', ')
                                                                        : '-')}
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
                                    : 'Selecione uma loja e um período para carregar os registros do sistema'}
                            </p>
                        </div>
                    )}
                </div>
            )}
            {/* View/Edit Modal */}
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
                    isSistema={true} // Indicate these are system records
                    allowEditSistema={canManageSystem} // Allow editing if user has permission
                    updateRegistroCaixa={updateRegistroCaixa}
                    updateManyRegistrosCaixa={updateManyRegistrosCaixa}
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






