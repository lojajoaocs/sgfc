import React, { useState, useCallback, useMemo } from 'react';
import { FaPlus, FaFilter, FaEdit, FaTrash, FaCalendarAlt, FaMoneyBillWave, FaStore, FaUser, FaChartLine } from 'react-icons/fa';
import Loading from '../../components/Loading';
import HistoricoVendasIndividualModal from '../../components/modal/HistoricoVendasIndividualModal';
import HistoricoVendasMultiplaModal from '../../components/modal/HistoricoVendasMultiplaModal';
import { usePermissions } from '../../hooks/usePermissions';
import { useHistoricoVendasIndividuais } from '../../hooks/useMetaIndividualVendas';
import { useMetasIndividuais } from '../../hooks/useMetasIndividuais';
import useUsuarios from '../../hooks/useUsuarios';
import { useLojas } from '../../hooks/useLojas';
import { formatCurrency } from '../../utils/formattDateCurrency';
import { toast } from 'react-toastify';
import EnhancedDataTable from '../../components/common/EnhancedDataTable';
import { useDebounce } from '../../hooks/useDebounce';
import AdvancedExportButtons from '../../components/export/AdvancedExportButtons';

export default function HistoricoVendasIndividualPage() {
    // Custom hooks for data and state management
    const {
        filteredVendas,
        isLoading,
        searchField,
        searchQuery,
        selectedColaborador,
        selectedLoja,
        setSearchField,
        setSearchQuery,
        setSelectedColaborador,
        setSelectedLoja,
        deleteVenda,
    } = useHistoricoVendasIndividuais();

    const { metasIndividuais, refetchMetasIndividuais } = useMetasIndividuais();
    const { lojas } = useLojas();

    const { colaboradores, useCurrentUser } = useUsuarios({
        initialFetch: true,
        useCache: true
    });

    const { checkPermission } = usePermissions();
    const { data: currentUser } = useCurrentUser();

    // Local state for modals
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedVendaId, setSelectedVendaId] = useState(null);
    const [selectedVendaData, setSelectedVendaData] = useState(null);
    const [isMultipleModalOpen, setIsMultipleModalOpen] = useState(false);

    // State for expandable rows
    const [expandAll, setExpandAll] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const [expandedRowId, setExpandedRowId] = useState(null);

    // Debounced search
    const debouncedSearch = useDebounce((query) => {
        setSearchQuery(query);
    }, 300);

    // Permission checks
    const hasFullAccess = useMemo(() =>
        checkPermission(['ADMIN', 'VIEW_ALL_HISTORICO_VENDAS']),
        [checkPermission]
    );

    const isAdmin = useMemo(() =>
        checkPermission(['ADMIN']),
        [checkPermission]
    );

    const canCreateVenda = useMemo(() =>
        checkPermission(['ADMIN', 'CREATE_HISTORICO_VENDAS']),
        [checkPermission]
    );

    const canEditSelf = useMemo(() =>
        checkPermission(['ADMIN', 'EDIT_HISTORICO_VENDAS']),
        [checkPermission]
    );

    const canEditOthers = useMemo(() =>
        checkPermission(['ADMIN', 'EDIT_ALL_HISTORICO_VENDAS']),
        [checkPermission]
    );

    const canDeleteSelf = useMemo(() =>
        checkPermission(['ADMIN', 'DELETE_HISTORICO_VENDAS']),
        [checkPermission]
    );

    const canDeleteOthers = useMemo(() =>
        checkPermission(['ADMIN', 'DELETE_ALL_HISTORICO_VENDAS']),
        [checkPermission]
    );

    const canExport = useMemo(() =>
        checkPermission(['EXPORT_HISTORICO_VENDAS', 'ADMIN']),
        [checkPermission]
    );

    const canViewAllStores = useMemo(() =>
        checkPermission(['ADMIN', 'VIEW_ALL_STORES_HISTORICO_VENDAS']),
        [checkPermission]
    );

    const canMultipleEntry = useMemo(() =>
        checkPermission(['ADMIN', 'INSERIR_MULTIPLO_HISTORICO_VENDAS']),
        [checkPermission]
    );

    // Get visible vendas based on permissions and filters
    const visibleVendas = useMemo(() => {
        let vendas = filteredVendas;

        // Filter by permissions
        if (!hasFullAccess) {
            vendas = vendas.filter(venda => venda.meta_individual?.colaborador_id === currentUser?.id);
        }

        return vendas;
    }, [filteredVendas, hasFullAccess, currentUser]);

    // Check if we need grouping (more than one store)
    const uniqueLojas = useMemo(() => {
        const lojas = new Set();
        visibleVendas.forEach(venda => {
            const lojaId = venda.meta_individual?.meta?.loja_campanha?.loja?.id;
            if (lojaId) lojas.add(lojaId);
        });
        return lojas.size;
    }, [visibleVendas]);

    const shouldGroup = uniqueLojas > 1;

    // Group vendas by loja if needed
    const groupedVendas = useMemo(() => {
        if (!shouldGroup) return null;

        return visibleVendas.reduce((acc, venda) => {
            const lojaId = venda.meta_individual?.meta?.loja_campanha?.loja?.id || 'sem-loja';
            const lojaNome = venda.meta_individual?.meta?.loja_campanha?.loja?.nome || 'Sem Loja';
            const colaboradorId = venda.meta_individual?.colaborador_id || 'sem-colaborador';
            const colaboradorNome = venda.meta_individual?.colaborador?.username || 
                                   venda.meta_individual?.colaborador?.email || 'Sem Colaborador';

            if (!acc[lojaId]) {
                acc[lojaId] = {
                    id: lojaId,
                    nome: lojaNome,
                    colaboradores: {},
                    totalVendas: 0,
                    totalValor: 0
                };
            }

            if (!acc[lojaId].colaboradores[colaboradorId]) {
                acc[lojaId].colaboradores[colaboradorId] = {
                    id: colaboradorId,
                    nome: colaboradorNome,
                    vendas: [],
                    totalVendas: 0,
                    totalValor: 0
                };
            }

            const valor = typeof venda.valor === 'number' 
                ? venda.valor 
                : parseFloat(venda.valor?.toString().replace(/\./g, '').replace(',', '.')) || 0;

            acc[lojaId].colaboradores[colaboradorId].vendas.push(venda);
            acc[lojaId].colaboradores[colaboradorId].totalVendas++;
            acc[lojaId].colaboradores[colaboradorId].totalValor += valor;
            
            acc[lojaId].totalVendas++;
            acc[lojaId].totalValor += valor;
            
            return acc;
        }, {});
    }, [visibleVendas, shouldGroup]);

    // Define the delete function
    const handleDeleteVenda = useCallback((venda) => {
        // Check if this is the user's own venda or if they have permission to delete others
        const isOwnVenda = venda.meta_individual?.colaborador_id === currentUser?.id;

        if (isOwnVenda && !canDeleteSelf) {
            toast.warning('Você não tem permissão para excluir suas vendas');
            return;
        }

        if (!isOwnVenda && !canDeleteOthers) {
            toast.warning('Você não tem permissão para excluir vendas de outros usuários');
            return;
        }

        // Use toast with confirmation buttons instead of a modal
        toast.info(
            <div>
                <p>Tem certeza que deseja excluir esta venda?</p>
                <p className="text-sm text-gray-500 mt-1">Valor: R$ {formatCurrency(venda.valor)}</p>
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
                                await deleteVenda(venda.id);
                                toast.success('Venda excluída com sucesso');
                                toast.dismiss();
                            } catch (error) {
                                console.error('Failed to delete venda:', error);
                                toast.error('Falha ao excluir venda');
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
    }, [canDeleteSelf, canDeleteOthers, deleteVenda, currentUser]);

    // Row click handler with permission check
    const handleRowClick = useCallback((venda) => {
        // Check if this is the user's own venda or if they have permission to view others
        const isOwnVenda = venda.meta_individual?.colaborador_id === currentUser?.id;

        if (!isOwnVenda && !hasFullAccess) {
            toast.warning('Você não tem permissão para visualizar vendas de outros usuários');
            return;
        }

        setExpandedRowId(expandedRowId === venda.id ? null : venda.id);
    }, [hasFullAccess, currentUser, expandedRowId]);

    // New venda handler with permission check
    const handleNewVenda = useCallback(() => {
        if (!canCreateVenda) {
            toast.warning('Você não tem permissão para criar vendas');
            return;
        }

        setSelectedVendaId(null);
        setSelectedVendaData(null);
        setIsModalOpen(true);
    }, [canCreateVenda]);

    // Multiple entry handler with permission check
    const handleMultipleEntry = useCallback(() => {
        if (!canMultipleEntry) {
            toast.warning('Você não tem permissão para inserir múltiplas vendas');
            return;
        }

        setIsMultipleModalOpen(true);
    }, [canMultipleEntry]);

    // Edit venda handler with permission check
    const handleEditVenda = useCallback((venda) => {
        // Check if this is the user's own venda or if they have permission to edit others
        const isOwnVenda = venda.meta_individual?.colaborador_id === currentUser?.id;

        if (isOwnVenda && !canEditSelf) {
            toast.warning('Você não tem permissão para editar suas vendas');
            return;
        }

        if (!isOwnVenda && !canEditOthers) {
            toast.warning('Você não tem permissão para editar vendas de outros usuários');
            return;
        }

        setSelectedVendaId(venda.id);
        setSelectedVendaData(venda);
        setIsModalOpen(true);
    }, [canEditSelf, canEditOthers, currentUser]);

    const handleCloseModal = useCallback(() => {
        setIsModalOpen(false);
        setSelectedVendaId(null);
        setSelectedVendaData(null);
    }, []);

    const handleCloseMultipleModal = useCallback((shouldRefresh = false) => {
        setIsMultipleModalOpen(false);
        if (shouldRefresh) {
            // Trigger refetch if needed
            window.location.reload();
        }
    }, []);

    const handleSearchChange = (e) => {
        debouncedSearch(e.target.value);
    };

    // Toggle expand all groups
    const toggleExpandAll = useCallback(() => {
        const newExpandAll = !expandAll;
        setExpandAll(newExpandAll);

        // If we're expanding all, set expandedRowId to the first item's ID
        // If we're collapsing all, set expandedRowId to null
        if (newExpandAll && visibleVendas.length > 0) {
            setExpandedRowId(visibleVendas[0].id);
        } else {
            setExpandedRowId(null);
        }
    }, [expandAll, visibleVendas]);

    // Calculate totals
    const vendasTotals = useMemo(() => {
        if (!visibleVendas || visibleVendas.length === 0) {
            return { 
                totalVendas: 0, 
                totalValor: 0, 
                mediaVenda: 0,
                vendasComMeta: 0,
                vendasOrfas: 0
            };
        }

        const totalValor = visibleVendas.reduce((sum, venda) => {
            const valor = typeof venda.valor === 'number' 
                ? venda.valor 
                : parseFloat(venda.valor?.toString().replace(/\./g, '').replace(',', '.')) || 0;
            return sum + valor;
        }, 0);

        const vendasComMeta = visibleVendas.filter(venda => venda.meta_individual_id && venda.meta_individual_id !== 'orphan').length;
        const vendasOrfas = visibleVendas.filter(venda => !venda.meta_individual_id || venda.meta_individual_id === 'orphan').length;

        return {
            totalVendas: visibleVendas.length,
            totalValor,
            mediaVenda: visibleVendas.length > 0 ? totalValor / visibleVendas.length : 0,
            vendasComMeta,
            vendasOrfas
        };
    }, [visibleVendas]);

    // Export filter parameters
    const exportFilterParams = useMemo(() => {
        return {
            colaboradorId: selectedColaborador || undefined,
            lojaId: selectedLoja || undefined,
            searchQuery: searchQuery || undefined,
            searchField: searchField || undefined
        };
    }, [selectedColaborador, selectedLoja, searchQuery, searchField]);

    // Define columns for the data table
    const columns = useMemo(() => [
        {
            header: 'Data',
            accessor: 'data_venda',
            className: 'min-w-[120px] max-w-[150px]',
            render: (venda) => (
                <div className="text-xs">
                    <div className="truncate">{new Date(venda.data_venda).toLocaleDateString('pt-BR')}</div>
                </div>
            )
        },
        {
            header: 'Colaborador',
            accessor: 'meta_individual.colaborador.username',
            className: 'min-w-[100px] max-w-[120px]',
            render: (venda) => (
                <div className="text-xs truncate">
                    {venda.meta_individual?.colaborador?.username || 
                     venda.meta_individual?.colaborador?.email || 
                     venda.colaborador?.username || 
                     venda.colaborador?.email || 'N/A'}
                </div>
            )
        },
        {
            header: 'Valor',
            accessor: 'valor',
            className: 'text-right min-w-[100px] max-w-[120px]',
            render: (venda) => (
                <div className="text-xs">
                    {typeof venda.valor === 'number'
                        ? `R$ ${formatCurrency(venda.valor)}`
                        : `R$ ${venda.valor || '0,00'}`}
                </div>
            )
        },
        {
            header: 'Descrição',
            accessor: 'descricao',
            className: 'text-center min-w-[80px] max-w-[100px]',
            render: (venda) => (
                <div className="text-xs truncate">
                    {venda.descricao || '-'}
                </div>
            )
        },
        {
            header: 'Loja',
            accessor: 'loja.nome',
            className: 'text-center min-w-[80px] max-w-[100px]',
            render: (venda) => (
                <div className="text-xs">
                    <div className="truncate">{venda.loja?.nome || 'N/A'}</div>
                </div>
            )
        },
        {
            header: 'Meta',
            accessor: 'meta_individual.meta.nome',
            className: 'text-center min-w-[90px] max-w-[110px]',
            render: (venda) => (
                <div className="text-xs">
                    <div>{venda.meta_individual?.meta?.nome || 'Órfã'}</div>
                </div>
            )
        }
    ], []);

    // Define expandable row configuration
    const expandableConfig = useMemo(() => ({
        isRowExpanded: (venda) => venda.id === expandedRowId,
        onRowClick: handleRowClick,
        renderExpandedContent: (venda) => {
            // Display only - no actions needed

            return (
                <div className="p-2 space-y-3">
                    {/* Venda Details */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {/* Basic Information */}
                        <div className="card bg-base-100 shadow-sm">
                            <div className="card-body p-3">
                                <h3 className="text-xs font-bold flex items-center gap-1 mb-1">
                                    <FaMoneyBillWave className="text-primary" size={10} />
                                    Informações da Venda
                                </h3>
                                <div className="divider my-0.5"></div>
                                <div className="space-y-1 text-xs">
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Data:</span>
                                        <span className="font-medium">{new Date(venda.data_venda).toLocaleDateString('pt-BR')}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Valor:</span>
                                        <span className="font-medium text-success">
                                            {typeof venda.valor === 'number'
                                                ? formatCurrency(venda.valor)
                                                : (typeof venda.valor === 'string' && venda.valor.startsWith('R$'))
                                                    ? venda.valor
                                                    : `R$ ${venda.valor || '0,00'}`}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Descrição:</span>
                                        <span className="font-medium">{venda.descricao || 'Sem descrição'}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Colaborador Information */}
                        <div className="card bg-base-100 shadow-sm">
                            <div className="card-body p-3">
                                <h3 className="text-xs font-bold flex items-center gap-1 mb-1">
                                    <FaUser className="text-secondary" size={10} />
                                    Colaborador
                                </h3>
                                <div className="divider my-0.5"></div>
                                <div className="space-y-1 text-xs">
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Nome:</span>
                                        <span className="font-medium">
                                            {venda.meta_individual?.colaborador?.username || 
                                             venda.meta_individual?.colaborador?.email || 'N/A'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Loja:</span>
                                        <span className="font-medium">
                                            {venda.loja?.nome || venda.meta_individual?.meta?.loja_campanha?.loja?.nome || 'N/A'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Meta:</span>
                                        <span className="font-medium">
                                            {venda.meta_individual?.meta?.nome || 'Venda Órfã'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Meta Information */}
                        <div className="card bg-base-100 shadow-sm">
                            <div className="card-body p-3">
                                <h3 className="text-xs font-bold flex items-center gap-1 mb-1">
                                    <FaChartLine className="text-info" size={10} />
                                    Meta Individual
                                </h3>
                                <div className="divider my-0.5"></div>
                                <div className="space-y-1 text-xs">
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Meta:</span>
                                        <span className="font-medium">
                                            {venda.meta_individual?.valor_meta 
                                                ? `R$ ${venda.meta_individual.valor_meta}`
                                                : 'N/A'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Realizado:</span>
                                        <span className="font-medium">
                                            {venda.meta_individual?.valor_realizado 
                                                ? `R$ ${venda.meta_individual.valor_realizado}`
                                                : 'N/A'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Período:</span>
                                        <span className="font-medium">
                                            {venda.meta_individual?.data_inicial && venda.meta_individual?.data_final
                                                ? `${new Date(venda.meta_individual.data_inicial).toLocaleDateString('pt-BR')} - ${new Date(venda.meta_individual.data_final).toLocaleDateString('pt-BR')}`
                                                : 'N/A'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>


                </div>
            );
        }
    }), [expandedRowId, handleRowClick]);

    return (
        <div className="p-2 md:p-4 max-w-screen-2lg mx-auto">
            <h2 className="text-xl md:text-2xl font-bold my-3 text-center">Histórico de Vendas Individuais</h2>

            {/* Action Buttons */}
            <div className="w-full max-w-6xl mb-3">
                <div className="flex flex-wrap gap-1 justify-center">
                    <button
                        onClick={handleNewVenda}
                        className={`btn btn-xs ${canCreateVenda
                            ? 'btn-outline'
                            : 'btn-disabled'}`}
                        disabled={!canCreateVenda}
                    >
                        <FaPlus size={10} className="mr-1" /> Nova Venda
                    </button>

                    {canMultipleEntry && (
                        <button
                            onClick={handleMultipleEntry}
                            className="btn btn-xs btn-secondary btn-outline"
                        >
                            <FaPlus size={10} className="mr-1" /> Entrada Múltipla
                        </button>
                    )}

                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        className={`btn btn-xs ${showFilters
                            ? 'bg-white border-white text-base-200'
                            : 'btn-outline'}`}
                    >
                        <FaFilter size={10} className="mr-1" /> {showFilters ? 'Ocultar' : 'Filtros'}
                    </button>

                    <button
                        onClick={toggleExpandAll}
                        className={`btn btn-xs ${expandAll
                            ? 'bg-white border-white text-base-200'
                            : 'btn-outline'}`}
                    >
                        {expandAll ? 'Recolher' : 'Expandir'}
                    </button>

                    {/* Export Buttons */}
                    <AdvancedExportButtons
                        data={filteredVendas}
                        fileName="historico_vendas_individuais"
                        title="Relatório de Histórico de Vendas Individuais"
                        type="historicoVendasIndividuais"
                        disabled={isLoading || filteredVendas.length === 0 || !canExport}
                        filterParams={exportFilterParams}
                        initialServerSide={true}
                        showOptions={true}
                        lojas={lojas}
                        size="xs"
                    />
                </div>
            </div>

            {/* Filters Panel */}
            {showFilters && (
                <div className="w-full max-w-6xl px-2 mb-3">
                    <div className="flex flex-wrap gap-2 items-center justify-center bg-base-200 p-2 rounded-lg">
                        {/* Search by Description */}
                        <div className="form-control">
                            <input
                                type="text"
                                placeholder="Pesquisar..."
                                className="input input-bordered input-xs min-w-[160px] w-auto"
                                value={searchQuery}
                                onChange={handleSearchChange}
                            />
                        </div>

                        {/* Search Field Dropdown */}
                        <div className="form-control">
                            <select
                                className="select select-bordered select-xs min-w-[120px] w-auto"
                                value={searchField}
                                onChange={(e) => setSearchField(e.target.value)}
                            >
                                <option value="descricao">Descrição</option>
                                <option value="colaborador">Colaborador</option>
                                <option value="loja">Loja</option>
                                <option value="valor">Valor</option>
                            </select>
                        </div>

                        {/* Store Dropdown - Only show if user has access to all stores */}
                        {canViewAllStores && (
                            <div className="form-control">
                                <select
                                    className="select select-bordered select-xs min-w-[120px] w-auto"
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
                                    className="select select-bordered select-xs min-w-[120px] w-auto"
                                    value={selectedColaborador}
                                    onChange={(e) => setSelectedColaborador(e.target.value)}
                                >
                                    <option value="">Todos</option>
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
            <div className={`grid grid-cols-2 sm:grid-cols-3 ${isAdmin ? 'md:grid-cols-5' : 'md:grid-cols-3'} gap-1 mb-3`}>
                <div className="card bg-base-200 shadow-sm">
                    <div className="card-body p-2">
                        <div className="flex items-center gap-1">
                            <FaMoneyBillWave className="text-primary" size={12} />
                            <h3 className="text-xs font-semibold">Vendas</h3>
                        </div>
                        <p className="text-lg font-bold text-primary">{vendasTotals.totalVendas}</p>
                    </div>
                </div>
                
                {/* Total - Only for ADMIN */}
                {isAdmin && (
                    <div className="card bg-base-200 shadow-sm">
                        <div className="card-body p-2">
                            <div className="flex items-center gap-1">
                                <FaChartLine className="text-success" size={12} />
                                <h3 className="text-xs font-semibold">Total</h3>
                            </div>
                            <p className="text-sm font-bold text-success">{formatCurrency(vendasTotals.totalValor)}</p>
                        </div>
                    </div>
                )}
                
                {/* Média - Only for ADMIN */}
                {isAdmin && (
                    <div className="card bg-base-200 shadow-sm">
                        <div className="card-body p-2">
                            <div className="flex items-center gap-1">
                                <FaChartLine className="text-info" size={12} />
                                <h3 className="text-xs font-semibold">Média</h3>
                            </div>
                            <p className="text-sm font-bold text-info">{formatCurrency(vendasTotals.mediaVenda)}</p>
                        </div>
                    </div>
                )}
                
                <div className="card bg-base-200 shadow-sm">
                    <div className="card-body p-2">
                        <div className="flex items-center gap-1">
                            <FaUser className="text-secondary" size={12} />
                            <h3 className="text-xs font-semibold">C/ Meta</h3>
                        </div>
                        <p className="text-lg font-bold text-secondary">{vendasTotals.vendasComMeta}</p>
                    </div>
                </div>
                <div className="card bg-base-200 shadow-sm">
                    <div className="card-body p-2">
                        <div className="flex items-center gap-1">
                            <FaStore className="text-warning" size={12} />
                            <h3 className="text-xs font-semibold">Órfãs</h3>
                        </div>
                        <p className="text-lg font-bold text-warning">{vendasTotals.vendasOrfas}</p>
                    </div>
                </div>
            </div>

            {/* Data Table - Conditional rendering based on grouping */}
            {isLoading ? (
                <Loading />
            ) : visibleVendas.length === 0 ? (
                <div className="text-center p-8 bg-base-200 rounded-lg">
                    <p className="text-lg">Nenhuma venda encontrada</p>
                </div>
            ) : shouldGroup ? (
                /* Grouped view by store */
                <div className="space-y-4">
                    {Object.values(groupedVendas).map(loja => (
                        <div key={loja.id} className="card bg-base-100 shadow-sm">
                            <div className="card-body p-3">
                                <h3 className="text-lg font-bold flex items-center gap-2 mb-2">
                                    <FaStore className="text-primary" />
                                    {loja.nome}
                                    <span className="text-sm font-normal text-gray-500">
                                        ({loja.totalVendas} vendas - {isAdmin ? formatCurrency(loja.totalValor) : 'Total restrito'})
                                    </span>
                                </h3>
                                
                                {Object.values(loja.colaboradores).map(colaborador => (
                                    <div key={colaborador.id} className="mb-3 border-l-2 border-primary pl-3">
                                        <h4 className="font-semibold flex items-center gap-1 mb-2">
                                            <FaUser className="text-secondary" size={12} />
                                            {colaborador.nome}
                                            <span className="text-xs text-gray-500">
                                                ({colaborador.totalVendas} vendas - {isAdmin ? formatCurrency(colaborador.totalValor) : 'Restrito'})
                                            </span>
                                        </h4>
                                        
                                        <EnhancedDataTable
                                            data={colaborador.vendas}
                                            columns={columns}
                                            isLoading={false}
                                            title=""
                                            subtitle=""
                                            emptyMessage="Nenhuma venda"
                                            expandableConfig={expandableConfig}
                                            containerWidth="w-full"
                                            createButtonPosition="none"
                                            actions={{
                                                canEdit: (venda) => {
                                                    const isOwnVenda = venda.meta_individual?.colaborador_id === currentUser?.id;
                                                    return isOwnVenda ? canEditSelf : canEditOthers;
                                                },
                                                onEdit: handleEditVenda,
                                                editLabel: 'Editar',

                                                canDelete: (venda) => {
                                                    const isOwnVenda = venda.meta_individual?.colaborador_id === currentUser?.id;
                                                    return isOwnVenda ? canDeleteSelf : canDeleteOthers;
                                                },
                                                onDelete: handleDeleteVenda,
                                                deleteLabel: 'Excluir'
                                            }}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                /* Direct view - single store */
                <div className="flex justify-center">
                    <div className="overflow-x-auto">
                        <EnhancedDataTable
                            data={visibleVendas}
                            columns={columns}
                            isLoading={isLoading}
                            title="Histórico de Vendas"
                            titleIcon={<FaMoneyBillWave size={24} />}
                            subtitle="Gerencie o histórico de vendas individuais dos colaboradores"
                            emptyMessage="Nenhuma venda encontrada. Crie uma nova venda para começar."
                            onSearch={setSearchQuery}
                            searchValue={searchQuery}
                            searchPlaceholder="Buscar vendas..."
                            canCreate={canCreateVenda}
                            onCreateClick={handleNewVenda}
                            createButtonLabel="Nova Venda"
                            expandableConfig={expandableConfig}
                            containerWidth="w-full"
                            createButtonPosition="top"
                            actions={{
                                canEdit: (venda) => {
                                    const isOwnVenda = venda.meta_individual?.colaborador_id === currentUser?.id;
                                    return isOwnVenda ? canEditSelf : canEditOthers;
                                },
                                onEdit: handleEditVenda,
                                editLabel: 'Editar',

                                canDelete: (venda) => {
                                    const isOwnVenda = venda.meta_individual?.colaborador_id === currentUser?.id;
                                    return isOwnVenda ? canDeleteSelf : canDeleteOthers;
                                },
                                onDelete: handleDeleteVenda,
                                deleteLabel: 'Excluir'
                            }}
                        />
                    </div>
                </div>
            )}

            {/* Venda Modal */}
            <HistoricoVendasIndividualModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                vendaId={selectedVendaId}
                vendaData={selectedVendaData}
                currentUser={currentUser}
                canInsertForAll={hasFullAccess}
                canInsertAllLojas={canViewAllStores}
                colaboradores={colaboradores}
                lojas={lojas}
                metasIndividuais={metasIndividuais}
                onMetasIndividuaisRefresh={refetchMetasIndividuais}
            />

            {/* Multiple Entry Modal */}
            <HistoricoVendasMultiplaModal
                isOpen={isMultipleModalOpen}
                onClose={handleCloseMultipleModal}
                currentUser={currentUser}
                colaboradores={colaboradores}
                lojas={lojas}
                metasIndividuais={metasIndividuais}
            />
        </div>
    );
}
