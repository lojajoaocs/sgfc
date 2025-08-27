import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { FaPlus, FaChartLine, FaCalendarAlt, FaTrophy, FaCheck, FaTable, FaFire, FaSearch } from 'react-icons/fa';
import Loading from '../../components/Loading';
import MetaModal from '../../components/modal/MetaModal';
import { useMetas } from '../../hooks/useMetas';
import { useLojas } from '../../hooks/useLojas';
import { useCampanhas } from '../../hooks/useCampanhas';
import { usePermissions } from '../../hooks/usePermissions';
import { toast } from 'react-toastify';
import { formatCurrency } from '../../utils/formattDateCurrency';
import AdvancedExportButtons from '../../components/export/AdvancedExportButtons';
import EnhancedDataTable from '../../components/common/EnhancedDataTable';
import { useVerificationMeta } from '../../hooks/useVerificationMeta.jsx';

// Utility function for responsive text sizing
const getResponsiveTextClass = (value, baseSize = 'text-2xl') => {
    const text = String(value || '');
    const length = text.length;
    
    if (baseSize === 'text-2xl') {
        if (length <= 8) return 'text-2xl';
        if (length <= 12) return 'text-lg';
        if (length <= 16) return 'text-base';
        if (length <= 20) return 'text-sm';
        return 'text-xs';
    }
    return baseSize;
};

// Toast confirmation component
const ToastWithConfirmation = ({ closeToast, onConfirm, metaName }) => (
    <div>
        <p className="mb-2 text-sm">Tem certeza que deseja excluir a meta "{metaName}"? Esta ação não pode ser desfeita.</p>
        <div className="flex justify-end gap-2">
            <button
                onClick={closeToast}
                className="px-2 py-1 text-xs bg-gray-200 text-gray-800 rounded"
            >
                Cancelar
            </button>
            <button
                onClick={() => {
                    onConfirm();
                    closeToast();
                }}
                className="px-2 py-1 text-xs bg-red-500 text-white rounded"
            >
                Excluir
            </button>
        </div>
    </div>
);

