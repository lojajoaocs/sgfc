import React, { useState, useCallback, useMemo } from 'react';
import { FaPlus, FaFilter, FaChevronDown, FaChevronRight, FaEdit, FaTrash, FaCalendarAlt, FaChartLine, FaTrophy, FaUserAlt } from 'react-icons/fa';
import Loading from '../../components/Loading';
import MetaIndividualModal from '../../components/modal/MetaIndividualModal';
import { useMetasIndividuais } from '../../hooks/useMetasIndividuais';
import { useMetas } from '../../hooks/useMetas';
import useUsuarios from '../../hooks/useUsuarios';
import { usePermissions } from '../../hooks/usePermissions';
import { useDebounce } from '../../hooks/useDebounce';
import { formatCurrency } from '../../utils/formattDateCurrency';
import { toast } from 'react-toastify';
import AdvancedExportButtons from '../../components/export/AdvancedExportButtons';
import { useLojas } from '../../hooks/useLojas';
import EnhancedDataTable from '../../components/common/EnhancedDataTable';

export default function MetaIndividualPage() {
    // Custom hooks for data and state management
    const {
        filteredMetasIndividuais,
        isLoading,
        searchField,
        searchQuery,
        selectedMeta,
        selectedColaborador,
        refetchMetasIndividuais,
        setSearchField,
        setSearchQuery,
        setSelectedMeta,
        setSelectedColaborador,
        updateMetaIndividual,
        deleteMetaIndividual
    } = useMetasIndividuais();

    const { metas } = useMetas();
    const { lojas } = useLojas();

    const { colaboradores, useCurrentUser } = useUsuarios({
        initialFetch: true,
        useCache: true
    });

    const { checkPermission } = usePermissions();
    const { data: currentUser } = useCurrentUser();

    // State for store filter
    const [selectedLoja, setSelectedLoja] = useState('');

    // Local state for modals
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedMetaIndividualId, setSelectedMetaIndividualId] = useState(null);

    // State for expandable rows
    //const [expandedGroups, setExpandedGroups] = useState({});
    const [expandAll, setExpandAll] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const [expandedRowId, setExpandedRowId] = useState(null);

    // Debounced search
    const debouncedSearch = useDebounce((query) => {
        setSearchQuery(query);
    }, 300);

    // Permission checks
    const hasFullAccess = useMemo(() =>
        checkPermission(['ADMIN', 'ALL-META-INDIVIDUAL']),
        [checkPermission]
    );

    const canCreateMeta = useMemo(() =>
        checkPermission(['ADMIN', 'CREATE_META_INDIVIDUAL']),
        [checkPermission]
    );

    const canEditSelf = useMemo(() =>
        checkPermission(['ADMIN', 'EDIT_META_INDIVIDUAL']),
        [checkPermission]
    );

    const canEditOthers = useMemo(() =>
        checkPermission(['ADMIN', 'ALL-META-INDIVIDUAL-EDIT']),
        [checkPermission]
    );

    const canDeleteSelf = useMemo(() =>
        checkPermission(['ADMIN', 'DELETE_META_INDIVIDUAL']),
        [checkPermission]
    );

    const canDeleteOthers = useMemo(() =>
        checkPermission(['ADMIN', 'ALL-META-INDIVIDUAL-DELETE']),
        [checkPermission]
    );

    const canToggleStatus = useMemo(() =>
        checkPermission(['ADMIN', 'UPDATE_META_INDIVIDUAL_STATUS']),
        [checkPermission]
    );

    const canExport = useMemo(() =>
        checkPermission(['EXPORT_META_INDIVIDUAL', 'ADMIN', 'ALL-META-INDIVIDUAL']),
        [checkPermission]
    );

    const canViewAllStores = useMemo(() =>
        checkPermission(['ADMIN', 'ALL_LOJAS_METAS_INDIVIDUAIS']),
        [checkPermission]
    );

    // Get visible metas based on permissions and filters
    const visibleMetas = useMemo(() => {
        let metas = filteredMetasIndividuais;

        // Filter by permissions
        if (!hasFullAccess) {
            metas = metas.filter(meta => meta.colaborador_id === currentUser?.id);
        }

        // Filter by store if selected and user has permission
        if (selectedLoja && canViewAllStores) {
            metas = metas.filter(meta =>
                meta.colaborador?.colaboradores?.[0]?.loja_id === selectedLoja ||
                meta.colaborador?.loja_id === selectedLoja
            );
        } else if (selectedLoja && !canViewAllStores) {
            // If user doesn't have permission but tries to filter, show only their store
            metas = metas.filter(meta => {
                const userLojaId = currentUser?.colaboradores?.[0]?.loja_id;
                return meta.colaborador?.colaboradores?.[0]?.loja_id === userLojaId ||
                    meta.colaborador?.loja_id === userLojaId;
            });
        }

        return metas;
    }, [filteredMetasIndividuais, hasFullAccess, currentUser, selectedLoja, canViewAllStores]);

    // Optimized handleActiveChange with permission check
    const handleActiveChange = useCallback(async (metaIndividual) => {
        // Check if this is the user's own meta or if they have permission to toggle status
        const isOwnMeta = metaIndividual.colaborador_id === currentUser?.id;

        if (isOwnMeta && !canToggleStatus) {
            toast.warning('Você não tem permissão para alterar o status da sua meta');
            return;
        }

        if (!isOwnMeta && !canToggleStatus) {
            toast.warning('Você não tem permissão para alterar o status de metas de outros usuários');
            return;
        }

        try {
            await updateMetaIndividual({
                id: metaIndividual.id,
                ativo: !metaIndividual.ativo
            });
            toast.success('Status atualizado com sucesso');
            // Refresh the data to update totals
            refetchMetasIndividuais();
        } catch (error) {
            console.error('Failed to update status:', error);
            toast.error('Falha ao atualizar status');
        }
    }, [canToggleStatus, updateMetaIndividual, refetchMetasIndividuais, currentUser]);

    // Define the delete function
    const handleDeleteMetaIndividual = useCallback((metaIndividual) => {
        // Check if this is the user's own meta or if they have permission to delete others
        const isOwnMeta = metaIndividual.colaborador_id === currentUser?.id;

        if (isOwnMeta && !canDeleteSelf) {
            toast.warning('Você não tem permissão para excluir suas metas individuais');
            return;
        }

        if (!isOwnMeta && !canDeleteOthers) {
            toast.warning('Você não tem permissão para excluir metas individuais de outros usuários');
            return;
        }

        // Use toast with confirmation buttons instead of a modal
        toast.info(
            <div>
                <p>Tem certeza que deseja excluir a meta individual "{metaIndividual.meta?.nome || 'Meta'}"?</p>
                <p className="text-sm text-error mt-1">Esta ação não pode ser desfeita.</p>
                <div className="flex justify-end gap-2 mt-2">
                    <button
                        className="btn btn-xs btn-outline"
                        onClick={() => toast.dismiss()}
                    >
                        Cancelar
                    </button>
                    <button
                        className="btn btn-xs btn-error"
                        onClick={async () => {
                            try {
                                await deleteMetaIndividual(metaIndividual.id);
                                toast.success('Meta individual excluída com sucesso');
                                toast.dismiss();
                                refetchMetasIndividuais();
                            } catch (error) {
                                console.error('Failed to delete meta individual:', error);
                                toast.error('Falha ao excluir meta individual');
                            }
                        }}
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
    }, [canDeleteSelf, canDeleteOthers, deleteMetaIndividual, currentUser, refetchMetasIndividuais]);

    // Row click handler with permission check
    const handleRowClick = useCallback((metaIndividual) => {
        // Check if this is the user's own meta or if they have permission to view others
        const isOwnMeta = metaIndividual.colaborador_id === currentUser?.id;

        if (!isOwnMeta && !hasFullAccess) {
            toast.warning('Você não tem permissão para visualizar metas individuais de outros usuários');
            return;
        }

        setExpandedRowId(expandedRowId === metaIndividual.id ? null : metaIndividual.id);
    }, [hasFullAccess, currentUser, expandedRowId]);

    // New meta handler with permission check
    const handleNewMetaIndividual = useCallback(() => {
        if (!canCreateMeta) {
            toast.warning('Você não tem permissão para criar metas individuais');
            return;
        }

        setSelectedMetaIndividualId(null);
        setIsModalOpen(true);
    }, [canCreateMeta]);

    // Edit meta handler with permission check
    const handleEditMetaIndividual = useCallback((metaIndividual) => {
        // Check if this is the user's own meta or if they have permission to edit others
        const isOwnMeta = metaIndividual.colaborador_id === currentUser?.id;

        if (isOwnMeta && !canEditSelf) {
            toast.warning('Você não tem permissão para editar suas metas individuais');
            return;
        }

        if (!isOwnMeta && !canEditOthers) {
            toast.warning('Você não tem permissão para editar metas individuais de outros usuários');
            return;
        }

        setSelectedMetaIndividualId(metaIndividual.id);
        setIsModalOpen(true);
    }, [canEditSelf, canEditOthers, currentUser]);

    const handleCloseModal = useCallback(() => {
        setIsModalOpen(false);
        setSelectedMetaIndividualId(null);
    }, []);

    const handleSaveMetaIndividual = useCallback(() => {
        refetchMetasIndividuais();
        setIsModalOpen(false);
    }, [refetchMetasIndividuais]);

    const handleSearchChange = (e) => {
        debouncedSearch(e.target.value);
    };

    /*  // Toggle expanded state for a group
     const toggleGroup = useCallback((colaboradorId) => {
         setExpandedGroups(prev => ({ ...prev, [colaboradorId]: !prev[colaboradorId] }));
     }, []); */

    // Group metas by colaborador
    const groupedMetasIndividuais = useMemo(() => {
        if (!filteredMetasIndividuais || filteredMetasIndividuais.length === 0) return {};

        // If user doesn't have full access, only show their own metas
        const visibleMetas = hasFullAccess
            ? filteredMetasIndividuais
            : filteredMetasIndividuais.filter(meta => meta.colaborador_id === currentUser?.id);

        return visibleMetas.reduce((acc, metaIndividual) => {
            // Include all metas, both active and inactive
            const colaboradorId = metaIndividual.colaborador_id || 'unknown';
            const colaboradorName = metaIndividual.colaborador?.username || metaIndividual.colaborador?.email || 'Colaborador Desconhecido';

            if (!acc[colaboradorId]) {
                acc[colaboradorId] = {
                    id: colaboradorId,
                    nome: colaboradorName,
                    metasIndividuais: []
                };
            }

            acc[colaboradorId].metasIndividuais.push(metaIndividual);
            return acc;
        }, {});
    }, [filteredMetasIndividuais, hasFullAccess, currentUser]);

    // Toggle expand all groups
    const toggleExpandAll = useCallback(() => {
        const newExpandAll = !expandAll;
        setExpandAll(newExpandAll);

        // If we're expanding all, set expandedRowId to the first item's ID
        // If we're collapsing all, set expandedRowId to null
        if (newExpandAll && visibleMetas.length > 0) {
            setExpandedRowId(visibleMetas[0].id);
        } else {
            setExpandedRowId(null);
        }
    }, [expandAll, visibleMetas]);

    // Calculate total value for each colaborador
    const groupTotals = useMemo(() => {
        if (!groupedMetasIndividuais) return [];

        return Object.values(groupedMetasIndividuais).map(group => {
            // Calculate totals only from active metas
            const totalMeta = group.metasIndividuais.reduce((sum, metaIndividual) => {
                // Skip inactive metas in calculations
                if (!metaIndividual.ativo) return sum;

                // Handle both string and number values for valor_meta
                let valorAsNumber = 0;
                if (typeof metaIndividual.valor_meta === 'string') {
                    valorAsNumber = parseFloat(metaIndividual.valor_meta.replace(/\./g, '').replace(',', '.')) || 0;
                } else {
                    valorAsNumber = metaIndividual.valor_meta || 0;
                }

                return sum + valorAsNumber;
            }, 0);

            const totalRealizado = group.metasIndividuais.reduce((sum, metaIndividual) => {
                // Skip inactive metas in calculations
                if (!metaIndividual.ativo) return sum;

                // Handle both string and number values for valor_realizado
                let valorAsNumber = 0;
                if (typeof metaIndividual.valor_realizado === 'string') {
                    valorAsNumber = parseFloat(metaIndividual.valor_realizado.replace(/\./g, '').replace(',', '.')) || 0;
                } else {
                    valorAsNumber = metaIndividual.valor_realizado || 0;
                }

                return sum + valorAsNumber;
            }, 0);

            return {
                ...group,
                totalMeta,
                totalRealizado,
                progressPercentage: totalMeta > 0 ? (totalRealizado / totalMeta) * 100 : 0
            };
        }).sort((a, b) => a.nome.localeCompare(b.nome));
    }, [groupedMetasIndividuais]);

    // Calculate grand total
    const grandTotal = useMemo(() => {
        return {
            meta: groupTotals.reduce((sum, group) => sum + group.totalMeta, 0),
            realizado: groupTotals.reduce((sum, group) => sum + group.totalRealizado, 0),
            progressPercentage: 0
        };
    }, [groupTotals]);

    // Calculate progress percentage for grand total
    if (grandTotal.meta > 0) {
        grandTotal.progressPercentage = (grandTotal.realizado / grandTotal.meta) * 100;
    }

    // Export filter parameters
    const exportFilterParams = useMemo(() => {
        return {
            metaId: selectedMeta || undefined,
            userId: selectedColaborador || undefined,
            searchQuery: searchQuery || undefined,
            searchField: searchField || undefined
        };
    }, [selectedMeta, selectedColaborador, searchQuery, searchField]);

    // Calculate achievement counts
    const achievementCounts = useMemo(() => {
        if (!filteredMetasIndividuais) return { desafio: 0, super: 0 };

        // If user doesn't have full access, only count their own metas
        const visibleMetas = hasFullAccess
            ? filteredMetasIndividuais
            : filteredMetasIndividuais.filter(meta => meta.colaborador_id === currentUser?.id);

        return visibleMetas.reduce((counts, meta) => {
            // Skip inactive metas
            if (!meta.ativo) return counts;

            const valorMeta = typeof meta.valor_meta === 'number'
                ? meta.valor_meta
                : parseFloat(meta.valor_meta.replace(/\./g, '').replace(',', '.')) || 0;

            const valorRealizado = typeof meta.valor_realizado === 'number'
                ? meta.valor_realizado
                : parseFloat(meta.valor_realizado.replace(/\./g, '').replace(',', '.')) || 0;

            const percentage = valorMeta > 0 ? (valorRealizado / valorMeta) * 100 : 0;
            const desafioThreshold = 100 + (meta.desafio_percentual || 30);
            const superMetaThreshold = 100 + (meta.super_meta_percentual || 50);

            if (percentage >= superMetaThreshold) {
                counts.super++;
            } else if (percentage >= desafioThreshold) {
                counts.desafio++;
            }

            return counts;
        }, { desafio: 0, super: 0 });
    }, [filteredMetasIndividuais, hasFullAccess, currentUser]);

    // Define columns for the data table
    const columns = useMemo(() => [
        {
            header: 'Meta',
            accessor: 'meta.nome',
            className: 'min-w-[120px] max-w-[150px]',
            render: (meta) => (
                <div className="text-xs">
                    <div className="truncate">{meta.meta?.nome || '-'}</div>
                    {!meta.ativo && (
                        <span className="ml-1 badge badge-xs badge-ghost text-xs">Inativo</span>
                    )}
                </div>
            )
        },
        {
            header: 'Colaborador',
            accessor: 'colaborador.username',
            className: 'min-w-[100px] max-w-[120px]',
            render: (meta) => (
                <div className="text-xs truncate">
                    {meta.colaborador?.username || meta.colaborador?.email || 'N/A'}
                </div>
            )
        },
        {
            header: 'Meta Individual',
            accessor: 'valor_meta',
            className: 'text-right min-w-[100px] max-w-[120px]',
            render: (meta) => (
                <div className="text-xs">
                    {typeof meta.valor_meta === 'number'
                        ? `R$ ${formatCurrency(meta.valor_meta)}`
                        : `R$ ${meta.valor_meta || '0,00'}`}
                </div>
            )
        },
        {
            header: 'Realizado',
            accessor: 'valor_realizado',
            className: 'text-right min-w-[100px] max-w-[120px]',
            render: (meta) => (
                <div className="text-xs">
                    {typeof meta.valor_realizado === 'number'
                        ? `R$ ${formatCurrency(meta.valor_realizado)}`
                        : `R$ ${meta.valor_realizado || '0,00'}`}
                </div>
            )
        },
        {
            header: 'Progresso',
            accessor: 'progresso',
            className: 'text-center min-w-[80px] max-w-[100px]',
            render: (meta) => {
                // Calculate percentage for this meta
                let valorMeta = 0;
                let valorRealizado = 0;

                if (typeof meta.valor_meta === 'number') {
                    valorMeta = meta.valor_meta;
                } else if (typeof meta.valor_meta === 'string') {
                    valorMeta = parseFloat(meta.valor_meta.replace(/\./g, '').replace(',', '.')) || 0;
                }

                if (typeof meta.valor_realizado === 'number') {
                    valorRealizado = meta.valor_realizado;
                } else if (typeof meta.valor_realizado === 'string') {
                    valorRealizado = parseFloat(meta.valor_realizado.replace(/\./g, '').replace(',', '.')) || 0;
                }

                const percentage = valorMeta > 0 ? (valorRealizado / valorMeta) * 100 : 0;

                // Cálculo correto: Super = Meta + 30%, Desafio = Super + 30%
                const superThreshold = 130; // Meta + 30%
                const desafioThreshold = 169; // Super + 30% (130 * 1.3 = 169)

                let progressClass = 'progress-success';

                if (percentage >= desafioThreshold) {
                    progressClass = 'progress-secondary';
                } else if (percentage >= superThreshold) {
                    progressClass = 'progress-info';
                }

                return (
                    <div className="flex items-center justify-center gap-1">
                        <progress
                            className={`progress ${progressClass} w-12 h-2`}
                            value={Math.min(100, percentage)}
                            max="100"
                        ></progress>
                        <span className="text-xs text-gray-600">{percentage.toFixed(0)}%</span>
                    </div>
                );
            }
        },
        {
            header: 'Status',
            accessor: 'status',
            className: 'text-center min-w-[80px] max-w-[100px]',
            render: (meta) => {
                // Calculate percentage for this meta
                let valorMeta = 0;
                let valorRealizado = 0;

                if (typeof meta.valor_meta === 'number') {
                    valorMeta = meta.valor_meta;
                } else if (typeof meta.valor_meta === 'string') {
                    valorMeta = parseFloat(meta.valor_meta.replace(/\./g, '').replace(',', '.')) || 0;
                }

                if (typeof meta.valor_realizado === 'number') {
                    valorRealizado = meta.valor_realizado;
                } else if (typeof meta.valor_realizado === 'string') {
                    valorRealizado = parseFloat(meta.valor_realizado.replace(/\./g, '').replace(',', '.')) || 0;
                }

                const percentage = valorMeta > 0 ? (valorRealizado / valorMeta) * 100 : 0;
                
                // Cálculo correto: Super = Meta + 30%, Desafio = Super + 30% 
                const superThreshold = 130; // Meta + 30%
                const desafioThreshold = 169; // Super + 30% (130 * 1.3 = 169)

                if (percentage >= desafioThreshold) {
                    return <span className="badge badge-xs badge-secondary text-xs">Desafio</span>;
                } else if (percentage >= superThreshold) {
                    return <span className="badge badge-xs badge-info text-xs">Super</span>;
                } else if (percentage >= 100) {
                    return <span className="badge badge-xs badge-success text-xs">Meta</span>;
                } else {
                    return <span className="badge badge-xs badge-primary text-xs">Pendente</span>;
                }
            }
        },
        {
            header: 'Período',
            accessor: 'periodo',
            className: 'text-center min-w-[90px] max-w-[110px]',
            render: (meta) => (
                <div className="text-xs">
                    <div>{new Date(meta.data_inicial).toLocaleDateString('pt-BR')}</div>
                    <div>até {new Date(meta.data_final).toLocaleDateString('pt-BR')}</div>
                </div>
            )
        }
    ], []);

    // Define expandable row configuration
    const expandableConfig = useMemo(() => ({
        isRowExpanded: (meta) => meta.id === expandedRowId,
        onRowClick: handleRowClick,
        renderExpandedContent: (meta) => {
            // Calculate percentage for this meta
            let valorMeta = 0;
            let valorRealizado = 0;

            if (typeof meta.valor_meta === 'number') {
                valorMeta = meta.valor_meta;
            } else if (typeof meta.valor_meta === 'string') {
                valorMeta = parseFloat(meta.valor_meta.replace(/\./g, '').replace(',', '.')) || 0;
            }

            if (typeof meta.valor_realizado === 'number') {
                valorRealizado = meta.valor_realizado;
            } else if (typeof meta.valor_realizado === 'string') {
                valorRealizado = parseFloat(meta.valor_realizado.replace(/\./g, '').replace(',', '.')) || 0;
            }

            const percentage = valorMeta > 0 ? (valorRealizado / valorMeta) * 100 : 0;
            const desafioThreshold = 100 + (meta.desafio_percentual || 30);
            const superMetaThreshold = 100 + (meta.super_meta_percentual || 50);

            // Determine achievement status
            let achievementStatus = { level: 'normal', label: 'Normal', color: 'text-gray-500' };

            if (percentage >= superMetaThreshold) {
                achievementStatus = { level: 'super', label: 'Super Meta', color: 'text-purple-500' };
            } else if (percentage >= desafioThreshold) {
                achievementStatus = { level: 'desafio', label: 'Desafio', color: 'text-blue-500' };
            } else if (percentage >= 100) {
                achievementStatus = { level: 'completa', label: 'Completa', color: 'text-green-500' };
            }

            // Check if this is the user's own meta
            const isOwnMeta = meta.colaborador_id === currentUser?.id;
            const canEditThisMeta = isOwnMeta ? canEditSelf : canEditOthers;
            const canDeleteThisMeta = isOwnMeta ? canDeleteSelf : canDeleteOthers;

            return (
                <div className="p-2 space-y-3">
                    {/* Meta Details */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {/* Basic Information */}
                        <div className="card bg-base-100 shadow-sm">
                            <div className="card-body p-3">
                                <h3 className="text-xs font-bold flex items-center gap-1 mb-1">
                                    <FaUserAlt className="text-primary" size={10} />
                                    Informações Básicas
                                </h3>
                                <div className="divider my-0.5"></div>
                                <div className="space-y-1 text-xs">
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Colaborador:</span>
                                        <span className="font-medium">{meta.colaborador?.username || meta.colaborador?.email || 'N/A'}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Meta:</span>
                                        <span className="font-medium">{meta.meta?.nome || 'N/A'}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Status:</span>
                                        <span className="font-medium">{meta.ativo ? 'Ativo' : 'Inativo'}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Progress Information */}
                        <div className="card bg-base-100 shadow-sm">
                            <div className="card-body p-3">
                                <h3 className="text-xs font-bold flex items-center gap-1 mb-1">
                                    <FaChartLine className="text-success" size={10} />
                                    Progresso
                                </h3>
                                <div className="divider my-0.5"></div>
                                <div className="space-y-1 text-xs">
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Meta:</span>
                                        <span className="font-medium">
                                            {typeof meta.valor_meta === 'number'
                                                ? `R$ ${formatCurrency(meta.valor_meta)}`
                                                : `R$ ${meta.valor_meta || '0,00'}`}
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
                                        <span className={`font-medium ${achievementStatus.color}`}>{achievementStatus.label}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Achievement Thresholds */}
                        <div className="card bg-base-100 shadow-sm">
                            <div className="card-body p-3">
                                <h3 className="text-xs font-bold flex items-center gap-1 mb-1">
                                    <FaTrophy className="text-secondary" size={10} />
                                    Metas Adicionais
                                </h3>
                                <div className="divider my-0.5"></div>
                                <div className="space-y-1 text-xs">
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Desafio:</span>
                                        <span className="font-medium">
                                            {meta.desafio_percentual || 30}% ({(valorMeta * (1 + (meta.desafio_percentual || 30) / 100)).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })})
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Super Meta:</span>
                                        <span className="font-medium">
                                            {meta.super_meta_percentual || 50}% ({(valorMeta * (1 + (meta.super_meta_percentual || 50) / 100)).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })})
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

                    {/* Progress Bar */}
                    <div className="card bg-base-100 shadow-sm">
                        <div className="card-body p-3">
                            <div className="flex justify-between items-center mb-1">
                                <span className="text-xs font-medium">Progresso: {percentage.toFixed(1)}%</span>
                                <span className={`text-xs ${achievementStatus.color} font-bold`}>{achievementStatus.label}</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2.5">
                                <div
                                    className={`h-2.5 rounded-full ${achievementStatus.level === 'super'
                                        ? 'bg-purple-500'
                                        : achievementStatus.level === 'desafio'
                                            ? 'bg-blue-500'
                                            : 'bg-green-500'
                                        }`}
                                    style={{ width: `${Math.min(100, percentage)}%` }}
                                ></div>
                            </div>
                            <div className="flex justify-between text-xs mt-1">
                                <span>0%</span>
                                <span>Meta: 100%</span>
                                <span>Super: {superMetaThreshold}%</span>
                                <span>Desafio: {desafioThreshold}%</span>
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex justify-end gap-2 pt-1.5 border-t border-base-300">
                        {canToggleStatus && (
                            <div className="flex items-center gap-1">
                                <span className="text-xs">Status:</span>
                                <input
                                    type="checkbox"
                                    className={`toggle toggle-sm ${meta.ativo ? 'toggle-success' : 'toggle-error'}`}
                                    checked={meta.ativo}
                                    onChange={() => handleActiveChange(meta)}
                                    title={meta.ativo ? "Ativo" : "Inativo"}
                                />
                            </div>
                        )}
                        {canEditThisMeta && (
                            <button
                                onClick={() => handleEditMetaIndividual(meta)}
                                className="btn btn-xs btn-primary"
                            >
                                <FaEdit className="mr-1" /> Editar
                            </button>
                        )}
                        {canDeleteThisMeta && (
                            <button
                                onClick={() => handleDeleteMetaIndividual(meta)}
                                className="btn btn-xs btn-error"
                            >
                                <FaTrash className="mr-1" /> Excluir
                            </button>
                        )}
                    </div>
                </div>
            );
        }
    }), [expandedRowId, handleRowClick, currentUser, canEditSelf, canEditOthers, canDeleteSelf, canDeleteOthers, canToggleStatus, handleActiveChange, handleEditMetaIndividual, handleDeleteMetaIndividual]);

    return (
        <div className="p-2 md:p-4 max-w-screen-2lg mx-auto">
            <h2 className="text-xl md:text-2xl font-bold my-3 text-center">Metas Individuais</h2>

            {/* Action Buttons */}
            <div className="w-full max-w-6xl mb-4">
                <div className="flex flex-wrap gap-2 justify-center">
                    <button
                        onClick={handleNewMetaIndividual}
                        className={`btn btn-sm ${canCreateMeta
                            ? 'btn-outline'
                            : 'btn-disabled'}`}
                        disabled={!canCreateMeta}
                    >
                        <FaPlus className="mr-1" /> Nova Meta Individual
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

                    {/* Add the AdvancedExportButtons component with showOptions=true like in CampanhaPage */}
                    <AdvancedExportButtons
                        data={filteredMetasIndividuais}
                        fileName="metas_individuais"
                        title="Relatório de Metas Individuais"
                        type="metasIndividuais"
                        disabled={isLoading || filteredMetasIndividuais.length === 0 || !canExport}
                        filterParams={exportFilterParams}
                        initialServerSide={true}
                        showOptions={true}
                        lojas={lojas}
                    />
                </div>
            </div>

            {/* Filters Panel */}
            {showFilters && (
                <div className="w-full max-w-6xl px-4 mb-4">
                    <div className="flex flex-wrap gap-4 items-center justify-center bg-base-200 p-4 rounded-lg">
                        {/* Search by Name */}
                        <div className="form-control">
                            <input
                                type="text"
                                placeholder="Pesquisar..."
                                className="input input-bordered input-sm min-w-[200px] w-auto"
                                value={searchQuery}
                                onChange={handleSearchChange}
                            />
                        </div>

                        {/* Search Field Dropdown */}
                        <div className="form-control">
                            <select
                                className="select select-bordered select-sm min-w-[150px] w-auto"
                                value={searchField}
                                onChange={(e) => setSearchField(e.target.value)}
                            >
                                <option value="colaborador">Colaborador</option>
                                <option value="meta">Meta</option>
                                <option value="valor_meta">Meta Individual</option>
                                <option value="valor_realizado">Valor Realizado</option>
                            </select>
                        </div>

                        {/* Meta Dropdown */}
                        <div className="form-control">
                            <select
                                className="select select-bordered select-sm min-w-[150px] w-auto"
                                value={selectedMeta}
                                onChange={(e) => setSelectedMeta(e.target.value)}
                            >
                                <option value="">Todas as Metas</option>
                                {metas.map(meta => (
                                    <option key={meta.id} value={meta.id}>
                                        {meta.nome}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Store Dropdown - Only show if user has access to all stores */}
                        {canViewAllStores && (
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
                        )}

                        {/* Colaborador Dropdown - Only show if user has full access */}
                        {hasFullAccess && (
                            <div className="form-control">
                                <select
                                    className="select select-bordered select-sm min-w-[150px] w-auto"
                                    value={selectedColaborador}
                                    onChange={(e) => setSelectedColaborador(e.target.value)}
                                >
                                    <option value="">Todos os Colaboradores</option>
                                    {colaboradores.map(colaborador => (
                                        <option key={colaborador.id} value={colaborador.id}>
                                            {colaborador.username || colaborador.email}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2 mb-4">
                <div className="card bg-base-200 shadow-sm">
                    <div className="card-body p-3">
                        <div className="flex items-center gap-2">
                            <FaChartLine className="text-primary" />
                            <h3 className="card-title text-sm">Total de Metas</h3>
                        </div>
                        <p className="text-2xl font-bold text-primary">{formatCurrency(grandTotal.meta)}</p>
                    </div>
                </div>
                <div className="card bg-base-200 shadow-sm">
                    <div className="card-body p-3">
                        <div className="flex items-center gap-2">
                            <FaChartLine className="text-success" />
                            <h3 className="card-title text-sm">Total Realizado</h3>
                        </div>
                        <p className="text-2xl font-bold text-success">{formatCurrency(grandTotal.realizado)}</p>
                    </div>
                </div>
                <div className="card bg-base-200 shadow-sm">
                    <div className="card-body p-3">
                        <div className="flex items-center gap-2">
                            <FaChartLine className="text-info" />
                            <h3 className="card-title text-sm">Progresso Geral</h3>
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
                <div className="card bg-base-200 shadow-sm">
                    <div className="card-body p-3">
                        <div className="flex items-center gap-2">
                            <FaChartLine className="text-secondary" />
                            <h3 className="card-title text-sm">Super Metas</h3>
                        </div>
                        <p className="text-2xl font-bold text-secondary">{achievementCounts.super}</p>
                    </div>
                </div>
                 <div className="card bg-base-200 shadow-sm">
                    <div className="card-body p-3">
                        <div className="flex items-center gap-2">
                            <FaChartLine className="text-info" />
                            <h3 className="card-title text-sm">Metas no Desafio</h3>
                        </div>
                        <p className="text-2xl font-bold text-info">{achievementCounts.desafio}</p>
                    </div>
                </div>
            </div>

            {/* Choose between the original grouped view or the EnhancedDataTable based on a flag */}
            {isLoading ? (
                <Loading />
            ) : visibleMetas.length === 0 ? (
                <div className="text-center p-8 bg-base-200 rounded-lg">
                    <p className="text-lg">Nenhuma meta individual encontrada</p>
                </div>
            ) : (
                <div className="flex justify-center">
                    <div className="overflow-x-auto">
                        {/* EnhancedDataTable */}
                        <EnhancedDataTable
                            data={visibleMetas}
                            columns={columns}
                            isLoading={isLoading}
                            title="Metas Individuais"
                            titleIcon={<FaChartLine size={24} />}
                            subtitle="Gerencie as metas individuais dos colaboradores"
                            emptyMessage="Nenhuma meta individual encontrada. Crie uma nova meta individual para começar."
                            onSearch={setSearchQuery}
                            searchValue={searchQuery}
                            searchPlaceholder="Buscar metas individuais..."
                            canCreate={canCreateMeta}
                            onCreateClick={handleNewMetaIndividual}
                            createButtonLabel="Nova Meta Individual"
                            expandableConfig={expandableConfig}
                            containerWidth="w-full"
                            createButtonPosition="top"
                            actions={{
                                canToggleActive: (meta) => {
                                    const isOwnMeta = meta.colaborador_id === currentUser?.id;
                                    return isOwnMeta ? canToggleStatus : canToggleStatus;
                                },
                                onToggleActive: handleActiveChange,
                                activeField: 'ativo',

                                canEdit: (meta) => {
                                    const isOwnMeta = meta.colaborador_id === currentUser?.id;
                                    return isOwnMeta ? canEditSelf : canEditOthers;
                                },
                                onEdit: handleEditMetaIndividual,
                                editLabel: 'Editar',

                                canDelete: (meta) => {
                                    const isOwnMeta = meta.colaborador_id === currentUser?.id;
                                    return isOwnMeta ? canDeleteSelf : canDeleteOthers;
                                },
                                onDelete: handleDeleteMetaIndividual,
                                deleteLabel: 'Excluir'
                            }}
                        />
                    </div>
                </div>
            )}

            {/* Meta Individual Modal */}
            <MetaIndividualModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                metaIndividualId={selectedMetaIndividualId}
                onSave={handleSaveMetaIndividual}
                colaboradores={colaboradores}
                metas={metas}
                metasIndividuais={filteredMetasIndividuais}
                currentUser={currentUser}
                canEditSelf={canEditSelf}
                canEditOthers={canEditOthers}
            />
        </div>
    );
}





