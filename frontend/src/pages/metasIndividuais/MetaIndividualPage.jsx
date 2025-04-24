import React, { useState, useCallback, useMemo } from 'react';
import { FaPlus, FaFilter, FaChevronDown, FaChevronRight, FaEdit, FaTrash, FaCalendarAlt, FaChartLine } from 'react-icons/fa';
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

    const { colaboradores } = useUsuarios({
        initialFetch: true,
        useCache: true
    });

    const { checkPermission } = usePermissions();

    // Local state for modals
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedMetaIndividualId, setSelectedMetaIndividualId] = useState(null);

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
        if (!checkPermission(['ADMIN', 'UPDATE_META_INDIVIDUAL_STATUS'])) {
            toast.warning('Você não tem permissão para alterar o status');
            return;
        }

        try {
            await updateMetaIndividual({
                id,
                ativo: !ativo
            });
            toast.success('Status atualizado com sucesso');
            // Refresh the data to update totals
            refetchMetasIndividuais();
        } catch (error) {
            console.error('Failed to update status:', error);
            toast.error('Falha ao atualizar status');
        }
    }, [checkPermission, updateMetaIndividual, refetchMetasIndividuais]);

    // Define the delete function inside openDeleteModal
    const openDeleteModal = useCallback((id, nome) => {
        if (!checkPermission(['ADMIN', 'DELETE_META_INDIVIDUAL'])) {
            toast.warning('Você não tem permissão para excluir metas individuais');
            return;
        }

        // Use toast with confirmation buttons instead of a modal
        toast.info(
            <div>
                <p>Tem certeza que deseja excluir a meta individual "{nome}"?</p>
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
                                await deleteMetaIndividual(id);
                                toast.success('Meta individual excluída com sucesso');
                                toast.dismiss();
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
    }, [checkPermission, deleteMetaIndividual]);

    // Row click handler with permission check
    const handleRowClick = useCallback((metaIndividual) => {
        // Allow viewing details for all users
        setSelectedMetaIndividualId(metaIndividual.id);
        setIsModalOpen(true);
    }, []);

    // New meta handler with permission check
    const handleNewMetaIndividual = useCallback(() => {
        if (!checkPermission(['ADMIN', 'CREATE_META_INDIVIDUAL'])) {
            toast.warning('Você não tem permissão para criar metas individuais');
            return;
        }

        setSelectedMetaIndividualId(null);
        setIsModalOpen(true);
    }, [checkPermission]);

    // Edit meta handler with permission check
    const handleEditMetaIndividual = useCallback((id) => {
        if (!checkPermission(['ADMIN', 'EDIT_META_INDIVIDUAL'])) {
            toast.warning('Você não tem permissão para editar metas individuais');
            return;
        }

        setSelectedMetaIndividualId(id);
        setIsModalOpen(true);
    }, [checkPermission]);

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

    // Toggle expanded state for a group
    const toggleGroup = useCallback((colaboradorId) => {
        setExpandedGroups(prev => ({ ...prev, [colaboradorId]: !prev[colaboradorId] }));
    }, []);

    // Group metas by colaborador
    const groupedMetasIndividuais = useMemo(() => {
        if (!filteredMetasIndividuais || filteredMetasIndividuais.length === 0) return {};

        return filteredMetasIndividuais.reduce((acc, metaIndividual) => {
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
    }, [filteredMetasIndividuais]);

    // Toggle expand all groups
    const toggleExpandAll = useCallback(() => {
        const newExpandAll = !expandAll;
        setExpandAll(newExpandAll);

        const newExpandedGroups = {};
        if (groupedMetasIndividuais) {
            Object.keys(groupedMetasIndividuais).forEach(colaboradorId => {
                newExpandedGroups[colaboradorId] = newExpandAll;
            });
        }

        setExpandedGroups(newExpandedGroups);
    }, [expandAll, groupedMetasIndividuais]);

    // Calculate total value for each colaborador
    const groupTotals = useMemo(() => {
        // Existing code...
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

    // Check if user has export permission
    const canExport = useMemo(() => checkPermission(['EXPORT_META_INDIVIDUAL', 'ADMIN']), [checkPermission]);

    const achievementCounts = useMemo(() => {
        if (!filteredMetasIndividuais) return { desafio: 0, super: 0 };

        return filteredMetasIndividuais.reduce((counts, meta) => {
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
    }, [filteredMetasIndividuais]);

    return (
        <div className="p-2 md:p-4 max-w-screen-lg mx-auto">
            <h2 className="text-xl md:text-2xl font-bold my-3 text-center">Metas Individuais</h2>

            {/* Action Buttons */}
            <div className="w-full max-w-6xl mb-4">
                <div className="flex flex-wrap gap-2 justify-center">
                    <button
                        onClick={handleNewMetaIndividual}
                        className={`btn btn-sm ${checkPermission(['ADMIN', 'CREATE_META_INDIVIDUAL'])
                            ? 'btn-outline'
                            : 'btn-disabled'}`}
                        disabled={!checkPermission(['ADMIN', 'CREATE_META_INDIVIDUAL'])}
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
            {
                showFilters && (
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
                                    <option value="valor_meta">Valor Meta</option>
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

                            {/* Colaborador Dropdown */}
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
                        </div>
                    </div>
                )
            }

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
                            <FaChartLine className="text-info" />
                            <h3 className="card-title text-sm">Metas no Desafio</h3>
                        </div>
                        <p className="text-2xl font-bold text-info">{achievementCounts.desafio}</p>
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
            </div>

            {
                isLoading ? (
                    <Loading />
                ) : groupTotals.length === 0 ? (
                    <div className="text-center p-8 bg-base-200 rounded-lg">
                        <p className="text-lg">Nenhuma meta individual encontrada</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {/* Grouped Metas Individuais */}
                        {groupTotals.map(group => (
                            <div key={group.id} className="card bg-base-200 shadow-sm overflow-hidden">
                                {/* Group Header - Always visible */}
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
                                            <span className="font-bold">{formatCurrency(group.totalMeta)}</span>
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
                                            {/* Removed the badges for Desafio and Super Meta */}
                                        </div>
                                    </div>
                                </div>

                                {/* Mobile Summary - Only visible on small screens */}
                                <div className="p-3 pt-0 sm:hidden">
                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <span className="text-xs">Meta:</span>
                                            <span className="font-bold ml-1">{formatCurrency(group.totalMeta)}</span>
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
                                {/* Group Details - Expandable */}
                                {expandedGroups[group.id] && (
                                    <div className="p-3 pt-0 border-t border-base-300">
                                        <div className="overflow-x-auto ml-3">
                                            <table className="table table-xs w-full table-auto">
                                                <thead>
                                                    <tr>
                                                        <th className="w-auto min-w-[40px]">Meta</th>
                                                        <th className="text-right  w-auto  min-w-[40px]">Valor Meta</th>
                                                        <th className="text-right w-auto  min-w-[40px]">Realizado</th>
                                                        <th className="text-center w-auto  min-w-[40px]">Progresso</th>
                                                        <th className="text-center w-auto min-w-[40px]">Desafio</th>
                                                        <th className="text-center w-auto min-w-[40px]">Super Meta</th>
                                                        <th className="text-center w-auto  min-w-[40px]">Período</th>
                                                        <th className="text-center w-auto  min-w-[40px]">Ações</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {group.metasIndividuais.map(metaIndividual => {
                                                        // Calculate percentage for this meta
                                                        let valorMeta = 0;
                                                        let valorRealizado = 0;

                                                        if (typeof metaIndividual.valor_meta === 'number') {
                                                            valorMeta = metaIndividual.valor_meta;
                                                        } else if (typeof metaIndividual.valor_meta === 'string') {
                                                            valorMeta = parseFloat(metaIndividual.valor_meta.replace(/\./g, '').replace(',', '.')) || 0;
                                                        }

                                                        if (typeof metaIndividual.valor_realizado === 'number') {
                                                            valorRealizado = metaIndividual.valor_realizado;
                                                        } else if (typeof metaIndividual.valor_realizado === 'string') {
                                                            valorRealizado = parseFloat(metaIndividual.valor_realizado.replace(/\./g, '').replace(',', '.')) || 0;
                                                        }

                                                        const percentage = valorMeta > 0 ? (valorRealizado / valorMeta) * 100 : 0;

                                                        // Calculate achievement level with corrected thresholds
                                                        const calculateAchievementLevel = (percentage) => {
                                                            if (!metaIndividual.desafio_percentual || !metaIndividual.super_meta_percentual) {
                                                                return { level: 'normal', label: 'Normal' };
                                                            }

                                                            const desafioThreshold = 100 + metaIndividual.desafio_percentual;
                                                            const superMetaThreshold = 100 + metaIndividual.super_meta_percentual;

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
                                                                key={metaIndividual.id}
                                                                className="hover:bg-base-300 cursor-pointer"
                                                                onClick={() => handleRowClick(metaIndividual)}
                                                            >
                                                                <td className="w-auto min-w-[50px]">{metaIndividual.meta?.nome || '-'}</td>
                                                                <td className="text-right w-auto min-w-[50px]">
                                                                    {typeof metaIndividual.valor_meta === 'number'
                                                                        ? `R$ ${formatCurrency(metaIndividual.valor_meta)}`
                                                                        : `R$ ${metaIndividual.valor_meta || '0,00'}`}
                                                                </td>
                                                                <td className="text-right w-auto  min-w-[50px]">
                                                                    {typeof metaIndividual.valor_realizado === 'number'
                                                                        ? `R$ ${formatCurrency(metaIndividual.valor_realizado)}`
                                                                        : `R$ ${metaIndividual.valor_realizado || '0,00'}`}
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
                                                                        <span className="font-semibold">{metaIndividual.desafio_percentual || 30}%</span>
                                                                    </div>
                                                                </td>
                                                                <td className="text-center w-auto min-w-[50px]">
                                                                    <div className="flex flex-col items-center text-xs">
                                                                        <span className="font-semibold">{metaIndividual.super_meta_percentual || 50}%</span>
                                                                    </div>
                                                                </td>
                                                                <td className="text-center w-auto min-w-[50px]">
                                                                    <div className="flex flex-col items-center text-xs">
                                                                        <span>
                                                                            <FaCalendarAlt className="inline mr-1" />
                                                                            {new Date(metaIndividual.data_inicial).toLocaleDateString('pt-BR')}
                                                                        </span>
                                                                        <span>até {new Date(metaIndividual.data_final).toLocaleDateString('pt-BR')}</span>
                                                                    </div>
                                                                </td>
                                                                <td className="text-center w-auto min-w-[50px]" onClick={(e) => e.stopPropagation()}>
                                                                    <div className="flex justify-center items-center gap-1">
                                                                        <input
                                                                            type="checkbox"
                                                                            className={`toggle toggle-sm ${metaIndividual.ativo ? 'toggle-success' : 'toggle-error'}`}
                                                                            checked={metaIndividual.ativo}
                                                                            onChange={() => handleActiveChange(metaIndividual.id, metaIndividual.ativo)}
                                                                            disabled={!checkPermission(['ADMIN', 'UPDATE_META_INDIVIDUAL_STATUS'])}
                                                                            title={metaIndividual.ativo ? "Ativo" : "Inativo"}
                                                                        />
                                                                        <button
                                                                            className="btn btn-sm btn-ghost text-info"
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                handleEditMetaIndividual(metaIndividual.id);
                                                                            }}
                                                                            disabled={!checkPermission(['ADMIN', 'EDIT_META_INDIVIDUAL'])}
                                                                        >
                                                                            <FaEdit className="text-lg" />
                                                                        </button>
                                                                        <button
                                                                            className="btn btn-sm btn-ghost text-error"
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                openDeleteModal(metaIndividual.id, metaIndividual.meta?.nome || 'Meta');
                                                                            }}
                                                                            disabled={!checkPermission(['ADMIN', 'DELETE_META_INDIVIDUAL'])}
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
                        ))}
                    </div>
                )
            }

            {/* Meta Individual Modal */}
            <MetaIndividualModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                metaIndividualId={selectedMetaIndividualId}
                onSave={handleSaveMetaIndividual}
                colaboradores={colaboradores}
                metas={metas}
                metasIndividuais={filteredMetasIndividuais}
            />
        </div >
    );
}