export default function MetaPage() {
    // Custom hooks for data and state management
    const {
        filteredMetas,
        isLoading: isLoadingMetas,
        searchQuery,
        setSearchQuery,
        showActive,
        setShowActive,
        selectedLoja,
        setSelectedLoja,
        updateMetaStatus,
        deleteMeta,
        refetchMetas
    } = useMetas();

    const { lojas, isLoading: isLoadingLojas } = useLojas();
    const { isLoading: isLoadingCampanhas } = useCampanhas();

    // Use the usePermissions hook which handles both admin status and specific capabilities
    const { checkPermission } = usePermissions();

    // Use the verification hook
    const { verifyMeta, isVerifying } = useVerificationMeta(refetchMetas);

    // Local state for modals
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedMetaId, setSelectedMetaId] = useState(null);
    const [selectedMeta, setSelectedMeta] = useState(null);

    // State for expandable rows
    const [expandedRowId, setExpandedRowId] = useState(null);
    
    // State for period filter
    const [periodFilter, setPeriodFilter] = useState('current'); // 'current', 'lastMonth', 'currentYear'

    // Determine if we're in a loading state
    const isLoading = isLoadingMetas || isLoadingLojas || isLoadingCampanhas;

    // Filter metas by period
    const metasFilteredByPeriod = useMemo(() => {
        if (!filteredMetas) return [];
        
        const now = new Date();
        const currentDate = now.toISOString().split('T')[0];
        
        return filteredMetas.filter(meta => {
            const dataInicial = new Date(meta.data_inicial).toISOString().split('T')[0];
            const dataFinal = new Date(meta.data_final).toISOString().split('T')[0];
            
            switch (periodFilter) {
                case 'current':
                    // Show metas where current date is within the period
                    return currentDate >= dataInicial && currentDate <= dataFinal;
                
                case 'lastMonth': {
                    // Show metas from last month
                    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
                    const lastMonthStart = lastMonth.toISOString().split('T')[0];
                    const lastMonthEndStr = lastMonthEnd.toISOString().split('T')[0];
                    
                    // Meta period overlaps with last month
                    return !(dataFinal < lastMonthStart || dataInicial > lastMonthEndStr);
                }
                
                case 'currentYear': {
                    // Show metas from current year
                    const yearStart = `${now.getFullYear()}-01-01`;
                    const yearEnd = `${now.getFullYear()}-12-31`;
                    
                    // Meta period overlaps with current year
                    return !(dataFinal < yearStart || dataInicial > yearEnd);
                }
                
                default:
                    return true;
            }
        });
    }, [filteredMetas, periodFilter]);

    useEffect(() => {
        console.log("expandedRowId changed to:", expandedRowId);
    }, [expandedRowId]);

    // Optimized handleActiveChange with permission check
    const handleActiveChange = useCallback(async (meta) => {
        if (!checkPermission(['ADMIN', 'UPDATE_STATUS'])) {
            toast.warning('Você não tem permissão para alterar o status');
            return;
        }

        try {
            await updateMetaStatus({ id: meta.id, ativo: !meta.ativo });
        } catch (error) {
            console.error('Failed to update status:', error);
        }
    }, [checkPermission, updateMetaStatus]);

    // Add a new function to handle the confirmed deletion
    const handleDeleteMetaConfirmed = useCallback(async (id) => {
        if (!checkPermission(['ADMIN', 'DELETE_META'])) {
            toast.warning('Você não tem permissão para excluir metas');
            return false;
        }

        try {
            await deleteMeta(id);
            toast.success('Meta excluída com sucesso');
            return true;
        } catch (error) {
            console.error('Failed to delete meta:', error);
            toast.error('Falha ao excluir meta');
            return false;
        }
    }, [checkPermission, deleteMeta]);

    const openDeleteModal = useCallback((meta) => {
        if (!checkPermission(['ADMIN', 'DELETE_META'])) {
            toast.warning('Você não tem permissão para excluir metas');
            return;
        }

        // Show toast with confirmation buttons instead of opening modal
        toast.warn(
            ({ closeToast }) => (
                <ToastWithConfirmation
                    closeToast={closeToast}
                    onConfirm={() => handleDeleteMetaConfirmed(meta.id)}
                    metaName={meta.nome}
                />
            ),
            {
                position: "top-center",
                autoClose: false,
                hideProgressBar: false,
                closeOnClick: false,
                pauseOnHover: true,
                draggable: true,
                progress: undefined,
                theme: "light",
                className: "bg-yellow-100 text-gray-800 font-medium py-2 px-4 rounded-lg"
            }
        );
    }, [checkPermission, handleDeleteMetaConfirmed]);

    // Row click handler with permission check
    const handleRowClick = useCallback((meta) => {
        console.log("Row clicked:", meta.id)
        //setExpandedRowId(expandedRowId === meta.id ? null : meta.id);
        setExpandedRowId(prevId => {
            const newId = prevId === meta.id ? null : meta.id;
            console.log("Setting expandedRowId to:", newId);
            return newId;
        });
    }, []);

    // New meta handler with permission check
    const handleNewMeta = useCallback(() => {
        if (!checkPermission(['ADMIN', 'CREATE_META'])) {
            toast.warning('Você não tem permissão para criar metas');
            return;
        }

        setSelectedMetaId(null);
        setIsModalOpen(true);
    }, [checkPermission]);

    // Edit meta handler with permission check
    const handleEditMeta = useCallback((meta) => {
        if (!checkPermission(['ADMIN', 'EDIT_META'])) {
            toast.warning('Você não tem permissão para editar metas');
            return;
        }

        console.log('MetaPage: Editing meta:', meta);
        console.log('MetaPage: Meta loja_campanha:', meta.loja_campanha);
        
        setSelectedMetaId(meta.id);
        setSelectedMeta(meta);
        setIsModalOpen(true);
    }, [checkPermission]);

    const handleCloseModal = useCallback(() => {
        setIsModalOpen(false);
        setSelectedMetaId(null);
        setSelectedMeta(null);
    }, []);

    const handleSaveMeta = useCallback(() => {
        refetchMetas();
        setIsModalOpen(false);
    }, [refetchMetas]);

    // Handle meta verification
    const handleVerifyMeta = useCallback(async (meta) => {
        if (!checkPermission(['ADMIN'])) {
            toast.warning('Você não tem permissão para verificar metas');
            return;
        }

        try {
            await verifyMeta(meta.id);
        } catch (error) {
            console.error('Error verifying meta:', error);
        }
    }, [checkPermission, verifyMeta]);

    // Calculate progress percentage for a meta
    const calculateProgress = useCallback((meta) => {
        if (!meta.valor || meta.valor === 0) return 0;

        // Convert values to numbers if they're strings
        let targetValue = meta.valor;
        let realizedValue = meta.valor_realizado || 0;

        if (typeof targetValue === 'string') {
            targetValue = parseFloat(targetValue.replace(/\./g, '').replace(',', '.')) || 0;
        }

        if (typeof realizedValue === 'string') {
            realizedValue = parseFloat(realizedValue.replace(/\./g, '').replace(',', '.')) || 0;
        }

        // Remove the Math.min(100, ...) to allow progress to exceed 100%
        return (realizedValue / targetValue) * 100;
    }, []);

    // Determine status based on progress and percentages
    const getMetaStatus = useCallback((meta) => {
        const progress = calculateProgress(meta);

        // Calculate the threshold values based on percentages
        const superMetaThreshold = 100 + (meta.super_meta_percentual || 30);
        const desafioThreshold = superMetaThreshold + (meta.desafio_percentual || 30);

        if (progress >= desafioThreshold) {
            return { status: 'desafio', label: 'Desafio', color: 'text-secondary' };
        } else if (progress >= superMetaThreshold) {
            return { status: 'super', label: 'Super', color: 'text-accent' };
        } else if (progress >= 100) {
            return { status: 'completa', label: 'Completa', color: 'text-success' };
        } else {
            return { status: 'pendente', label: 'Pendente', color: 'text-primary' };
        }
    }, [calculateProgress]);

    // Export filter parameters
    const exportFilterParams = useMemo(() => {
        return {
            lojaId: selectedLoja || undefined,
            showActive: showActive || undefined,
            searchQuery: searchQuery || undefined
        };
    }, [selectedLoja, showActive, searchQuery]);

    // Check if user has export permission
    const canExport = useMemo(() => checkPermission(['EXPORT_META', 'ADMIN']), [checkPermission]);

    // Calculate grand total for summary cards
    const grandTotal = useMemo(() => {
        let totalMeta = 0;
        let totalRealizado = 0;
        let achievementCounts = { super: 0, desafio: 0, completa: 0 };
        let lojasWithMetas = new Set();

        metasFilteredByPeriod.forEach(meta => {
            if (!meta.ativo) return;

            // Add loja to set
            if (meta.loja_campanha?.loja_id) {
                lojasWithMetas.add(meta.loja_campanha.loja_id);
            }

            // Convert values to numbers if they're strings
            let valorMeta = meta.valor;
            let valorRealizado = meta.valor_realizado || 0;

            if (typeof valorMeta === 'string') {
                valorMeta = parseFloat(valorMeta.replace(/\./g, '').replace(',', '.')) || 0;
            }

            if (typeof valorRealizado === 'string') {
                valorRealizado = parseFloat(valorRealizado.replace(/\./g, '').replace(',', '.')) || 0;
            }

            totalMeta += valorMeta;
            totalRealizado += valorRealizado;

            // Count achievements
            const status = getMetaStatus(meta).status;
            if (status === 'super') achievementCounts.super++;
            else if (status === 'desafio') achievementCounts.desafio++;
            else if (status === 'completa') achievementCounts.completa++;
        });

        return {
            meta: totalMeta,
            realizado: totalRealizado,
            achievements: achievementCounts,
            lojasCount: lojasWithMetas.size,
            progressPercentage: totalMeta > 0 ? (totalRealizado / totalMeta) * 100 : 0
        };
    }, [metasFilteredByPeriod, getMetaStatus]);

    // Define columns for the EnhancedDataTable
    const columns = useMemo(() => [
        {
            header: 'Nome',
            accessor: 'nome',
            render: (meta) => (
                <div className="font-medium">
                    {meta.nome}
                    {!meta.ativo && <span className="ml-2 badge badge-sm badge-ghost">Inativo</span>}
                </div>
            )
        },
        {
            header: 'Loja',
            accessor: 'loja',
            render: (meta) => meta.loja_campanha?.loja?.nome || 'N/A'
        },
        {
            header: 'Valor Meta',
            accessor: 'valor',
            className: 'text-right',
            render: (meta) => (
                <span className="font-medium">
                    {typeof meta.valor === 'number'
                        ? `R$ ${formatCurrency(meta.valor)}`
                        : `R$ ${meta.valor || '0,00'}`}
                </span>
            )
        },
        {
            header: 'Realizado',
            accessor: 'valor_realizado',
            className: 'text-right',
            render: (meta) => (
                <span className="font-medium">
                    {typeof meta.valor_realizado === 'number'
                        ? `R$ ${formatCurrency(meta.valor_realizado)}`
                        : `R$ ${meta.valor_realizado || '0,00'}`}
                </span>
            )
        },
        {
            header: 'Progresso',
            accessor: 'progresso',
            className: 'text-center',
            render: (meta) => {
                const progress = calculateProgress(meta);
                const status = getMetaStatus(meta);

                return (
                    <div className="flex items-center justify-center gap-1">
                        <progress
                            className={`progress ${status.status === 'super'
                                ? 'progress-secondary'
                                : status.status === 'desafio'
                                    ? 'progress-info'
                                    : 'progress-success'
                                } w-16`}
                            value={Math.min(100, progress)}
                            max="100"
                        ></progress>
                        <span className="text-xs">{progress.toFixed(1)}%</span>
                    </div>
                );
            }
        },
        {
            header: 'Status',
            accessor: 'status',
            className: 'text-center',
            render: (meta) => {
                const status = getMetaStatus(meta);
                return (
                    <span className={`badge badge-xs ${status.status === 'super'
                        ? 'badge-secondary'
                        : status.status === 'desafio'
                            ? 'badge-info'
                            : status.status === 'completa'
                                ? 'badge-success'
                                : 'badge-primary'
                        } whitespace-nowrap`}>
                        {status.label}
                    </span>
                );
            }
        },
        {
            header: 'Período',
            accessor: 'periodo',
            className: 'text-center',
            render: (meta) => (
                <div className="text-xs">
                    <div>{new Date(meta.data_inicial).toLocaleDateString('pt-BR')}</div>
                    <div>até {new Date(meta.data_final).toLocaleDateString('pt-BR')}</div>
                </div>
            )
        }
    ], [calculateProgress, getMetaStatus]);

    // Define expandable row configuration
    const expandableConfig = useMemo(() => ({
        //isRowExpanded: (meta) => meta.id === expandedRowId,
        isRowExpanded: (meta) => {
            const isExpanded = meta.id === expandedRowId;
            //console.log("Checking if row is expanded:", meta.id, expandedRowId, isExpanded);
            return isExpanded;
        },
        onRowClick: handleRowClick,
        renderExpandedContent: (meta) => {
            // Calculate values for this meta (used for desafio/super meta calculations)
            let valorMeta = 0;

            if (typeof meta.valor === 'number') {
                valorMeta = meta.valor;
            } else if (typeof meta.valor === 'string') {
                valorMeta = parseFloat(meta.valor.replace(/\./g, '').replace(',', '.')) || 0;
            }

            const percentage = calculateProgress(meta);
            const status = getMetaStatus(meta);

            return (
                <div className="p-2 space-y-3">
                    {/* Meta Details */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {/* Basic Information */}
                        <div className="card bg-base-100 shadow-sm">
                            <div className="card-body p-2 sm:p-3">
                                <h3 className="text-xs font-bold flex items-center gap-1 mb-1">
                                    <FaTable className="text-primary" size={10} />
                                    Informações Básicas
                                </h3>
                                <div className="divider my-0.5"></div>
                                <div className="space-y-1 text-xs">
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Campanha:</span>
                                        <span className="font-medium">{meta.loja_campanha?.campanha?.nome || 'N/A'}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Loja:</span>
                                        <span className="font-medium">{meta.loja_campanha?.loja?.nome || 'N/A'}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Criado em:</span>
                                        <span className="font-medium">
                                            {meta.created_at ? new Date(meta.created_at).toLocaleDateString('pt-BR') : 'N/A'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Progress Information */}
                        <div className="card bg-base-100 shadow-sm">
                            <div className="card-body p-2 sm:p-3">
                                <h3 className="text-xs font-bold flex items-center gap-1 mb-1">
                                    <FaChartLine className="text-success" size={10} />
                                    Progresso
                                </h3>
                                <div className="divider my-0.5"></div>
                                <div className="space-y-1 text-xs">
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Meta:</span>
                                        <span className="font-medium">
                                            {typeof meta.valor === 'number'
                                                ? `R$ ${formatCurrency(meta.valor)}`
                                                : `R$ ${meta.valor || '0,00'}`}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Realizado:</span>
                                        <span className="font-medium">
                                            {typeof meta.valor_realizado === 'number'
                                                ? `R$ ${formatCurrency(meta.valor_realizado)}`
                                                : `R$ ${meta.valor_realizado || '0,00'}`}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Progresso:</span>
                                        <span className="font-medium">{percentage.toFixed(1)}%</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Status:</span>
                                        <span className={`font-medium ${status.color}`}>{status.label}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Achievement Thresholds */}
                        <div className="card bg-base-100 shadow-sm">
                            <div className="card-body p-2 sm:p-3">
                                <h3 className="text-xs font-bold flex items-center gap-1 mb-1">
                                    <FaTrophy className="text-secondary" size={10} />
                                    Metas Adicionais
                                </h3>
                                <div className="divider my-0.5"></div>
                                <div className="space-y-1 text-xs">
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Super Meta:</span>
                                        <span className="font-medium">
                                            {meta.super_meta_percentual || 30}% ({(valorMeta * (1 + (meta.super_meta_percentual || 30) / 100)).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })})
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Desafio:</span>
                                        <span className="font-medium">
                                            {meta.desafio_percentual || 30}% ({(valorMeta * (1 + (meta.super_meta_percentual || 30) / 100) * (1 + (meta.desafio_percentual || 30) / 100)).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })})
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Período:</span>
                                        <span className="font-medium">
                                            {new Date(meta.data_inicial).toLocaleDateString('pt-BR')} até {new Date(meta.data_final).toLocaleDateString('pt-BR')}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex justify-end gap-2 pt-1 border-t border-base-300">
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                handleEditMeta(meta);
                            }}
                            className="btn btn-xs btn-primary"
                            disabled={!checkPermission(['ADMIN', 'EDIT_META'])}
                        >
                            Editar
                        </button>
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                openDeleteModal(meta);
                            }}
                            className="btn btn-xs btn-error"
                            disabled={!checkPermission(['ADMIN', 'DELETE_META'])}
                        >
                            Excluir
                        </button>
                    </div>
                </div>
            );
        }
    }), [expandedRowId, handleRowClick, getMetaStatus, handleEditMeta, openDeleteModal, checkPermission, calculateProgress]);

    return (
        <div className="p-1 sm:p-2 md:p-4 w-full max-w-full overflow-x-hidden">
            {/* Period Filter Buttons */}
            <div className="flex flex-wrap gap-1 sm:gap-2 justify-center mb-2 sm:mb-3">
                <button
                    className={`btn btn-xs ${periodFilter === 'current' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setPeriodFilter('current')}
                >
                    Período Atual
                </button>
                <button
                    className={`btn btn-xs ${periodFilter === 'lastMonth' ? 'btn-secondary' : 'btn-outline'}`}
                    onClick={() => setPeriodFilter('lastMonth')}
                >
                    Mês Passado
                </button>
                <button
                    className={`btn btn-xs ${periodFilter === 'currentYear' ? 'btn-accent' : 'btn-outline'}`}
                    onClick={() => setPeriodFilter('currentYear')}
                >
                    Ano Atual
                </button>
            </div>
            
            {/* Summary Cards */}
            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1 sm:gap-2 mb-2 sm:mb-4 auto-rows-fr">
                <div className="card bg-base-200 shadow-sm min-h-0">
                    <div className="card-body p-2 sm:p-3">
                        <div className="flex items-center gap-2">
                            <FaChartLine className="text-primary" />
                            <h3 className="card-title text-xs sm:text-sm">
                                <span className="hidden sm:inline">Total de </span>Metas
                            </h3>
                        </div>
                        <p className={`${getResponsiveTextClass(formatCurrency(grandTotal.meta))} font-bold text-primary break-words leading-tight`}>
                            {formatCurrency(grandTotal.meta)}
                        </p>
                    </div>
                </div>
                <div className="card bg-base-200 shadow-sm min-h-0">
                    <div className="card-body p-2 sm:p-3">
                        <div className="flex items-center gap-2">
                            <FaChartLine className="text-success" />
                            <h3 className="card-title text-xs sm:text-sm">
                                <span className="hidden sm:inline">Total </span>Realizado
                            </h3>
                        </div>
                        <p className={`${getResponsiveTextClass(formatCurrency(grandTotal.realizado))} font-bold text-success break-words leading-tight`}>
                            {formatCurrency(grandTotal.realizado)}
                        </p>
                    </div>
                </div>
                <div className="card bg-base-200 shadow-sm min-h-0">
                    <div className="card-body p-2 sm:p-3">
                        <div className="flex items-center gap-2">
                            <FaChartLine className="text-info" />
                            <h3 className="card-title text-xs sm:text-sm">
                                <span className="hidden sm:inline">Progresso </span>Geral
                            </h3>
                        </div>
                        <div className="flex items-center gap-2">
                            <progress
                                className="progress progress-info w-full"
                                value={grandTotal.progressPercentage}
                                max="100"
                            ></progress>
                            <span className="text-sm font-bold">{grandTotal.progressPercentage.toFixed(1)}%</span>
                        </div>
                    </div>
                </div>
                <div className="card bg-base-200 shadow-sm min-h-0">
                    <div className="card-body p-2 sm:p-3">
                        <div className="flex items-center gap-2">
                            <FaCheck className="text-success" />
                            <h3 className="card-title text-xs sm:text-sm">
                                <span className="hidden sm:inline">Metas </span>Atingidas
                            </h3>
                        </div>
                        <p className={`${getResponsiveTextClass(grandTotal.achievements.completa + grandTotal.achievements.desafio + grandTotal.achievements.super)} font-bold text-success break-words leading-tight`}>
                            {grandTotal.achievements.completa + grandTotal.achievements.desafio + grandTotal.achievements.super}
                        </p>
                    </div>
                </div>
                <div className="card bg-base-200 shadow-sm min-h-0">
                    <div className="card-body p-2 sm:p-3">
                        <div className="flex items-center gap-2">
                            <FaTrophy className="text-secondary" />
                            <h3 className="card-title text-xs sm:text-sm">Super Metas</h3>
                        </div>
                        <p className={`${getResponsiveTextClass(grandTotal.achievements.super)} font-bold text-secondary break-words leading-tight`}>
                            {grandTotal.achievements.super}
                        </p>
                    </div>
                </div>
                <div className="card bg-base-200 shadow-sm min-h-0">
                    <div className="card-body p-2 sm:p-3">
                        <div className="flex items-center gap-2">
                            <FaFire className="text-warning" />
                            <h3 className="card-title text-xs sm:text-sm">Desafios</h3>
                        </div>
                        <p className={`${getResponsiveTextClass(grandTotal.achievements.desafio)} font-bold text-warning break-words leading-tight`}>
                            {grandTotal.achievements.desafio}
                        </p>
                    </div>
                </div>
            </div>

            {/* Export Buttons */}
            <div className="flex justify-end mb-2 sm:mb-4">
                <AdvancedExportButtons
                    data={filteredMetas}
                    fileName="metas"
                    title="Relatório de Metas"
                    type="metas"
                    disabled={isLoading || filteredMetas.length === 0 || !canExport}
                    filterParams={exportFilterParams}
                    initialServerSide={true}
                    showOptions={true}
                    lojas={lojas}
                    size="xs"
                />
            </div>

            {/* Enhanced Data Table */}
            <div className="flex justify-center">
                <div className="overflow-x-auto">
                    <EnhancedDataTable
                        data={filteredMetas}
                        columns={columns}
                        isLoading={isLoading}
                        title="Metas"
                        titleIcon={<FaChartLine size={24} />}
                        subtitle="Gerencie as metas da sua empresa"
                        emptyMessage="Nenhuma meta encontrada. Crie uma nova meta para começar."
                        onSearch={setSearchQuery}
                        showActiveFilter={true}
                        activeFilterValue={showActive}
                        onActiveFilterChange={setShowActive}
                        lojaFilterOptions={lojas}
                        lojaFilterValue={selectedLoja}
                        onLojaFilterChange={setSelectedLoja}
                        canCreate={checkPermission(['ADMIN', 'CREATE_META'])}
                        onCreateClick={handleNewMeta}
                        createButtonLabel="Nova Meta"
                    className="btn-xs"
                        expandableConfig={expandableConfig}
                        searchPlaceholder="Buscar metas..."
                        containerWidth="w-full"
                        createButtonPosition="top"
                        actions={{
                            canToggleActive: () => checkPermission(['ADMIN', 'UPDATE_STATUS']),
                            onToggleActive: handleActiveChange,
                            activeField: 'ativo',

                            canEdit: () => checkPermission(['ADMIN', 'EDIT_META']),
                            onEdit: handleEditMeta,
                            editLabel: 'Editar',

                            canDelete: () => checkPermission(['ADMIN', 'DELETE_META']),
                            onDelete: openDeleteModal,
                            deleteLabel: 'Excluir',

                            customActions: (meta) => (
                                checkPermission(['ADMIN']) && (
                                    <button
                                        className="btn btn-xs btn-error btn-soft"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleVerifyMeta(meta);
                                        }}
                                        disabled={isVerifying}
                                        title="Verificar valor realizado da meta"
                                    >
                                        <FaSearch size={10} />
                                        {isVerifying ? 'Verificando...' : 'Verificar'}
                                    </button>
                                )
                            )
                        }}
                    />

                    {/* Meta Modal */}
                    <MetaModal
                        isOpen={isModalOpen}
                        onClose={handleCloseModal}
                        metaId={selectedMetaId}
                        meta={selectedMeta}
                        onSave={handleSaveMeta}
                    />
                </div>
            </div>
        </div >
    );
}
