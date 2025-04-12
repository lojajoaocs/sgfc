import React, { useState, useMemo, useCallback } from 'react';
import { FaPlus } from 'react-icons/fa';
import DataTable from '../../components/common/DataTable';
import Loading from '../../components/Loading';
import PontoExtraModal from '../../components/modal/PontoExtraModal';
import { usePontoExtra } from '../../hooks/usePontoExtra';
import { toast } from "react-toastify";
import { usePermissions } from '../../hooks/usePermissions';
import { useDebounce } from '../../hooks/useDebounce';

export default function PontoExtraPage() {
    const {
        pontosExtras,
        isLoading,
        deletePontoExtra,
        refetchPontosExtras,
        updatePontoExtra
    } = usePontoExtra();

    // Get capacidadesArray directly from usePermissions
    const { checkPermission, capacidadesArray, isAdmin } = usePermissions();

    // State for UI controls
    const [searchQuery, setSearchQuery] = useState('');
    const [showOnlyActive, setShowOnlyActive] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedPontoExtraId, setSelectedPontoExtraId] = useState(null);

    // Define columns directly in the component
    const columns = useMemo(() => {
        return [
            {
                header: 'Nome',
                accessor: 'nome',
                className: 'min-w-[150px]',
                render: (row) => row.nome
            },
            {
                header: 'Loja',
                accessor: 'loja.nome',
                className: 'min-w-[150px]',
                render: (row) => row.loja?.nome || 'N/A'
            }
        ];
    }, []);

    // Filter the data with useMemo instead of useEffect to avoid state updates
    const filteredPontosExtras = useMemo(() => {
        if (!pontosExtras) return [];

        return pontosExtras.filter(pontoExtra => {
            // Filter by active status
            if (showOnlyActive && !pontoExtra.ativo) {
                return false;
            }

            // Filter by search query
            if (searchQuery) {
                const nameMatch = pontoExtra.nome &&
                    pontoExtra.nome.toLowerCase().includes(searchQuery.toLowerCase());
                const lojaMatch = pontoExtra.loja?.nome &&
                    pontoExtra.loja.nome.toLowerCase().includes(searchQuery.toLowerCase());

                return nameMatch || lojaMatch;
            }

            return true;
        });
    }, [pontosExtras, searchQuery, showOnlyActive]);

    // Handle active status change
    const handleActiveChange = useCallback(async (id, ativo) => {
        if (!checkPermission(['UPDATE_STATUS', 'ADMIN', 'GERENCIAR_PONTOS_EXTRAS'])) {
            toast.warning('Você não tem permissão para alterar o status');
            return;
        }

        try {
            await updatePontoExtra({
                id,
                ativo: !ativo
            });
            toast.success('Status atualizado com sucesso');
        } catch (error) {
            console.error('Failed to update status:', error);
            toast.error('Falha ao atualizar status');
        }
    }, [checkPermission, updatePontoExtra]);

    // Handle edit ponto extra
    const handleEditPontoExtra = useCallback((id) => {
        if (!checkPermission(['EDIT_PONTO_EXTRA', 'ADMIN', 'GERENCIAR_PONTOS_EXTRAS'])) {
            toast.warning('Você não tem permissão para editar pontos extras');
            return;
        }

        setSelectedPontoExtraId(id);
        setIsModalOpen(true);
    }, [checkPermission]);

    // Handle new ponto extra
    const handleNewPontoExtra = useCallback(() => {
        if (!checkPermission(['CREATE_PONTO_EXTRA', 'ADMIN', 'GERENCIAR_PONTOS_EXTRAS'])) {
            toast.warning('Você não tem permissão para criar pontos extras');
            return;
        }

        setSelectedPontoExtraId(null);
        setIsModalOpen(true);
    }, [checkPermission]);

    // Handle delete ponto extra with toast confirmation
    const handleDeleteClick = useCallback((id) => {
        if (!checkPermission(['DELETE_PONTO_EXTRA', 'ADMIN', 'GERENCIAR_PONTOS_EXTRAS'])) {
            toast.warning('Você não tem permissão para excluir pontos extras');
            return;
        }

        // Find the ponto extra by id to get its name
        const pontoExtra = pontosExtras.find(pe => pe.id === id);
        const nome = pontoExtra ? pontoExtra.nome : 'este ponto extra';

        toast.info(
            <div>
                <p className="mb-2">Tem certeza que deseja excluir o ponto extra "{nome}"?</p>
                <div className="flex justify-end gap-2">
                    <button
                        className="btn btn-xs btn-ghost"
                        onClick={() => toast.dismiss()}
                    >
                        Cancelar
                    </button>
                    <button
                        className="btn btn-xs btn-error"
                        onClick={async () => {
                            toast.dismiss();
                            try {
                                await deletePontoExtra(id);
                                toast.success('Ponto extra excluído com sucesso');
                            } catch (error) {
                                console.error('Failed to delete ponto extra:', error);
                                toast.error('Falha ao excluir ponto extra');
                            }
                        }}
                    >
                        Excluir
                    </button>
                </div>
            </div>,
            {
                position: "top-center",
                autoClose: false,
                closeOnClick: false,
                draggable: false,
                closeButton: false,
                toastId: "delete-confirm"
            }
        );
    }, [checkPermission, deletePontoExtra, pontosExtras]);

    // Handle row click
    const handleRowClick = useCallback((row) => {
        if (!checkPermission(['VIEW_PONTO_EXTRA_DETAILS', 'EDIT_PONTO_EXTRA', 'ADMIN', 'GERENCIAR_PONTOS_EXTRAS'])) {
            toast.warning('Você não tem permissão para visualizar detalhes de pontos extras');
            return;
        }

        setSelectedPontoExtraId(row.id);
        setIsModalOpen(true);
    }, [checkPermission]);

    // Handle close modal
    const handleCloseModal = useCallback(() => {
        setIsModalOpen(false);
        setSelectedPontoExtraId(null);
    }, []);

    // Handle save ponto extra
    const handleSavePontoExtra = useCallback(() => {
        refetchPontosExtras();
        setIsModalOpen(false);
    }, [refetchPontosExtras]);

    // Define permission options with specific capabilities for each action
    const permissionOptions = {
        userCapabilities: capacidadesArray,
        isAdmin: isAdmin,
        requiredCapabilities: ['ADMIN', 'GERENCIAR_PONTOS_EXTRAS'],
        actionCapabilities: {
            edit: ['EDIT_PONTO_EXTRA', 'ADMIN', 'GERENCIAR_PONTOS_EXTRAS'],
            delete: ['DELETE_PONTO_EXTRA', 'ADMIN', 'GERENCIAR_PONTOS_EXTRAS'],
            status: ['UPDATE_STATUS', 'ADMIN', 'GERENCIAR_PONTOS_EXTRAS']
        }
    };

    // Debounced search
    const debouncedSearch = useDebounce((query) => {
        setSearchQuery(query);
    }, 300);

    const handleSearchChange = (e) => {
        debouncedSearch(e.target.value);
    };

    // Check if user has permission to create new ponto extra
    const canCreatePontoExtra = checkPermission(['CREATE_PONTO_EXTRA', 'ADMIN', 'GERENCIAR_PONTOS_EXTRAS']);

    return (
        <div className="flex flex-col items-center justify-center mt-4 my-4">
            <h2 className="text-2xl font-bold my-4">Pontos Extras</h2>

            <button
                onClick={handleNewPontoExtra}
                className="btn btn-primary mb-4 md:mb-0 bg-base-200 border-white hover:bg-white hover:border-base-200 hover:text-base-200"
                disabled={!canCreatePontoExtra}
            >
                <FaPlus className="mr-2" />
                Novo Ponto Extra
            </button>

            {/* Custom Filter Section */}
            <div className="w-full max-w-6xl px-4 mb-4">
                <div className="flex flex-wrap gap-4 items-center justify-center bg-base-200 p-4 rounded-lg">
                    {/* Search Input */}
                    <div className="form-control">
                        <input
                            type="text"
                            placeholder="Pesquisar..."
                            className="input input-bordered min-w-[200px] w-auto"
                            onChange={handleSearchChange}
                        />
                    </div>

                    {/* Status Checkbox */}
                    <div className="form-control">
                        <label className="label cursor-pointer gap-2">
                            <span className="label-text">Mostrar apenas ativos</span>
                            <input
                                type="checkbox"
                                className="checkbox checkbox-success"
                                checked={showOnlyActive}
                                onChange={() => setShowOnlyActive(!showOnlyActive)}
                            />
                        </label>
                    </div>
                </div>
            </div>

            {isLoading ? (
                <Loading />
            ) : (
                <div className="flex justify-center">
                    <div className="overflow-x-auto">
                        <DataTable
                            data={filteredPontosExtras}
                            columns={columns}
                            searchable={false}
                            onRowClick={handleRowClick}
                            emptyMessage="Nenhum ponto extra encontrado"
                            className="table-auto"
                            includeStatusColumn={true}
                            statusColumnOptions={{
                                handleActiveChange: handleActiveChange,
                                permissionOptions: permissionOptions
                            }}
                            includeActionsColumn={true}
                            actionsColumnOptions={{
                                handlers: {
                                    onEdit: handleEditPontoExtra,
                                    onDelete: handleDeleteClick
                                },
                                permissionOptions: permissionOptions,
                                options: {
                                    showEdit: true,
                                    showDelete: true,
                                    nameField: 'nome'
                                }
                            }}
                        />
                    </div>
                </div>
            )}

            {isModalOpen && (
                <PontoExtraModal
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    pontoExtraId={selectedPontoExtraId}
                    onSave={handleSavePontoExtra}
                />
            )}
        </div>
    );
}

