import React, { useState, useCallback, useMemo } from 'react';
import {
    FaPlus, FaFilter, FaMoneyBill, FaCreditCard, FaMoneyBillWave,
    FaCalendarAlt, FaEdit, FaTrash, FaChevronRight, FaChevronDown
} from 'react-icons/fa';
import Loading from '../../components/Loading';
import RegistroCaixaModal from '../../components/modal/RegistroCaixaModal';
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

export default function RegistroCaixaPage() {
    // Custom hooks
    const { checkPermission, user } = usePermissions();
    const {
        registrosCaixa,
        isLoading,
        deleteRegistroCaixa,
        refetchRegistrosCaixa,
        filterRegistrosCaixa,
        filterRegistrosCaixaByDateRange,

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

    // Filter data based on user's assigned stores if not admin
    const filteredRegistrosCaixa = useMemo(() => {
        if (!registrosCaixa) return [];

        // If user has full access, return all records
        if (hasFullAccess) return registrosCaixa;

        // Otherwise, filter by user's assigned stores
        if (user && user.colaboradores && user.colaboradores.length > 0) {
            const userStoreIds = user.colaboradores.map(col => col.loja_id);
            return registrosCaixa.filter(registro =>
                userStoreIds.includes(registro.loja_id) ||
                userStoreIds.includes(registro.loja?.id)
            );
        }

        return [];
    }, [registrosCaixa, hasFullAccess, user]);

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

    // Group data by date and loja
    const groupedData = useMemo(() => {
        if (!filteredRegistrosCaixa) return [];

        // Start with all records
        let filtered = [...filteredRegistrosCaixa];

        // Apply search filter if provided
        if (searchQuery.trim()) {
            filtered = filterRegistrosCaixa(searchQuery);

            // If user doesn't have full access, filter by their stores
            if (!hasFullAccess && user && user.colaboradores && user.colaboradores.length > 0) {
                const userStoreIds = user.colaboradores.map(col => col.loja_id);
                filtered = filtered.filter(registro =>
                    userStoreIds.includes(registro.loja_id) ||
                    userStoreIds.includes(registro.loja?.id)
                );
            }
        }

        // Apply date filter ONLY if both dates are provided and no specific years are selected
        // If years are specifically selected, skip date range filter to avoid conflicts
        if (startDate && endDate && selectedYears.length === 1 && selectedYears.includes(new Date().getFullYear())) {
            // Only apply date filter if just current year is selected (normal date filtering)
            filtered = filterRegistrosCaixaByDateRange(filtered, startDate, endDate);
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
            const dateA = new Date(a.registros[0].data);
            const dateB = new Date(b.registros[0].data);
            return dateB - dateA;
        });
    }, [filteredRegistrosCaixa, searchQuery, startDate, endDate, selectedLoja, selectedTipo, selectedCategoria, selectedYears, filterRegistrosCaixa, filterRegistrosCaixaByDateRange, hasFullAccess, user]);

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

    // Reset filters
    const resetFilters = useCallback(() => {
        setSearchQuery('');
        setSelectedLoja('');
        setSelectedTipo('');
        setStartDate('');
        setEndDate('');
        setDateFilter('');
        setSearchInputValue('');
        setSelectedCategoria('');
        setSelectedYears([new Date().getFullYear()]); // Reset to current year only
    }, []);

    const confirmMultiDelete = useCallback(async (registros) => {
        if (!registros || !registros.length || !canDelete) return;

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
    }, [deleteRegistroCaixa, refetchRegistrosCaixa, canDelete]);

    const handleMultiDeleteClick = useCallback((group) => {
        if (!canDelete) {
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
    }, [canDelete, confirmMultiDelete]);

    // HANDLERS FOR MODALS

    // Open modal for new registro
    const handleNewRegistro = useCallback(() => {
        if (!canCreate) {
            toast.warning('Você não tem permissão para criar registros de caixa');
            return;
        }

        setModalData(null);
        setModalOpen(true);
    }, [canCreate]);

    // Open modal for editing a registro
    const handleEditRegistro = useCallback((registro) => {
        if (!canEdit) {
            toast.warning('Você não tem permissão para editar registros de caixa');
            return;
        }

        // Check if user can edit this store's records
        if (!hasFullAccess && user && user.colaboradores) {
            const userStoreIds = user.colaboradores.map(col => col.loja_id);
            const registroLojaId = registro.loja?.id || registro.loja_id;

            if (!userStoreIds.includes(registroLojaId)) {
                toast.warning('Você não tem permissão para editar registros desta loja');
                return;
            }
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
                // Format display value for currency using utility function
                displayValue: formatCurrency(payment.valor).replace('R$ ', '')
            }))
        };

        setModalData(formattedRegistro);
        setModalOpen(true);
    }, [canEdit, hasFullAccess, user]);

    // For batch edit:
    const handleBatchEdit = useCallback((group) => {
        if (!canEdit) {
            toast.warning('Você não tem permissão para editar registros de caixa');
            return;
        }

        // Check if user can edit this store's records
        if (!hasFullAccess && user && user.colaboradores) {
            const userStoreIds = user.colaboradores.map(col => col.loja_id);

            if (!userStoreIds.includes(group.lojaId)) {
                toast.warning('Você não tem permissão para editar registros desta loja');
                return;
            }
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
                    // Format display value for currency using utility function
                    displayValue: formatCurrency(payment.valor).replace('R$ ', '')
                }))
            })),
            // Include metadata about the group
            lojaId: group.lojaId,
            date: group.date
        });
        setModalOpen(true);
    }, [canEdit, hasFullAccess, user]);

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
        if (!canDelete) {
            toast.warning('Você não tem permissão para excluir registros de caixa');
            return;
        }

        // Check if user can delete this store's records
        if (!hasFullAccess && user && user.colaboradores) {
            const userStoreIds = user.colaboradores.map(col => col.loja_id);
            const registroLojaId = registro.loja?.id || registro.loja_id;

            if (!userStoreIds.includes(registroLojaId)) {
                toast.warning('Você não tem permissão para excluir registros desta loja');
                return;
            }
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
    }, [canDelete, confirmDelete, hasFullAccess, user]);

    // Calculate totals for summary cards based on filtered data (respecting all filters)
    const totals = useMemo(() => {
        if (!canViewSummaries) {
            return { total: 0, today: 0, week: 0, month: 0 };
        }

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
    }, [groupedData, canViewSummaries]);

    // Calculate totals by payment type for summary cards (using filtered data)
    const paymentTypeTotals = useMemo(() => {
        if (!tiposPagamento || !canViewSummaries) return [];

        // Get all filtered records from groupedData
        const filteredRecords = groupedData.flatMap(group => group.registros);
        
        if (filteredRecords.length === 0) return [];

        // Create a map to store totals by payment type
        const totalsMap = {};

        // Initialize totals for each payment type
        tiposPagamento.forEach(tipo => {
            totalsMap[tipo.id] = {
                id: tipo.id,
                nome: tipo.descricao,
                total: 0
            };
        });

        // Calculate totals using the utility function for consistent parsing
        filteredRecords.forEach(registro => {
            const tipoId = registro.tipo_pagamento_id || registro.tipoPagamento?.id;
            if (tipoId && totalsMap[tipoId]) {
                totalsMap[tipoId].total += parseCurrencyValue(registro.valor);
            }
        });

        // Convert to array and sort by total (highest first)
        return Object.values(totalsMap).sort((a, b) => b.total - a.total);
    }, [groupedData, tiposPagamento, canViewSummaries]);

    // Define columns for EnhancedDataTable
    const columns = useMemo(() => [
        {
            header: 'Data/Loja',
            accessor: 'id',
            className: 'w-1/3',
            render: (group) => (
                <div className="flex items-center">
                    <button
                        className="btn btn-ghost btn-xs mr-1"
                        onClick={(e) => {
                            e.stopPropagation();
                            toggleGroup(group.id);
                        }}
                    >
                        {expandedGroups[group.id] ?
                            <FaChevronDown className="text-primary text-xs" /> :
                            <FaChevronRight className="text-primary text-xs" />
                        }
                    </button>
                    <div>
                        <div className="font-bold text-xs">{group.date}</div>
                        <div className="text-xs opacity-70">{group.lojaNome}</div>
                    </div>
                </div>
            )
        },
        {
            header: 'Registros',
            accessor: 'registros',
            className: 'w-1/4 text-center',
            render: (group) => (
                <div className="badge badge-primary badge-sm">{group.registros.length}</div>
            )
        },
        {
            header: 'Total',
            accessor: 'total',
            className: 'w-1/4 text-right',
            render: (group) => (
                <div className="text-base font-bold">
                    {formatCurrency(group.total)}
                </div>
            )
        },
        {
            header: 'Ações',
            accessor: 'actions',
            className: 'min-w-[50px] text-center',
            render: (group) => (
                <div className="flex justify-left gap-1">
                    {canEdit && (
                        <button
                            className="btn btn-ghost btn-xs text-info"
                            onClick={(e) => {
                                e.stopPropagation();
                                handleBatchEdit(group);
                            }}
                            disabled={!hasFullAccess && user?.colaboradores && !user.colaboradores.some(col => col.loja_id === group.lojaId)}
                        >
                            <FaEdit size={12} />
                        </button>
                    )}
                    {canDelete && (
                        <button
                            className="btn btn-ghost btn-xs text-error"
                            onClick={(e) => {
                                e.stopPropagation();
                                handleMultiDeleteClick(group);
                            }}
                            disabled={!hasFullAccess && user?.colaboradores && !user.colaboradores.some(col => col.loja_id === group.lojaId)}
                        >
                            <FaTrash size={12} />
                        </button>
                    )}
                </div>
            )
        }
    ], [expandedGroups, toggleGroup, canEdit, canDelete, handleBatchEdit, handleMultiDeleteClick, hasFullAccess, user]);

    // Define expandable row configuration for EnhancedDataTable - more compact
    const expandableConfig = useMemo(() => ({
        isRowExpanded: (group) => expandedGroups[group.id] === true,
        onRowClick: (group) => toggleGroup(group.id),
        renderExpandedContent: (group) => (
            <div className="p-1 space-y-2">
                {/* Registros Table */}
                <div className="overflow-x-auto">
                    <table className="table table-xs w-full">
                        <thead>
                            <tr className="text-xs">
                                <th className="py-1">Descrição</th>
                                <th className="py-1">Tipo</th>
                                <th className="py-1">Categoria</th>
                                <th className="py-1 text-right">Valor</th>
                                <th className="py-1 text-center">Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            {group.registros.map(registro => (
                                <tr key={registro.id} className="hover:bg-base-200 text-xs">
                                    <td className="py-1">{registro.descricao || '-'}</td>
                                    <td className="py-1">
                                        {registro.tipoPagamento?.nome ||
                                            tiposPagamento.find(t => t.id === registro.tipo_pagamento_id)?.descricao ||
                                            '-'}
                                    </td>
                                    <td className="py-1">
                                        {registro.categoriaPagamento?.nome ||
                                            categoriasPagamento.find(c => c.id === registro.categoria_pagamento_id)?.nome ||
                                            '-'}
                                    </td>
                                    <td className="py-1 text-right font-medium">
                                        {formatCurrency(registro.valor)}
                                    </td>
                                    <td className="py-1 text-center">
                                        <div className="flex justify-center gap-1">
                                            {canEdit && (
                                                <button
                                                    className="btn btn-ghost btn-xs p-0 h-5 min-h-0 text-info"
                                                    onClick={() => handleEditRegistro(registro)}
                                                    disabled={!hasFullAccess && user?.colaboradores && !user.colaboradores.some(col => col.loja_id === (registro.loja?.id || registro.loja_id))}
                                                >
                                                    <FaEdit size={10} />
                                                </button>
                                            )}
                                            {canDelete && (
                                                <button
                                                    className="btn btn-ghost btn-xs p-0 h-5 min-h-0 text-error"
                                                    onClick={() => handleDeleteClick(registro)}
                                                    disabled={!hasFullAccess && user?.colaboradores && !user.colaboradores.some(col => col.loja_id === (registro.loja?.id || registro.loja_id))}
                                                >
                                                    <FaTrash size={10} />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr className="text-xs">
                                <td colSpan="3" className="py-1 text-right font-bold">Total:</td>
                                <td className="py-1 text-right font-bold">{formatCurrency(group.total)}</td>
                                <td></td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        )
    }), [
        expandedGroups,
        toggleGroup,
        tiposPagamento,
        categoriasPagamento,
        canEdit,
        canDelete,
        handleEditRegistro,
        handleDeleteClick,
        hasFullAccess,
        user
    ]);

    // Export filter parameters
    const exportFilterParams = useMemo(() => {
        return {
            searchQuery,
            startDate,
            endDate,
            lojaId: selectedLoja,
            tipoId: selectedTipo,
            categoriaId: selectedCategoria
        };
    }, [searchQuery, startDate, endDate, selectedLoja, selectedTipo, selectedCategoria]);

    return (
        <div className="p-4 max-w-screen-xl mx-auto">
            <h2 className="text-2xl font-bold mb-2 text-center flex items-center justify-center">
                <FaMoneyBillWave className="mr-2 text-primary" size={24} />
                Registros de Caixa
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
                                <p className="text-lg font-bold text-primary">{formatCurrency(totals.total)}</p>
                            </div>
                        </div>
                        <div className="card bg-base-200 shadow-sm">
                            <div className="card-body p-2">
                                <div className="flex items-center gap-1">
                                    <FaCalendarAlt className="text-success text-xs" />
                                    <h3 className="card-title text-xs">Hoje</h3>
                                </div>
                                <p className="text-lg font-bold text-success">{formatCurrency(totals.today)}</p>
                            </div>
                        </div>
                        <div className="card bg-base-200 shadow-sm">
                            <div className="card-body p-2">
                                <div className="flex items-center gap-1">
                                    <FaCalendarAlt className="text-info text-xs" />
                                    <h3 className="card-title text-xs">Semana</h3>
                                </div>
                                <p className="text-lg font-bold text-info">{formatCurrency(totals.week)}</p>
                            </div>
                        </div>
                        <div className="card bg-base-200 shadow-sm">
                            <div className="card-body p-2">
                                <div className="flex items-center gap-1">
                                    <FaCalendarAlt className="text-secondary text-xs" />
                                    <h3 className="card-title text-xs">Mês</h3>
                                </div>
                                <p className="text-lg font-bold text-secondary">{formatCurrency(totals.month)}</p>
                            </div>
                        </div>
                    </div>

                    {/* Payment Type Summary Cards */}
                    {paymentTypeTotals.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-1">
                            {paymentTypeTotals.slice(0, 4).map(tipo => (
                                <div key={tipo.id} className="card bg-base-200 shadow-sm">
                                    <div className="card-body p-2">
                                        <div className="flex items-center gap-1">
                                            <FaCreditCard className="text-primary text-xs" />
                                            <h3 className="card-title text-xs truncate">{tipo.nome}</h3>
                                        </div>
                                        <p className="text-lg font-bold text-primary">{formatCurrency(tipo.total)}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2 justify-center mb-2">
                <button
                    onClick={handleNewRegistro}
                    className={`btn btn-sm ${canCreate ? 'btn-outline' : 'btn-disabled'}`}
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

                <AdvancedExportButtons
                    data={filteredRegistrosCaixa}
                    fileName="registros_caixa"
                    title="Relatório de Registros de Caixa"
                    type="caixa"
                    disabled={isLoading || !filteredRegistrosCaixa || filteredRegistrosCaixa.length === 0 || !canExport}
                    filterParams={exportFilterParams}
                    initialServerSide={true}
                    showOptions={true}
                    lojas={lojas}
                />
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

            {/* Main Content with EnhancedDataTable */}
            {isLoading ? (
                <Loading />
            ) : groupTotals.length === 0 ? (
                <div className="text-center p-8 bg-base-200 rounded-lg">
                    <p className="text-lg">Nenhum registro de caixa encontrado</p>
                </div>
            ) : (
                <EnhancedDataTable
                    data={groupTotals}
                    columns={columns}
                    expandableConfig={expandableConfig}
                    isLoading={isLoading}
                    emptyMessage="Nenhum registro de caixa encontrado"
                    containerWidth="max-w-full"
                    showSearch={false}
                    showActiveFilter={false}
                    showLojaFilter={false}
                    createButtonPosition="none"
                    tableSize="xs"
                    compact={true}
                />
            )}

            {/* Modal for creating/editing registros */}
            <RegistroCaixaModal
                isOpen={modalOpen}
                onClose={handleCloseModal}
                initialData={modalData}
                lojas={hasFullAccess ? lojas : lojas.filter(loja =>
                    user?.colaboradores?.some(col => col.loja_id === loja.id)
                )}
                tiposPagamento={tiposPagamento}
                categoriasPagamento={categoriasPagamento}
                userId={user?.id}
                isSistema={false}
                allowEditSistema={checkPermission(['EDIT_SISTEMA_CAIXA', 'ADMIN'])}
            />
        </div>
    );
}


