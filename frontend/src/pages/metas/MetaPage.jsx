import React, { useState, useCallback, useMemo } from 'react';
import { FaPlus, FaFilter, FaChevronDown, FaChevronRight, FaEdit, FaTrash, FaCalendarAlt, FaChartLine, FaTrophy, FaCheck } from 'react-icons/fa';
import Loading from '../../components/Loading';
import MetaModal from '../../components/modal/MetaModal';
import { useMetas } from '../../hooks/useMetas';
import { useLojas } from '../../hooks/useLojas';
import { useCampanhas } from '../../hooks/useCampanhas';
import { usePermissions } from '../../hooks/usePermissions';
import { useDebounce } from '../../hooks/useDebounce';
import { toast } from 'react-toastify';
import { formatCurrency } from '../../utils/formattDateCurrency';
import AdvancedExportButtons from '../../components/export/AdvancedExportButtons';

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
    const { campanhas, isLoading: isLoadingCampanhas } = useCampanhas();

    // Use the usePermissions hook which handles both admin status and specific capabilities
    const { checkPermission } = usePermissions();

    // Local state for modals
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedMetaId, setSelectedMetaId] = useState(null);

    // State for expandable rows
    const [expandedGroups, setExpandedGroups] = useState({});
    const [expandAll, setExpandAll] = useState(false);
    const [showFilters, setShowFilters] = useState(false);

    // Debounced search
    const debouncedSearch = useDebounce((query) => {
        setSearchQuery(query);
    }, 300);

    // Optimized handleActiveChange with permission check
    const handleActiveChange = useCallback(async (id, ativo) => {
        if (!checkPermission(['ADMIN', 'UPDATE_STATUS'])) {
            toast.warning('Você não tem permissão para alterar o status');
            return;
        }

        try {
            await updateMetaStatus({ id, ativo: !ativo });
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

    const openDeleteModal = useCallback((id, nome) => {
        if (!checkPermission(['ADMIN', 'DELETE_META'])) {
            toast.warning('Você não tem permissão para excluir metas');
            return;
        }

        // Show toast with confirmation buttons instead of opening modal
        toast.warn(
            ({ closeToast }) => (
                <ToastWithConfirmation
                    closeToast={closeToast}
                    onConfirm={() => handleDeleteMetaConfirmed(id)}
                    metaName={nome}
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

    // Row double-click handler with permission check
    const handleRowDoubleClick = useCallback((meta) => {
        // Allow viewing details for all users
        setSelectedMetaId(meta.id);
        setIsModalOpen(true);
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
    const handleEditMeta = useCallback((id) => {
        if (!checkPermission(['ADMIN', 'EDIT_META'])) {
            toast.warning('Você não tem permissão para editar metas');
            return;
        }

        setSelectedMetaId(id);
        setIsModalOpen(true);
    }, [checkPermission]);

    const handleCloseModal = useCallback(() => {
        setIsModalOpen(false);
        setSelectedMetaId(null);
    }, []);

    const handleSaveMeta = useCallback(() => {
        refetchMetas();
        setIsModalOpen(false);
    }, [refetchMetas]);

    const handleSearchChange = (e) => {
        debouncedSearch(e.target.value);
    };

    // Toggle expanded state for a group
    const toggleGroup = useCallback((lojaId) => {
        setExpandedGroups(prev => ({ ...prev, [lojaId]: !prev[lojaId] }));
    }, []);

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
        return Math.round((realizedValue / targetValue) * 100);
    }, []);

    // Determine status based on progress and percentages
    const getMetaStatus = useCallback((meta) => {
        const progress = calculateProgress(meta);

        // Calculate the threshold values based on percentages
        const desafioThreshold = 100 + (meta.desafio_percentual || 30);
        const superMetaThreshold = 100 + (meta.super_meta_percentual || 50);

        if (progress >= superMetaThreshold) {
            return { status: 'super', label: 'Super Meta', color: 'text-accent' };
        } else if (progress >= desafioThreshold) {
            return { status: 'desafio', label: 'Desafio', color: 'text-secondary' };
        } else if (progress >= 100) {
            return { status: 'completa', label: 'Completa', color: 'text-success' };
        } else {
            return { status: 'pendente', label: 'Pendente', color: 'text-primary' };
        }
    }, [calculateProgress]);

    // Group metas by loja
    const groupedMetas = useMemo(() => {
        if (!filteredMetas || filteredMetas.length === 0) return {};

        return filteredMetas.reduce((acc, meta) => {
            const lojaId = meta.lojaCampanha?.loja_id || 'unknown';
            const lojaNome = meta.lojaCampanha?.loja?.nome || 'Loja Desconhecida';

            if (!acc[lojaId]) {
                acc[lojaId] = {
                    id: lojaId,
                    nome: lojaNome,
                    metas: []
                };
            }

            acc[lojaId].metas.push(meta);
            return acc;
        }, {});
    }, [filteredMetas]);

    // Toggle expand all groups
    const toggleExpandAll = useCallback(() => {
        const newExpandAll = !expandAll;
        setExpandAll(newExpandAll);

        const newExpandedGroups = {};
        if (groupedMetas) {
            Object.keys(groupedMetas).forEach(lojaId => {
                newExpandedGroups[lojaId] = newExpandAll;
            });
        }

        setExpandedGroups(newExpandedGroups);
    }, [expandAll, groupedMetas]);

    // Calculate total value for each loja
    const groupTotals = useMemo(() => {
        if (!groupedMetas) return [];

        return Object.values(groupedMetas).map(group => {
            const total = group.metas.reduce((sum, meta) => {
                // Skip inactive metas
                if (!meta.ativo) return sum;

                // Handle both string and number values for valor
                let valorAsNumber = 0;
                if (typeof meta.valor === 'string') {
                    valorAsNumber = parseFloat(meta.valor.replace(/\./g, '').replace(',', '.')) || 0;
                } else {
                    valorAsNumber = meta.valor || 0;
                }

                return sum + valorAsNumber;
            }, 0);

            const totalRealizado = group.metas.reduce((sum, meta) => {
                // Skip inactive metas
                if (!meta.ativo) return sum;

                // Handle both string and number values for valor_realizado
                let valorRealizadoAsNumber = 0;
                if (typeof meta.valor_realizado === 'string') {
                    valorRealizadoAsNumber = parseFloat(meta.valor_realizado.replace(/\./g, '').replace(',', '.')) || 0;
                } else {
                    valorRealizadoAsNumber = meta.valor_realizado || 0;
                }

                return sum + valorRealizadoAsNumber;
            }, 0);

            // Count achievements
            const achievements = group.metas.reduce((counts, meta) => {
                if (!meta.ativo) return counts;

                const status = getMetaStatus(meta).status;
                if (status === 'super') counts.super++;
                else if (status === 'desafio') counts.desafio++;
                else if (status === 'completa') counts.completa++;

                return counts;
            }, { super: 0, desafio: 0, completa: 0 });

            return {
                ...group,
                total,
                totalRealizado,
                progressPercentage: total > 0 ? (totalRealizado / total) * 100 : 0,
                achievements
            };
        }).sort((a, b) => a.nome.localeCompare(b.nome));
    }, [groupedMetas, getMetaStatus]);

    // Determine if we're in a loading state
    const isLoading = isLoadingMetas || isLoadingLojas || isLoadingCampanhas;

    // Calculate grand total
    const grandTotal = useMemo(() => {
        return {
            meta: groupTotals.reduce((sum, group) => sum + group.total, 0),
            realizado: groupTotals.reduce((sum, group) => sum + group.totalRealizado, 0),
            achievements: {
                super: groupTotals.reduce((sum, group) => sum + group.achievements.super, 0),
                desafio: groupTotals.reduce((sum, group) => sum + group.achievements.desafio, 0),
                completa: groupTotals.reduce((sum, group) => sum + group.achievements.completa, 0)
            }
        };
    }, [groupTotals]);

    // Calculate overall progress percentage
    const overallProgress = useMemo(() => {
        if (grandTotal.meta === 0) return 0;
        return Math.min(100, Math.round((grandTotal.realizado / grandTotal.meta) * 100));
    }, [grandTotal]);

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

    return (
        <div className="p-2 md:p-4 max-w-screen-lg mx-auto">
            <h2 className="text-xl md:text-2xl font-bold my-3 text-center">Metas</h2>

            {/* Action Buttons */}
            <div className="w-full max-w-6xl mb-4">
                <div className="flex flex-wrap gap-2 justify-center">
                    <button
                        onClick={handleNewMeta}
                        className={`btn btn-sm ${checkPermission(['ADMIN', 'CREATE_META'])
                            ? 'btn-outline'
                            : 'btn-disabled'}`}
                        disabled={!checkPermission(['ADMIN', 'CREATE_META'])}
                    >
                        <FaPlus className="mr-1" /> Nova Meta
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
                        data={filteredMetas}
                        fileName="metas"
                        title="Relatório de Metas"
                        type="metas"
                        disabled={isLoading || filteredMetas.length === 0 || !canExport}
                        filterParams={exportFilterParams}
                        initialServerSide={true}
                        showOptions={true}
                        lojas={lojas}
                        campanhas={campanhas}
                        excludeFields={['id', 'created_at', 'updated_at']}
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
                                placeholder="Pesquisar por nome..."
                                className="input input-bordered input-sm min-w-[200px] w-auto"
                                value={searchQuery}
                                onChange={handleSearchChange}
                            />
                        </div>

                        {/* Loja Dropdown */}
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

                        {/* Status Checkbox */}
                        <div className="form-control">
                            <label className="label cursor-pointer gap-2 py-1">
                                <span className="label-text text-xs">Mostrar apenas ativas</span>
                                <input
                                    type="checkbox"
                                    className="checkbox checkbox-success checkbox-xs"
                                    checked={showActive}
                                    onChange={() => setShowActive(!showActive)}
                                />
                            </label>
                        </div>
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
                        <p className="text-xs">{filteredMetas.length} metas ativas</p>
                    </div>
                </div>

                <div className="card bg-base-200 shadow-sm">
                    <div className="card-body p-3">
                        <div className="flex items-center gap-2">
                            <FaCalendarAlt className="text-success" />
                            <h3 className="card-title text-sm">Realizado</h3>
                        </div>
                        <p className="text-2xl font-bold text-success">{formatCurrency(grandTotal.realizado)}</p>
                        <div className="w-full bg-gray-200 rounded-full h-2.5 mt-1">
                            <div
                                className="bg-success h-2.5 rounded-full"
                                style={{ width: `${overallProgress}%` }}
                            ></div>
                        </div>
                        <p className="text-xs mt-1">{overallProgress}% concluído</p>
                    </div>
                </div>

                <div className="card bg-base-200 shadow-sm">
                    <div className="card-body p-3">
                        <div className="flex items-center gap-2">
                            <FaChartLine className="text-info" />
                            <h3 className="card-title text-sm">Metas no Desafio</h3>
                        </div>
                        <p className="text-2xl font-bold text-info">{grandTotal.achievements.desafio}</p>
                    </div>
                </div>

                <div className="card bg-base-200 shadow-sm">
                    <div className="card-body p-3">
                        <div className="flex items-center gap-2">
                            <FaChartLine className="text-secondary" />
                            <h3 className="card-title text-sm">Super Metas</h3>
                        </div>
                        <p className="text-2xl font-bold text-secondary">{grandTotal.achievements.super}</p>
                    </div>
                </div>

                <div className="card bg-base-200 shadow-sm">
                    <div className="card-body p-3">
                        <div className="flex items-center gap-2">
                            <FaTrophy className="text-accent" />
                            <h3 className="card-title text-sm">Lojas com Metas</h3>
                        </div>
                        <p className="text-2xl font-bold text-accent">{groupTotals.length}</p>
                        <p className="text-xs">de {lojas.length} lojas</p>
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
                            <div key={group.id} className="card bg-base-100 shadow-sm">

                                {/* Group Header */}
                                <div
                                    className="p-3 flex items-center justify-between cursor-pointer hover:bg-base-300"
                                    onClick={() => toggleGroup(group.id)}
                                >
                                    <div className="flex items-center gap-2">
                                        {expandedGroups[group.id] ? <FaChevronDown /> : <FaChevronRight />}
                                        <h3 className="font-bold">{group.nome}</h3>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="hidden sm:flex items-center gap-2">
                                            <span className="text-sm">Meta:</span>
                                            <span className="font-bold">{formatCurrency(group.total)}</span>
                                        </div>
                                        <div className="hidden sm:flex items-center gap-2">
                                            <span className="text-sm">Realizado:</span>
                                            <span className="font-bold">{formatCurrency(group.totalRealizado)}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <div className="w-24 hidden sm:block">
                                                <progress
                                                    className="progress progress-success"
                                                    value={Math.min(100, group.progressPercentage)}
                                                    max="100"
                                                ></progress>
                                            </div>
                                            <span className="text-sm font-bold">{group.progressPercentage.toFixed(1)}%</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Mobile Summary - Only visible on small screens */}
                                <div className="p-3 pt-0 sm:hidden">
                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <span className="text-xs">Meta:</span>
                                            <span className="font-bold ml-1">{formatCurrency(group.total)}</span>
                                        </div>
                                        <div>
                                            <span className="text-xs">Realizado:</span>
                                            <span className="font-bold ml-1">{formatCurrency(group.totalRealizado)}</span>
                                        </div>
                                    </div>
                                    <div className="mt-1">
                                        <progress
                                            className="progress w-full progress-success"
                                            value={Math.min(100, group.progressPercentage)}
                                            max="100"
                                        ></progress>
                                    </div>
                                </div>

                                {/* Expanded Content */}
                                {expandedGroups[group.id] && (
                                    <div className="px-3 pb-3">
                                        <div className="overflow-x-auto ml-3">
                                            <table className="table table-xs w-full table-auto">
                                                <thead>
                                                    <tr>
                                                        <th className="w-auto min-w-[40px]">Nome</th>
                                                        <th className="text-right w-auto min-w-[40px]">Valor Meta</th>
                                                        <th className="text-right w-auto min-w-[40px]">Realizado</th>
                                                        <th className="text-center w-auto min-w-[40px]">Progresso</th>
                                                        <th className="text-center w-auto min-w-[40px]">Desafio</th>
                                                        <th className="text-center w-auto min-w-[40px]">Super Meta</th>
                                                        <th className="text-center w-auto min-w-[40px]">Período</th>
                                                        <th className="text-center w-auto min-w-[40px]">Ações</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {group.metas.map(meta => {
                                                        // Calculate percentage for this meta
                                                        let valorMeta = 0;
                                                        let valorRealizado = 0;

                                                        if (typeof meta.valor === 'number') {
                                                            valorMeta = meta.valor;
                                                        } else if (typeof meta.valor === 'string') {
                                                            valorMeta = parseFloat(meta.valor.replace(/\./g, '').replace(',', '.')) || 0;
                                                        }

                                                        if (typeof meta.valor_realizado === 'number') {
                                                            valorRealizado = meta.valor_realizado;
                                                        } else if (typeof meta.valor_realizado === 'string') {
                                                            valorRealizado = parseFloat(meta.valor_realizado.replace(/\./g, '').replace(',', '.')) || 0;
                                                        }

                                                        const percentage = valorMeta > 0 ? (valorRealizado / valorMeta) * 100 : 0;

                                                        // Calculate achievement level with corrected thresholds
                                                        const calculateAchievementLevel = (percentage) => {
                                                            if (!meta.desafio_percentual || !meta.super_meta_percentual) {
                                                                return { level: 'normal', label: 'Normal' };
                                                            }

                                                            const desafioThreshold = 100 + meta.desafio_percentual;
                                                            const superMetaThreshold = 100 + meta.super_meta_percentual;

                                                            if (percentage >= superMetaThreshold) {
                                                                return { level: 'super', label: 'Super Meta', color: 'text-purple-500' };
                                                            } else if (percentage >= desafioThreshold) {
                                                                return { level: 'desafio', label: 'Desafio', color: 'text-blue-500' };
                                                            } else {
                                                                return { level: 'normal', label: 'Normal', color: 'text-gray-500' };
                                                            }
                                                        };

                                                        const achievementStatus = calculateAchievementLevel(percentage);

                                                        return (
                                                            <tr
                                                                key={meta.id}
                                                                className="hover:bg-base-300 cursor-pointer"
                                                                onClick={() => handleRowDoubleClick(meta)}
                                                            >
                                                                <td className="w-auto min-w-[50px]">{meta.nome}</td>
                                                                <td className="text-right w-auto min-w-[50px]">
                                                                    {typeof meta.valor === 'number'
                                                                        ? `R$ ${formatCurrency(meta.valor)}`
                                                                        : `R$ ${meta.valor || '0,00'}`}
                                                                </td>
                                                                <td className="text-right w-auto min-w-[50px]">
                                                                    {typeof meta.valor_realizado === 'number'
                                                                        ? `R$ ${formatCurrency(meta.valor_realizado)}`
                                                                        : `R$ ${meta.valor_realizado || '0,00'}`}
                                                                </td>
                                                                <td className="text-center w-auto min-w-[50px]">
                                                                    <div className="flex items-center justify-center gap-1">
                                                                        <progress
                                                                            className={`progress ${achievementStatus.level === 'super'
                                                                                ? 'progress-secondary'
                                                                                : achievementStatus.level === 'desafio'
                                                                                    ? 'progress-info'
                                                                                    : 'progress-success'
                                                                                } w-18`}
                                                                            value={Math.min(100, percentage)}
                                                                            max="100"
                                                                        ></progress>
                                                                        <span className="text-xs">{percentage.toFixed(1)}%</span>
                                                                        <span className={`text-xs ml-1 ${achievementStatus.color} font-bold`}>
                                                                            {achievementStatus.label}
                                                                        </span>
                                                                    </div>
                                                                </td>
                                                                <td className="text-center w-auto min-w-[50px]">
                                                                    <div className="flex flex-col items-center text-xs">
                                                                        <span className="font-semibold">{meta.desafio_percentual || 30}%</span>
                                                                    </div>
                                                                </td>
                                                                <td className="text-center w-auto min-w-[50px]">
                                                                    <div className="flex flex-col items-center text-xs">
                                                                        <span className="font-semibold">{meta.super_meta_percentual || 50}%</span>
                                                                    </div>
                                                                </td>
                                                                <td className="text-center w-auto min-w-[50px]">
                                                                    <div className="flex flex-col items-center text-xs">
                                                                        <span>
                                                                            <FaCalendarAlt className="inline mr-1" />
                                                                            {new Date(meta.data_inicial).toLocaleDateString('pt-BR')}
                                                                        </span>
                                                                        <span>até {new Date(meta.data_final).toLocaleDateString('pt-BR')}</span>
                                                                    </div>
                                                                </td>
                                                                <td className="text-center w-auto min-w-[50px]" onClick={(e) => e.stopPropagation()}>
                                                                    <div className="flex justify-center items-center gap-1">
                                                                        <input
                                                                            type="checkbox"
                                                                            className={`toggle toggle-sm ${meta.ativo ? 'toggle-success' : 'toggle-error'}`}
                                                                            checked={meta.ativo}
                                                                            onChange={() => handleActiveChange(meta.id, meta.ativo)}
                                                                            disabled={!checkPermission(['ADMIN', 'UPDATE_STATUS'])}
                                                                            title={meta.ativo ? "Ativo" : "Inativo"}
                                                                        />
                                                                        <button
                                                                            className="btn btn-sm btn-ghost text-info"
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                handleEditMeta(meta.id);
                                                                            }}
                                                                            disabled={!checkPermission(['ADMIN', 'EDIT_META'])}
                                                                        >
                                                                            <FaEdit className="text-lg" />
                                                                        </button>
                                                                        <button
                                                                            className="btn btn-sm btn-ghost text-error"
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                openDeleteModal(meta.id, meta.nome);
                                                                            }}
                                                                            disabled={!checkPermission(['ADMIN', 'DELETE_META'])}
                                                                        >
                                                                            <FaTrash className="text-lg" />
                                                                        </button>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-6">
                            <p className="text-gray-500">Nenhuma meta encontrada</p>
                        </div>
                    )}
                </div>
            )}



            {/* Meta Modal */}
            <MetaModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                metaId={selectedMetaId}
                onSave={handleSaveMeta}
            />
        </div>
    );
}








