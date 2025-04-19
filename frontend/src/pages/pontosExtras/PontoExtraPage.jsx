import React, { useState, useMemo, useCallback } from 'react';
import { FaPlus, FaSearch, FaMapMarkerAlt, FaEye, FaEyeSlash, FaInfoCircle } from 'react-icons/fa';
import EnhancedDataTable from '../../components/common/EnhancedDataTable';
import Loading from '../../components/Loading';
import PontoExtraModal from '../../components/modal/PontoExtraModal';
import { usePontoExtra } from '../../hooks/usePontoExtra';
import { toast } from "react-toastify";
import { usePermissions } from '../../hooks/usePermissions';
import { useLojas } from '../../hooks/useLojas';
import { confirmToastObject } from '../../utils/toastObject';

export default function PontoExtraPage() {
    const {
        pontosExtras,
        isLoading,
        deletePontoExtra,
        refetchPontosExtras,
        updatePontoExtra,
        isUpdating,
        isDeleting
    } = usePontoExtra();

    // Get permissions
    const { checkPermission, user } = usePermissions();

    // State for UI controls
    const [searchQuery, setSearchQuery] = useState('');
    const [showOnlyActive, setShowOnlyActive] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedPontoExtra, setSelectedPontoExtra] = useState(null);
    const [selectedLoja, setSelectedLoja] = useState('');
    const [expandedRowId, setExpandedRowId] = useState(null);

    // For handling click timing
    const [clickTimer, setClickTimer] = useState(null);
    const [clickedRowId, setClickedRowId] = useState(null);

    // Get lojas for filtering
    const { lojas, isLoading: lojasLoading } = useLojas();

    // Check permissions
    const canCreate = useMemo(() => checkPermission(['CREATE_PONTO_EXTRA', 'ADMIN']), [checkPermission]);
    const canEdit = useMemo(() => checkPermission(['EDIT_PONTO_EXTRA', 'ADMIN']), [checkPermission]);
    const canDelete = useMemo(() => checkPermission(['DELETE_PONTO_EXTRA', 'ADMIN']), [checkPermission]);
    const canToggleActive = useMemo(() => checkPermission(['TOGGLE_PONTO_EXTRA', 'ADMIN']), [checkPermission]);
    const hasFullAccess = useMemo(() => checkPermission(['ALL-STORE-PE', 'ADMIN']), [checkPermission]);

    // Filter pontos extras based on user permissions
    const filteredPontosExtras = useMemo(() => {
        if (!pontosExtras) return [];

        // First filter by user permissions
        let filtered = pontosExtras;

        // If user doesn't have full access, filter by their assigned stores
        if (!hasFullAccess && user && user.lojaFuncionarios) {
            const userStoreIds = user.lojaFuncionarios.map(lf => lf.loja_id);
            filtered = filtered.filter(pe => userStoreIds.includes(pe.loja_id));
        }

        // Then apply UI filters
        return filtered.filter(pe => {
            // Filter by active status
            const matchesActive = !showOnlyActive || pe.ativo;

            // Filter by selected loja
            const matchesLoja = !selectedLoja || pe.loja_id === selectedLoja;

            // Filter by search query
            const matchesSearch = !searchQuery ||
                (pe.nome && pe.nome.toLowerCase().includes(searchQuery.toLowerCase())) ||
                (pe.loja && pe.loja.nome && pe.loja.nome.toLowerCase().includes(searchQuery.toLowerCase()));

            return matchesActive && matchesLoja && matchesSearch;
        });
    }, [pontosExtras, showOnlyActive, selectedLoja, searchQuery, hasFullAccess, user]);

    // Handle row click with timer for single/double click differentiation
    const handleRowClick = useCallback((pontoExtra) => {
        // If we already have a timer running, this is a double-click
        if (clickTimer && clickedRowId === pontoExtra.id) {
            // Clear the timer to prevent the single-click action
            clearTimeout(clickTimer);
            setClickTimer(null);
            setClickedRowId(null);

            // Perform double-click action (toggle expanded row)
            setExpandedRowId(prev => prev === pontoExtra.id ? null : pontoExtra.id);
        } else {
            // This is the first click - set a timer
            setClickedRowId(pontoExtra.id);

            // Set a timer to execute the single-click action after a short delay
            const timer = setTimeout(() => {
                // Only perform single-click action if we have permission
                if (canEdit) {
                    setSelectedPontoExtra(pontoExtra);
                    setIsModalOpen(true);
                }

                // Clear the timer and clicked row
                setClickTimer(null);
                setClickedRowId(null);
            }, 250); // 250ms delay

            setClickTimer(timer);
        }
    }, [canEdit, clickTimer, clickedRowId]);

    // Clean up the timer when component unmounts
    React.useEffect(() => {
        return () => {
            if (clickTimer) {
                clearTimeout(clickTimer);
            }
        };
    }, [clickTimer]);

    const handleAddClick = useCallback(() => {
        if (!canCreate) {
            toast.warning('Você não tem permissão para criar pontos extras');
            return;
        }
        setSelectedPontoExtra(null);
        setIsModalOpen(true);
    }, [canCreate]);

    const handleEditClick = useCallback((pontoExtra) => {
        if (!canEdit) {
            toast.warning('Você não tem permissão para editar pontos extras');
            return;
        }

        // Check if user has permission for this store
        if (!hasFullAccess && user && user.lojaFuncionarios) {
            const userStoreIds = user.lojaFuncionarios.map(lf => lf.loja_id);
            if (!userStoreIds.includes(pontoExtra.loja_id)) {
                toast.warning('Você não tem permissão para editar pontos extras desta loja');
                return;
            }
        }

        setSelectedPontoExtra(pontoExtra);
        setIsModalOpen(true);
    }, [canEdit, hasFullAccess, user]);

    const handleToggleActive = useCallback(async (pontoExtra) => {
        if (!canToggleActive) {
            toast.warning('Você não tem permissão para alterar o status de pontos extras');
            return;
        }

        // Check if user has permission for this store
        if (!hasFullAccess && user && user.lojaFuncionarios) {
            const userStoreIds = user.lojaFuncionarios.map(lf => lf.loja_id);
            if (!userStoreIds.includes(pontoExtra.loja_id)) {
                toast.warning('Você não tem permissão para alterar pontos extras desta loja');
                return;
            }
        }

        try {
            await updatePontoExtra({
                id: pontoExtra.id,
                ativo: !pontoExtra.ativo
            });
            toast.success(`Ponto extra ${!pontoExtra.ativo ? 'ativado' : 'desativado'} com sucesso`);
            refetchPontosExtras();
        } catch (error) {
            toast.error('Erro ao alterar status do ponto extra', error);
        }
    }, [canToggleActive, updatePontoExtra, refetchPontosExtras, hasFullAccess, user]);

    // Confirm delete function using toast
    const confirmDelete = useCallback(async (id) => {
        try {
            await deletePontoExtra(id);
            toast.success('Ponto extra excluído com sucesso');
            refetchPontosExtras();
        } catch (error) {
            console.error('Failed to delete ponto extra:', error);
            toast.error('Falha ao excluir ponto extra');
        }
    }, [deletePontoExtra, refetchPontosExtras]);

    const handleDeletePontoExtra = useCallback((pontoExtra) => {
        if (!canDelete) {
            toast.warning('Você não tem permissão para excluir pontos extras');
            return;
        }

        // Check if user has permission for this store
        if (!hasFullAccess && user && user.lojaFuncionarios) {
            const userStoreIds = user.lojaFuncionarios.map(lf => lf.loja_id);
            if (!userStoreIds.includes(pontoExtra.loja_id)) {
                toast.warning('Você não tem permissão para excluir pontos extras desta loja');
                return;
            }
        }

        // Use toast for confirmation instead of modal
        toast.warn(
            <div>
                <p>Tem certeza que deseja excluir o ponto extra "{pontoExtra.nome}"?</p>
                <p className="text-xs mt-1">Esta ação não pode ser desfeita.</p>
                <div className="flex justify-end mt-2 gap-2">
                    <button
                        className="btn btn-xs btn-outline"
                        onClick={() => toast.dismiss()}
                    >
                        Cancelar
                    </button>
                    <button
                        className="btn btn-xs btn-error"
                        onClick={() => {
                            toast.dismiss(); // Dismiss the toast first
                            confirmDelete(pontoExtra.id); // Then call the delete function
                        }}
                    >
                        Excluir
                    </button>
                </div>
            </div>,
            confirmToastObject
        );
    }, [canDelete, confirmDelete, hasFullAccess, user]);

    const handleCloseModal = useCallback(() => {
        setIsModalOpen(false);
        setSelectedPontoExtra(null);
    }, []);

    const handleSave = useCallback(() => {
        refetchPontosExtras();
        setIsModalOpen(false);
        setSelectedPontoExtra(null);
    }, [refetchPontosExtras]);

    // Define columns for the data table
    const columns = useMemo(() => [
        {
            header: 'Nome',
            accessor: 'nome',
            className: 'min-w-[150px]',
            render: (pontoExtra) => (
                <div className="font-medium text-primary">
                    {pontoExtra.nome}
                    {!pontoExtra.ativo && (
                        <span className="ml-2 badge badge-sm badge-ghost">Inativo</span>
                    )}
                </div>
            )
        },
        {
            header: 'Loja',
            accessor: 'loja_id',
            className: 'min-w-[150px]',
            render: (pontoExtra) => (
                <div className="flex items-center">
                    <FaMapMarkerAlt className="text-secondary mr-1" size={12} />
                    <span>{pontoExtra.loja?.nome || 'N/A'}</span>
                </div>
            )
        }
    ], []);

    // Create custom search and filters
    const customSearchAndFilters = useMemo(() => (
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 w-full">
            {/* Search input */}
            <div className="relative flex-grow w-full sm:w-auto">
                <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                    <FaSearch className="text-gray-400 text-sm" />
                </div>
                <input
                    type="text"
                    placeholder="Buscar pontos extras..."
                    className="input input-sm input-bordered w-full pl-7"
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>

            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                {/* Loja filter */}
                <select
                    className="select select-sm select-bordered min-w-[150px] max-w-[180px] w-full sm:w-auto"
                    value={selectedLoja}
                    onChange={(e) => setSelectedLoja(e.target.value)}
                >
                    <option value="">Todas as Lojas</option>
                    {lojas?.map(loja => (
                        <option key={loja.id} value={loja.id}>{loja.nome}</option>
                    ))}
                </select>

                {/* Active filter toggle */}
                <button
                    className={`btn btn-sm ${showOnlyActive ? 'btn-primary' : 'btn-outline'} whitespace-nowrap`}
                    onClick={() => setShowOnlyActive(!showOnlyActive)}
                >
                    {showOnlyActive ? (
                        <>
                            <FaEye className="mr-1" size={12} />
                            Somente Ativos
                        </>
                    ) : (
                        <>
                            <FaEyeSlash className="mr-1" size={12} />
                            Todos
                        </>
                    )}
                </button>
            </div>
        </div>
    ), [selectedLoja, showOnlyActive, lojas]);

    // Expandable row configuration
    const expandableConfig = useMemo(() => ({
        isRowExpanded: (row) => row.id === expandedRowId,
        renderExpandedContent: (pontoExtra) => {
            return (
                <div className="p-4 bg-base-200 rounded-md space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Details section */}
                        <div className="space-y-2">
                            <h3 className="font-bold text-sm flex items-center">
                                <FaInfoCircle className="mr-2 text-primary" />
                                Detalhes do Ponto Extra
                            </h3>

                            <div className="grid grid-cols-2 gap-2 text-sm">
                                <div className="font-semibold">ID:</div>
                                <div>{pontoExtra.id}</div>

                                <div className="font-semibold">Nome:</div>
                                <div>{pontoExtra.nome}</div>

                                <div className="font-semibold">Status:</div>
                                <div>
                                    <span className={`badge badge-sm ${pontoExtra.ativo ? 'badge-success' : 'badge-error'}`}>
                                        {pontoExtra.ativo ? 'Ativo' : 'Inativo'}
                                    </span>
                                </div>

                                <div className="font-semibold">Loja:</div>
                                <div>{pontoExtra.loja?.nome || 'N/A'}</div>

                                <div className="font-semibold">Código da Loja:</div>
                                <div>{pontoExtra.loja?.codigo || 'N/A'}</div>
                            </div>
                        </div>

                        {/* Dates and metadata section */}
                        <div className="space-y-2">
                            <h3 className="font-bold text-sm flex items-center">
                                <FaInfoCircle className="mr-2 text-primary" />
                                Informações Adicionais
                            </h3>

                            <div className="grid grid-cols-2 gap-2 text-sm">
                                <div className="font-semibold">Criado em:</div>
                                <div>{pontoExtra.created_at ? new Date(pontoExtra.created_at).toLocaleDateString('pt-BR') : 'N/A'}</div>

                                <div className="font-semibold">Atualizado em:</div>
                                <div>{pontoExtra.updated_at ? new Date(pontoExtra.updated_at).toLocaleDateString('pt-BR') : 'N/A'}</div>
                            </div>
                        </div>
                    </div>

                    {/* Actions section */}
                    <div className="flex justify-end gap-2 pt-2 border-t border-base-300">
                        {canEdit && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleEditClick(pontoExtra);
                                }}
                                className="btn btn-sm btn-primary"
                            >
                                Editar
                            </button>
                        )}

                        {canDelete && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeletePontoExtra(pontoExtra);
                                }}
                                className="btn btn-sm btn-error"
                                disabled={isDeleting}
                            >
                                Excluir
                            </button>
                        )}
                    </div>
                </div>
            );
        }
    }), [expandedRowId, canEdit, canDelete, handleEditClick, handleDeletePontoExtra, isDeleting]);

    return (
        <>
            <div className="flex justify-center px-2">
                <div className="overflow-hidden">
                    <EnhancedDataTable
                        data={filteredPontosExtras}
                        columns={columns}
                        isLoading={isLoading || lojasLoading}
                        title="Pontos Extras"
                        titleIcon={<FaMapMarkerAlt size={24} />}
                        subtitle="Gerencie os pontos extras do sistema"
                        emptyMessage="Nenhum ponto extra encontrado. Crie um novo ponto extra para começar."
                        onRowClick={handleRowClick}
                        showActiveFilter={false} // We're handling this in customSearchAndFilters
                        canCreate={canCreate}
                        onCreateClick={handleAddClick}
                        createButtonLabel="Novo Ponto Extra"
                        searchPlaceholder="Buscar pontos extras..."
                        containerWidth="max-w-5xl w-full"
                        createButtonPosition="top"
                        customSearchAndFilters={customSearchAndFilters}
                        expandableConfig={expandableConfig}
                        actions={{
                            canToggleActive,
                            onToggleActive: handleToggleActive,
                            isUpdatingStatus: isUpdating,
                            activeField: 'ativo',

                            canEdit,
                            onEdit: handleEditClick,
                            editLabel: 'Editar',

                            canDelete,
                            onDelete: handleDeletePontoExtra,
                            isDeleting,
                            deleteLabel: 'Excluir'
                        }}
                    />
                </div>
            </div>

            {/* Modal for creating/editing pontos extras */}
            {isModalOpen && (
                <PontoExtraModal
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    pontoExtraId={selectedPontoExtra?.id}
                    onSave={handleSave}
                    pontosExtrasData={pontosExtras}
                    lojasData={lojas}
                    lojasLoading={lojasLoading}
                    canCreate={canCreate}
                    canEdit={canEdit}
                    userStoreIds={hasFullAccess ? [] : (user?.lojaFuncionarios?.map(lf => lf.loja_id) || [])}
                />
            )}
        </>
    );
}
