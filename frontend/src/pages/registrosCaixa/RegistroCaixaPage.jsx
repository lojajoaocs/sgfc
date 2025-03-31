import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { FaPlus, FaFilter, FaTimes, FaMoneyBill, FaCreditCard, FaWallet, FaCalendarAlt, FaChartLine } from 'react-icons/fa';
import DataTable from '../../components/common/DataTable';
import Loading from '../../components/Loading';
import RegistroCaixaModal from '../../components/modal/RegistroCaixaModal';
import ConfirmationModal from '../../components/modal/ConfirmationModal';
import { useRegistroCaixa } from '../../hooks/useRegistroCaixa';
import { useLojas } from '../../hooks/useLojas';
import { useTipoPagamento } from '../../hooks/useTipoPagamento';
import { usePermissions } from '../../hooks/usePermissions';
import { buildActionsColumn } from '../../utils/columnBuilder';
import { formatCurrency, formatDateForDisplay } from '../../utils/formattDateCurrency';
import { useDebounce } from '../../hooks/useDebounce';
import { toast } from 'react-toastify';

export default function RegistroCaixaPage() {
    // Custom hooks for data and permissions
    const { isAdmin, capacidadesArray, checkPermission, user } = usePermissions();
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
    const { tiposPagamento, isLoadingTipos } = useTipoPagamento();

    // Local state
    const [searchTerm, setSearchTerm] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [selectedLoja, setSelectedLoja] = useState('');
    const [selectedTipo, setSelectedTipo] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentRegistroCaixa, setCurrentRegistroCaixa] = useState(null);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);
    const [showFilters, setShowFilters] = useState(false);
    const [viewMode, setViewMode] = useState('list'); // 'list' or 'grouped'

    // Get today's date in YYYY-MM-DD format for default filter
    const today = new Date().toISOString().split('T')[0];
    const [quickDateFilter, setQuickDateFilter] = useState('today');

    // Apply quick date filters
    useEffect(() => {
        const now = new Date();

        if (quickDateFilter === 'today') {
            setStartDate(today);
            setEndDate(today);
        } else if (quickDateFilter === 'yesterday') {
            const yesterday = new Date(now);
            yesterday.setDate(now.getDate() - 1);
            const formattedYesterday = yesterday.toISOString().split('T')[0];
            setStartDate(formattedYesterday);
            setEndDate(formattedYesterday);
        } else if (quickDateFilter === 'thisWeek') {
            const firstDay = new Date(now);
            firstDay.setDate(now.getDate() - now.getDay());
            setStartDate(firstDay.toISOString().split('T')[0]);
            setEndDate(today);
        } else if (quickDateFilter === 'thisMonth') {
            const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
            setStartDate(firstDay.toISOString().split('T')[0]);
            setEndDate(today);
        } else if (quickDateFilter === 'custom') {
            // Do nothing, let user set custom dates
        } else {
            setStartDate('');
            setEndDate('');
        }
    }, [quickDateFilter, today]);

    // Permission options
    const permissionOptions = useMemo(() => ({
        isAdmin,
        userCapabilities: capacidadesArray || [],
        requiredCapabilities: ['ADMIN', 'GERENCIAR_CAIXA'],
        actionCapabilities: {
            edit: ['EDIT_CAIXA', 'ADMIN', 'GERENCIAR_CAIXA'],
            delete: ['DELETE_CAIXA', 'ADMIN', 'GERENCIAR_CAIXA']
        }
    }), [isAdmin, capacidadesArray]);

    // Debounced search
    const debouncedSearch = useDebounce((term) => {
        setSearchTerm(term);
    }, 300);

    // Handlers
    const handleSearchChange = (e) => {
        debouncedSearch(e.target.value);
    };

    const handleResetFilters = () => {
        setSearchTerm('');
        setStartDate('');
        setEndDate('');
        setSelectedLoja('');
        setSelectedTipo('');
        setQuickDateFilter('');
    };

    const handleOpenModal = useCallback((id = null) => {
        if (id) {
            const registroCaixa = registrosCaixa?.find(registro => registro.id === id);
            setCurrentRegistroCaixa(registroCaixa);
        } else {
            setCurrentRegistroCaixa(null);
        }
        setIsModalOpen(true);
    }, [registrosCaixa]);

    const handleCloseModal = useCallback(() => {
        setIsModalOpen(false);
        setCurrentRegistroCaixa(null);
        refetchRegistrosCaixa();
    }, [refetchRegistrosCaixa]);

    const handleDeleteClick = useCallback((id, descricao) => {
        if (!checkPermission(['DELETE_CAIXA', 'ADMIN', 'GERENCIAR_CAIXA'])) {
            toast.warning('Você não tem permissão para excluir registros de caixa');
            return;
        }

        setItemToDelete({ id, descricao });
        setDeleteModalOpen(true);
    }, [checkPermission]);

    const handleConfirmDelete = async () => {
        if (!itemToDelete) return;

        try {
            await deleteRegistroCaixa(itemToDelete.id);
            toast.success('Registro de caixa excluído com sucesso');
            setDeleteModalOpen(false);
            setItemToDelete(null);
            refetchRegistrosCaixa();
        } catch (error) {
            console.error('Error deleting registro caixa:', error);
            toast.error('Erro ao excluir registro de caixa');
        }
    };

    // Get payment type icon based on name
    const getPaymentIcon = (nome) => {
        const lowerName = nome.toLowerCase();
        if (lowerName.includes('dinheiro')) return <FaMoneyBill className="text-success" />;
        if (lowerName.includes('crédito')) return <FaCreditCard className="text-primary" />;
        if (lowerName.includes('débito')) return <FaCreditCard className="text-info" />;
        if (lowerName.includes('pix')) return <FaWallet className="text-warning" />;
        return <FaWallet />;
    };

    // Define columns
    const columns = useMemo(() => [
        {
            header: 'Data',
            accessor: 'data',
            cell: ({ value }) => formatDateForDisplay(value),
            className: 'min-w-[120px]'
        },
        {
            header: 'Loja',
            accessor: 'loja.nome',
            className: 'min-w-[150px]'
        },
        {
            header: 'Pagamentos',
            accessor: 'pagamentos',
            cell: ({ value }) => {
                if (!value || !Array.isArray(value) || value.length === 0) {
                    return <span className="text-gray-400">Sem pagamentos</span>;
                }

                // Group by payment type and sum values
                const paymentSummary = value.reduce((acc, payment) => {
                    const tipoPagamento = payment.tipo_pagamento?.nome || 'Outro';
                    if (!acc[tipoPagamento]) {
                        acc[tipoPagamento] = 0;
                    }
                    acc[tipoPagamento] += payment.valor || 0;
                    return acc;
                }, {});

                // Display payment summary as badges
                return (
                    <div className="flex flex-wrap gap-1">
                        {Object.entries(paymentSummary).map(([tipo, valor]) => (
                            <div key={tipo} className="badge badge-outline gap-1 p-1">
                                {getPaymentIcon(tipo)}
                                <span className="text-xs">{formatCurrency(valor)}</span>
                            </div>
                        ))}
                    </div>
                );
            },
            className: 'min-w-[200px]'
        },
        {
            header: 'Total',
            accessor: 'total',
            cell: ({ row }) => {
                const pagamentos = row.original.pagamentos || [];
                const total = pagamentos.reduce((sum, p) => sum + (p.valor || 0), 0);
                return <span className="font-bold">{formatCurrency(total)}</span>;
            },
            className: 'min-w-[120px]'
        },
        {
            header: 'Descrição',
            accessor: 'descricao',
            className: 'min-w-[200px]'
        },
        buildActionsColumn(
            {
                onEdit: handleOpenModal,
                onDelete: handleDeleteClick
            },
            permissionOptions
        )
    ], [permissionOptions, handleDeleteClick, handleOpenModal]);

    // Enhanced filtering with useMemo
    const filteredRegistrosCaixa = useMemo(() => {
        if (!registrosCaixa) return [];

        // Start with all registros or filtered by search term
        let filtered = searchTerm.trim()
            ? filterRegistrosCaixa(searchTerm)
            : [...registrosCaixa];

        // Apply date range filter if both dates are provided
        if (startDate && endDate) {
            filtered = filterRegistrosCaixaByDateRange(filtered, startDate, endDate);
        }

        // Apply loja filter
        if (selectedLoja) {
            filtered = filtered.filter(registro =>
                registro.loja_id === selectedLoja ||
                registro.loja?.id === selectedLoja
            );
        }

        // Apply tipo filter (entrada/saída) - this might need to be adapted for the new structure
        if (selectedTipo) {
            filtered = filtered.filter(registro => {
                const pagamentos = registro.pagamentos || [];
                return pagamentos.some(p =>
                    p.tipo_pagamento?.nome?.toLowerCase().includes(selectedTipo.toLowerCase())
                );
            });
        }

        return filtered;
    }, [
        registrosCaixa,
        searchTerm,
        startDate,
        endDate,
        selectedLoja,
        selectedTipo,
        filterRegistrosCaixa,
        filterRegistrosCaixaByDateRange
    ]);

    // Group records by date for grouped view
    const groupedRegistros = useMemo(() => {
        if (!filteredRegistrosCaixa) return {};

        return filteredRegistrosCaixa.reduce((groups, registro) => {
            const date = formatDateForDisplay(registro.data);
            if (!groups[date]) {
                groups[date] = [];
            }
            groups[date].push(registro);
            return groups;
        }, {});
    }, [filteredRegistrosCaixa]);

    // Calculate totals for summary cards
    const summaryData = useMemo(() => {
        if (!registrosCaixa) return { today: 0, week: 0, month: 0 };

        const now = new Date();
        const todayStr = now.toISOString().split('T')[0];
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - now.getDay());
        const weekStartStr = weekStart.toISOString().split('T')[0];
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthStartStr = monthStart.toISOString().split('T')[0];

        const todayRegistros = filterRegistrosCaixaByDateRange(registrosCaixa, todayStr, todayStr);
        const weekRegistros = filterRegistrosCaixaByDateRange(registrosCaixa, weekStartStr, todayStr);
        const monthRegistros = filterRegistrosCaixaByDateRange(registrosCaixa, monthStartStr, todayStr);

        return {
            today: calculateTotal(todayRegistros),
            week: calculateTotal(weekRegistros),
            month: calculateTotal(monthRegistros)
        };
    }, [registrosCaixa, filterRegistrosCaixaByDateRange, calculateTotal]);

    // Check if user has permission to create new registros
    const canCreateRegistro = useMemo(() => {
        return checkPermission(['CREATE_CAIXA', 'ADMIN', 'GERENCIAR_CAIXA']);
    }, [checkPermission]);

    return (
        <div className="flex flex-col items-center justify-center mt-4 my-4 px-2 md:px-4">
            <h2 className="text-2xl font-bold my-4">Registros de Caixa</h2>

            {/* Summary Cards - Mobile Friendly */}
            <div className="w-full max-w-6xl mb-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div className="card bg-base-200 shadow-sm">
                        <div className="card-body p-3">
                            <h3 className="card-title text-sm flex items-center">
                                <FaCalendarAlt className="mr-2 text-primary" />
                                Hoje
                            </h3>
                            <p className="text-xl font-bold">{formatCurrency(summaryData.today)}</p>
                        </div>
                    </div>
                    <div className="card bg-base-200 shadow-sm">
                        <div className="card-body p-3">
                            <h3 className="card-title text-sm flex items-center">
                                <FaCalendarAlt className="mr-2 text-secondary" />
                                Esta Semana
                            </h3>
                            <p className="text-xl font-bold">{formatCurrency(summaryData.week)}</p>
                        </div>
                    </div>
                    <div className="card bg-base-200 shadow-sm">
                        <div className="card-body p-3">
                            <h3 className="card-title text-sm flex items-center">
                                <FaCalendarAlt className="mr-2 text-accent" />
                                Este Mês
                            </h3>
                            <p className="text-xl font-bold">{formatCurrency(summaryData.month)}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Capability-based Summary Cards */}
            <div className="w-full max-w-6xl mb-4">
                <div className="card bg-base-200 shadow-sm">
                    <div className="card-body p-3">
                        <h3 className="card-title text-sm flex items-center mb-2">
                            <FaChartLine className="mr-2 text-accent" />
                            Resumo por Capacidades
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                            {/* Admin-only summary */}
                            {isAdmin && (
                                <div className="bg-base-100 rounded-lg p-2">
                                    <div className="text-xs font-medium text-primary mb-1">Administrador</div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs">Total Geral:</span>
                                        <span className="font-bold">{formatCurrency(calculateTotal(registrosCaixa || []))}</span>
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
                                        <span className="font-bold">{formatCurrency(summaryData.month)}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs">Média Diária:</span>
                                        <span className="font-bold">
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
                                        <span className="font-bold">
                                            {formatCurrency(calculateTotal(
                                                filteredRegistrosCaixa.filter(r => r.loja_id === selectedLoja)
                                            ))}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs">Registros:</span>
                                        <span className="font-bold">
                                            {filteredRegistrosCaixa.filter(r => r.loja_id === selectedLoja).length}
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
                                        <span className="font-bold">
                                            {formatCurrency(
                                                filteredRegistrosCaixa.reduce((sum, registro) => {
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
                                                filteredRegistrosCaixa.reduce((sum, registro) => {
                                                    const pagamentos = registro.pagamentos || [];
                                                    const tipoSum = pagamentos
                                                        .filter(p => p.tipo_pagamento?.nome?.toLowerCase().includes(selectedTipo.toLowerCase()))
                                                        .reduce((s, p) => s + (p.valor || 0), 0);
                                                    return sum + tipoSum;
                                                }, 0) / (calculateTotal(filteredRegistrosCaixa) || 1) * 100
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
                                        <span className="font-bold">{formatCurrency(calculateTotal(filteredRegistrosCaixa))}</span>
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

                        {/* Additional insights for admin users */}
                        {isAdmin && (
                            <div className="mt-2 bg-base-100 rounded-lg p-2">
                                <div className="text-xs font-medium mb-1">Insights Administrativos</div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs">Média por Registro:</span>
                                        <span className="font-bold">
                                            {formatCurrency(calculateTotal(filteredRegistrosCaixa) / (filteredRegistrosCaixa.length || 1))}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs">Maior Registro:</span>
                                        <span className="font-bold">
                                            {formatCurrency(Math.max(
                                                ...filteredRegistrosCaixa.map(registro =>
                                                    (registro.pagamentos || []).reduce((sum, p) => sum + (p.valor || 0), 0)
                                                ),
                                                0
                                            ))}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs">Lojas Ativas:</span>
                                        <span className="font-bold">
                                            {new Set(filteredRegistrosCaixa.map(r => r.loja_id)).size}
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
                </div>
            </div>

            {/* Action Buttons - Mobile Friendly */}
            <div className="w-full max-w-6xl mb-4">
                <div className="flex flex-wrap gap-2 justify-between">
                    <div className="flex flex-wrap gap-2">
                        <button
                            className={`btn btn-sm md:btn-md ${canCreateRegistro ? 'btn-outline' : 'btn-disabled'}`}
                            onClick={() => handleOpenModal()}
                            disabled={!canCreateRegistro}
                        >
                            <FaPlus className="mr-1" /> Novo Registro
                        </button>

                        <button
                            className={`btn btn-sm md:btn-md ${showFilters ? 'btn-active' : 'btn-outline'}`}
                            onClick={() => setShowFilters(!showFilters)}
                        >
                            <FaFilter className="mr-1" /> {showFilters ? 'Ocultar Filtros' : 'Filtros'}
                        </button>
                    </div>

                    <div className="flex gap-2">
                        <button
                            className={`btn btn-sm md:btn-md ${viewMode === 'list' ? 'btn-active' : 'btn-outline'}`}
                            onClick={() => setViewMode('list')}
                        >
                            Lista
                        </button>
                        <button
                            className={`btn btn-sm md:btn-md ${viewMode === 'grouped' ? 'btn-active' : 'btn-outline'}`}
                            onClick={() => setViewMode('grouped')}
                        >
                            Agrupado
                        </button>
                    </div>
                </div>
            </div>

            {/* Quick Date Filters - Mobile Friendly */}
            <div className="w-full max-w-6xl mb-4">
                <div className="flex flex-wrap gap-1 justify-center">
                    <button
                        className={`btn btn-xs md:btn-sm ${quickDateFilter === 'today' ? 'btn-active' : 'btn-outline'}`}
                        onClick={() => setQuickDateFilter('today')}
                    >
                        Hoje
                    </button>
                    <button
                        className={`btn btn-xs md:btn-sm ${quickDateFilter === 'yesterday' ? 'btn-active' : 'btn-outline'}`}
                        onClick={() => setQuickDateFilter('yesterday')}
                    >
                        Ontem
                    </button>
                    <button
                        className={`btn btn-xs md:btn-sm ${quickDateFilter === 'thisWeek' ? 'btn-active' : 'btn-outline'}`}
                        onClick={() => setQuickDateFilter('thisWeek')}
                    >
                        Esta Semana
                    </button>
                    <button
                        className={`btn btn-xs md:btn-sm ${quickDateFilter === 'thisMonth' ? 'btn-active' : 'btn-outline'}`}
                        onClick={() => setQuickDateFilter('thisMonth')}
                    >
                        Este Mês
                    </button>
                    <button
                        className={`btn btn-xs md:btn-sm ${quickDateFilter === 'custom' ? 'btn-active' : 'btn-outline'}`}
                        onClick={() => setQuickDateFilter('custom')}
                    >
                        Personalizado
                    </button>
                </div>
            </div>

            {/* Advanced Filters - Collapsible */}
            {showFilters && (
                <div className="bg-base-200 p-3 rounded-lg mb-4 w-full max-w-6xl">
                    <div className="flex justify-between items-center mb-2">
                        <h3 className="text-lg font-semibold">Filtros Avançados</h3>
                        <button
                            className="btn btn-sm btn-ghost"
                            onClick={handleResetFilters}
                        >
                            <FaTimes className="mr-1" /> Limpar
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                        {quickDateFilter === 'custom' && (
                            <>
                                <div className="form-control">
                                    <label className="label py-0">
                                        <span className="label-text text-xs">Data Inicial</span>
                                    </label>
                                    <input
                                        type="date"
                                        className="input input-bordered input-sm"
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
                                        className="input input-bordered input-sm"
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
                                className="select select-bordered select-sm"
                                value={selectedLoja}
                                onChange={(e) => setSelectedLoja(e.target.value)}
                            >
                                <option value="">Todas as Lojas</option>
                                {lojas?.map(loja => (
                                    <option key={loja.id} value={loja.id}>
                                        {loja.nome}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="form-control">
                            <label className="label py-0">
                                <span className="label-text text-xs">Tipo de Pagamento</span>
                            </label>
                            <select
                                className="select select-bordered select-sm"
                                value={selectedTipo}
                                onChange={(e) => setSelectedTipo(e.target.value)}
                                disabled={isLoadingTipos}
                            >
                                <option value="">Todos os Tipos</option>
                                {tiposPagamento?.map(tipo => (
                                    <option key={tipo.id} value={tipo.nome}>
                                        {tipo.nome}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="form-control">
                            <label className="label py-0">
                                <span className="label-text text-xs">Busca</span>
                            </label>
                            <input
                                type="text"
                                placeholder="Buscar por descrição..."
                                className="input input-bordered input-sm"
                                value={searchTerm}
                                onChange={handleSearchChange}
                            />
                        </div>
                    </div>
                </div>
            )}

            {isLoading ? (
                <Loading />
            ) : (
                <div className="w-full max-w-6xl">
                    {viewMode === 'list' ? (
                        // List View
                        <DataTable
                            data={filteredRegistrosCaixa}
                            columns={columns}
                            isLoading={isLoading}
                            emptyMessage="Nenhum registro de caixa encontrado"
                        />
                    ) : (
                        // Grouped View
                        <div className="space-y-4">
                            {Object.entries(groupedRegistros).length > 0 ? (
                                Object.entries(groupedRegistros).map(([date, registros]) => (
                                    <div key={date} className="card bg-base-100 shadow-sm">
                                        <div className="card-body p-3">
                                            <div className="flex justify-between items-center mb-2">
                                                <h3 className="card-title text-base">{date}</h3>
                                                <div className="badge badge-lg badge-primary">
                                                    {formatCurrency(calculateTotal(registros))}
                                                </div>
                                            </div>

                                            <div className="divider my-1"></div>

                                            {registros.map(registro => (
                                                <div key={registro.id} className="bg-base-200 rounded-lg p-2 mb-2">
                                                    <div className="flex justify-between items-center mb-1">
                                                        <span className="font-medium">{registro.loja?.nome}</span>
                                                        <div className="flex gap-2">
                                                            <button
                                                                className="btn btn-xs btn-ghost"
                                                                onClick={() => handleOpenModal(registro.id)}
                                                            >
                                                                Editar
                                                            </button>
                                                            <button
                                                                className="btn btn-xs btn-ghost text-error"
                                                                onClick={() => handleDeleteClick(registro.id, registro.descricao)}
                                                            >
                                                                Excluir
                                                            </button>
                                                        </div>
                                                    </div>

                                                    <div className="flex flex-wrap gap-1 mb-1">
                                                        {registro.pagamentos?.map(payment => (
                                                            <div key={payment.id} className="badge badge-outline gap-1 p-1">
                                                                {getPaymentIcon(payment.tipo_pagamento?.nome || '')}
                                                                <span className="text-xs">
                                                                    {payment.tipo_pagamento?.nome}: {formatCurrency(payment.valor)}
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>

                                                    {registro.descricao && (
                                                        <p className="text-xs text-gray-500">{registro.descricao}</p>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-8">
                                    <p className="text-gray-500">Nenhum registro de caixa encontrado</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {isModalOpen && (
                <RegistroCaixaModal
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    registroCaixa={currentRegistroCaixa}
                    tiposPagamento={tiposPagamento}
                    lojas={lojas}
                    userId={user?.id}
                />
            )}

            <ConfirmationModal
                isOpen={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                onConfirm={handleConfirmDelete}
                title="Excluir Registro de Caixa"
                message={`Tem certeza que deseja excluir este registro de caixa${itemToDelete?.descricao ? ` (${itemToDelete.descricao})` : ''}? Esta ação não pode ser desfeita.`}
                confirmText="Sim, excluir"
                cancelText="Cancelar"
            />
        </div>
    );


}
