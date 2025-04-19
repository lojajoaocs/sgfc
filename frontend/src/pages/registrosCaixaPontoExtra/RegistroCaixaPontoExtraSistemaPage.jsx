import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { FaEdit, FaFilter, FaSync, FaRobot, FaExchangeAlt, FaChevronDown, FaChevronUp, FaBuilding, FaTrash } from 'react-icons/fa';
import Loading from '../../components/Loading';
import RegistroCaixaPontoExtraModal from '../../components/modal/RegistroCaixaPontoExtraModal';
import PontoExtraReconciliationModal from '../../components/modal/PontoExtraReconciliationModal';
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
import DateFilterButtons from '../../components/filters/DateFilterButtons';
import SummaryCards from '../../components/summary/SummaryCards';
import FiltersPanel from '../../components/filters/FiltersPanel';


export default function RegistroCaixaPontoExtraSistemaPage() {
    // Custom hooks
    const { user, checkPermission } = usePermissions();
    const {
        systemRegistros,
        isLoadingSystem,
        isReconciling,
        getSystemRegistros,
        reconcileRecords,
        resolveRecordDiscrepancies,
        deleteRegistroCaixaPontoExtra,
        deleteManyRegistroCaixaPontoExtra,
        updateRegistroCaixaPontoExtra,
        updateManyRegistrosCaixaPontoExtra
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
        const isLoadingAllStores = !selectedLoja && !selectedPontoExtra;

        // If we're loading a specific store or ponto extra, make sure one is selected
        if (!isLoadingAllStores && !selectedLoja && !selectedPontoExtra) {
            if (showToast) toast.warning('Selecione uma loja ou ponto extra para carregar os registros do sistema');
            return false;
        }

        if (dateFilter !== 'todos' && dateFilter !== 'all' && (!startDate || !endDate)) {
            if (showToast) toast.warning('Selecione um período para carregar os registros');
            return false;
        }

        return true;
    }, [selectedLoja, selectedPontoExtra, dateFilter, startDate, endDate]);

    // Function to load system records
    const loadSystemRecords = useCallback(async (showToasts = true) => {
        if (!validateFilters(!showToasts)) return { success: false };

        try {
            // Create params object
            const params = {
                data_inicio: startDate,
                data_fim: endDate
            };

            // Add filters if selected
            if (selectedLoja) {
                params.loja_id = selectedLoja;
            }

            if (selectedPontoExtra) {
                params.ponto_extra_id = selectedPontoExtra;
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
    }, [selectedLoja, selectedPontoExtra, startDate, endDate, getSystemRegistros, reconciliationModalOpen, validateFilters]);

    // Function to load data from all stores
    const loadAllStoresData = useCallback(async () => {
        if (!validateFilters(false)) return;

        try {
            setIsLoadingAllStores(true);

            const loadingToastId = toast.loading(`Carregando registros de todos os pontos extras...`);

            // Create a Set of existing record IDs for quick lookup
            const existingRecordIds = new Set(systemRegistros.map(record => record.id));

            // Create a params object without loja_id and ponto_extra_id for fetching all
            const params = {
                data_inicio: startDate,
                data_fim: endDate
                // No loja_id or ponto_extra_id here to get records from all
            };

            console.log("Fetching all stores with params:", params);

            try {
                // Make a direct API call without filters
                const result = await getSystemRegistros(params);

                if (result && Array.isArray(result) && result.length > 0) {
                    console.log(`Found ${result.length} total records from all pontos extras`);

                    // Filter out records from the currently selected store/ponto extra and already loaded records
                    const newRecords = result.filter(record => {
                        const differentPontoExtra = selectedPontoExtra ? record.ponto_extra_id !== selectedPontoExtra : true;
                        const differentLoja = selectedLoja ? record.pontoExtra?.loja_id !== selectedLoja : true;
                        return (differentPontoExtra && differentLoja) && !existingRecordIds.has(record.id);
                    });

                    console.log(`After filtering, ${newRecords.length} new records remain`);

                    if (newRecords.length > 0) {
                        // Group records by ponto extra for better reporting
                        const pontoExtraRecordCounts = {};
                        newRecords.forEach(record => {
                            const pontoExtraId = record.ponto_extra_id;
                            const pontoExtraNome = pontosExtras.find(p => p.id === pontoExtraId)?.nome || 'Ponto Extra Desconhecido';
                            pontoExtraRecordCounts[pontoExtraNome] = (pontoExtraRecordCounts[pontoExtraNome] || 0) + 1;
                        });

                        const pontoExtraInfo = Object.entries(pontoExtraRecordCounts)
                            .map(([pontoExtra, count]) => `${pontoExtra}: ${count}`)
                            .join(', ');

                        toast.update(loadingToastId, {
                            render: `Carregados ${newRecords.length} registros adicionais (${pontoExtraInfo})`,
                            type: "success",
                            isLoading: false,
                            autoClose: 5000
                        });

                        setAdditionalRecords(newRecords);
                        setHasLoadedAllStores(true);
                    } else {
                        toast.update(loadingToastId, {
                            render: `Nenhum registro adicional encontrado nos outros pontos extras para o período selecionado`,
                            type: "info",
                            isLoading: false,
                            autoClose: 3000
                        });
                        setHasLoadedAllStores(true);
                    }
                } else {
                    toast.update(loadingToastId, {
                        render: `Nenhum registro encontrado nos outros pontos extras para o período selecionado`,
                        type: "info",
                        isLoading: false,
                        autoClose: 3000
                    });
                    setHasLoadedAllStores(true);
                }
            } catch (error) {
                console.error("Error loading all stores:", error);
                toast.error('Erro ao carregar registros de todos os pontos extras');
            }
        } catch (error) {
            console.error('Error in loadAllStoresData:', error);
            toast.error('Erro ao carregar registros de todos os pontos extras');
        } finally {
            setIsLoadingAllStores(false);
        }
    }, [pontosExtras, selectedLoja, selectedPontoExtra, startDate, endDate, systemRegistros, getSystemRegistros, validateFilters]);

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

    // Load initial data when component mounts
    useEffect(() => {
        const fetchInitialData = async () => {
            if (!pontosExtras || pontosExtras.length === 0) return;

            setLast30DaysRange();
        };

        fetchInitialData();
    }, [pontosExtras, setLast30DaysRange]);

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
    }, [selectedLoja, selectedPontoExtra, startDate, endDate, validateFilters, loadSystemRecords]);

    // Handle reconciliation
    const handleReconcile = useCallback(async () => {
        if (!validateFilters()) return;

        try {
            // Show a loading toast
            const loadingToastId = toast.loading("Iniciando reconciliação...");

            // Prepare reconciliation parameters
            const reconcileParams = {
                data_inicio: startDate || undefined,
                data_fim: endDate || undefined,
            };

            // If a specific ponto extra is selected, use that
            if (selectedPontoExtra) {
                reconcileParams.ponto_extra_id = selectedPontoExtra;
            }
            // Otherwise, if a loja is selected, use that
            else if (selectedLoja) {
                reconcileParams.loja_id = selectedLoja;

                // Update loading toast to indicate we're reconciling multiple pontos extras
                toast.update(loadingToastId, {
                    render: `Reconciliando todos os pontos extras da loja selecionada...`,
                    type: "info",
                    isLoading: true
                });
            }
            // If neither is selected, use all_pontos_extras flag
            else {
                reconcileParams.all_pontos_extras = true;

                // Update loading toast to indicate we're reconciling all pontos extras
                toast.update(loadingToastId, {
                    render: `Reconciliando todos os pontos extras...`,
                    type: "info",
                    isLoading: true
                });
            }

            const result = await reconcileRecords(reconcileParams);

            // Close the loading toast
            toast.dismiss(loadingToastId);

            if (result.discrepancies.length === 0) {
                toast.success('Não foram encontradas discrepâncias entre os registros do sistema e do usuário');
            } else {
                // Group discrepancies by ponto extra for better display
                const groupedDiscrepancies = result.discrepancies.reduce((acc, discrepancy) => {
                    // Get ponto extra info from either user or system record
                    const record = discrepancy.userRecord || discrepancy.systemRecord;
                    const pontoExtraId = record.ponto_extra_id;
                    const pontoExtraNome = record.pontoExtra?.nome ||
                        pontosExtras.find(p => p.id === pontoExtraId)?.nome ||
                        'Ponto Extra Desconhecido';

                    if (!acc[pontoExtraId]) {
                        acc[pontoExtraId] = {
                            pontoExtraId,
                            pontoExtraNome,
                            count: 0,
                            discrepancies: []
                        };
                    }

                    acc[pontoExtraId].count++;
                    acc[pontoExtraId].discrepancies.push(discrepancy);

                    return acc;
                }, {});

                // If we have multiple pontos extras with discrepancies, show a summary toast
                if (Object.keys(groupedDiscrepancies).length > 1) {
                    const summary = Object.values(groupedDiscrepancies)
                        .map(group => `${group.pontoExtraNome}: ${group.count}`)
                        .join(', ');

                    toast.info(`Encontradas discrepâncias em múltiplos pontos extras: ${summary}`);
                }

                setLocalDiscrepancies(result.discrepancies);
                setReconciliationModalOpen(true);
            }
        } catch (error) {
            console.error('Error during reconciliation:', error);
            toast.error('Falha ao reconciliar registros: ' + (error.response?.data?.error || error.message));
        }
    }, [selectedLoja, selectedPontoExtra, startDate, endDate, reconcileRecords, validateFilters, pontosExtras]);

    // Handle resolve discrepancies
    // Handle resolve discrepancies
    const handleResolveDiscrepancies = async (resolutions) => {
        try {
            // Show a loading toast
            const loadingToastId = toast.loading("Aplicando resoluções...");

            // Resolve the discrepancies
            const result = await resolveRecordDiscrepancies(resolutions);

            // Update the loading toast to success
            toast.update(loadingToastId, {
                render: `Resoluções aplicadas com sucesso: ${result.created} criados, ${result.updated} atualizados, ${result.ignored} ignorados`,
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
                            deleteRegistroCaixaPontoExtra(registro.id)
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
    }, [canManageSystem, deleteRegistroCaixaPontoExtra, loadSystemRecords]);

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
                <p>Tem certeza que deseja excluir {count} registros de {group.pontoExtraNome} em {group.date}?</p>
                <div className="mt-2 flex justify-end gap-2">
                    <button
                        className="btn btn-xs btn-error"
                        onClick={() => {
                            toast.dismiss();
                            deleteManyRegistroCaixaPontoExtra(ids)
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
    }, [canManageSystem, deleteManyRegistroCaixaPontoExtra, loadSystemRecords]);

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
        setSelectedPontoExtra('');
        setSelectedLoja('');
        setLast30DaysRange(); // Use 30 days instead of current month
        setHasLoadedAllStores(false); // Reset all stores loaded flag
        setAdditionalRecords([]); // Clear additional records
    }, [setLast30DaysRange]);

    // Combine system records with additional records
    const allRecords = useMemo(() => {
        return [...systemRegistros, ...additionalRecords];
    }, [systemRegistros, additionalRecords]);

    // Group the system records by date and ponto extra
    const groupedData = useMemo(() => {
        if (!allRecords || !Array.isArray(allRecords) || allRecords.length === 0) return [];

        // Start with all records
        let filtered = [...allRecords];

        // Apply search filter if provided
        if (searchQuery.trim()) {
            filtered = filtered.filter(registro =>
                registro.descricao?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                registro.pontoExtra?.nome?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                registro.tipoPagamento?.nome?.toLowerCase().includes(searchQuery.toLowerCase())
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

        // Group by date and ponto extra
        const grouped = filtered.reduce((acc, registro) => {
            // Extract just the date part from the ISO string
            const datePart = registro.data.split('T')[0];

            // Create a date object with noon time to avoid timezone issues
            const dateObj = new Date(`${datePart}T12:00:00`);

            // Format the date for display using the browser's locale
            const date = dateObj.toLocaleDateString('pt-BR');

            const pontoExtraId = registro.ponto_extra_id;
            const pontoExtraNome = registro.pontoExtra?.nome ||
                pontosExtras?.find(p => p.id === pontoExtraId)?.nome ||
                'Ponto Extra Desconhecido';
            const lojaNome = registro.pontoExtra?.loja?.nome ||
                lojas?.find(l => l.id === registro.loja_id)?.nome ||
                'Loja Desconhecida';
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
    }, [allRecords, searchQuery, selectedTipo, selectedCategoria, pontosExtras, lojas]);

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
            pontoExtraId: group.pontoExtraId,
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
                Registros de Caixa Ponto Extra do Sistema
            </h2>

            {/* Summary Cards */}
            <SummaryCards summaryData={summaryData} isIncome={true} />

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
                        {hasLoadedAllStores ? 'Todos os Pontos Extras Carregados' : 'Carregar Todos os Pontos Extras'}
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
                    pageName="caixa-ponto-extra-sistema"
                    // Additional props for ponto extra
                    pontosExtra={pontosExtras}
                    selectedPontoExtra={selectedPontoExtra}
                    onPontoExtraChange={setSelectedPontoExtra}
                />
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
                                {selectedPontoExtra && (
                                    <span className="badge badge-sm">{pontosExtras.find(p => p.id === selectedPontoExtra)?.nome}</span>
                                )}
                                {hasLoadedAllStores && <span className="badge badge-sm badge-secondary">+ Todos os Pontos Extras</span>}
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
                                <span className="text-xs">Selecione uma loja ou ponto extra e um período para carregar os registros do sistema</span>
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
                                        <div className="badge badge-sm">{group.pontoExtraNome}</div>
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
                                    : 'Selecione uma loja ou ponto extra e um período para carregar os registros do sistema'}
                            </p>
                        </div>
                    )}
                </div>
            )}
            {/* View/Edit Modal */}
            {modalOpen && (
                <RegistroCaixaPontoExtraModal
                    isOpen={modalOpen}
                    onClose={() => handleCloseModal(false)}
                    registroCaixaPontoExtra={modalData && !modalData.batchEdit ? modalData : null}
                    multipleEntries={modalData?.batchEdit || false}
                    initialRegistros={modalData?.batchEdit ? modalData.initialRegistros : []}
                    onSave={() => handleCloseModal(true)}
                    tiposPagamento={tiposPagamento}
                    categoriasPagamento={categoriasPagamento}
                    pontosExtra={pontosExtras}
                    userId={user?.id}
                    isSistema={true} // Indicate these are system records
                    allowEditSistema={canManageSystem} // Allow editing if user has permission
                    updateRegistroCaixaPontoExtra={updateRegistroCaixaPontoExtra}
                    updateManyRegistrosCaixaPontoExtra={updateManyRegistrosCaixaPontoExtra}
                />
            )}

            {/* Reconciliation Modal */}
            {reconciliationModalOpen && (
                <PontoExtraReconciliationModal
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


