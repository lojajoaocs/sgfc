import React, { useState, useMemo, useCallback } from 'react';
import { FaPlus } from 'react-icons/fa';
import DataTable from '../../components/common/DataTable';
import Loading from '../../components/Loading';
import VendaCorporativaModal from '../../components/modal/VendaCorporativaModal';
import { useVendaCorporativa } from '../../hooks/useVendaCorporativa';
import { toast } from "react-toastify";
import { usePermissions } from '../../hooks/usePermissions';
import { useDebounce } from '../../hooks/useDebounce';

export default function VendaCorporativaPage() {
    const {
        vendasCorporativas,
        isLoading,
        deleteVendaCorporativa,
        refetchVendasCorporativas,
        updateVendaCorporativa
    } = useVendaCorporativa();

    const { checkPermission, capacidadesArray } = usePermissions();

    // State for UI controls
    const [searchQuery, setSearchQuery] = useState('');
    const [showOnlyActive, setShowOnlyActive] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedVendaCorporativaId, setSelectedVendaCorporativaId] = useState(null);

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
    const filteredVendasCorporativas = useMemo(() => {
        if (!vendasCorporativas) return [];

        return vendasCorporativas.filter(vendaCorporativa => {
            // Filter by active status
            if (showOnlyActive && !vendaCorporativa.ativo) {
                return false;
            }

            // Filter by search query
            if (searchQuery) {
                const nameMatch = vendaCorporativa.nome &&
                    vendaCorporativa.nome.toLowerCase().includes(searchQuery.toLowerCase());
                const lojaMatch = vendaCorporativa.loja?.nome &&
                    vendaCorporativa.loja.nome.toLowerCase().includes(searchQuery.toLowerCase());

                return nameMatch || lojaMatch;
            }

            return true;
        });
    }, [vendasCorporativas, searchQuery, showOnlyActive]);

    // Handle active status change
    const handleActiveChange = useCallback(async (id, ativo) => {
        // Expanded permission check to include more roles
        if (!checkPermission(['UPDATE_STATUS', 'ADMIN', 'GERENCIAR_VENDAS_CORPORATIVAS'])) {
            toast.warning('Você não tem permissão para alterar o status');
            return;
        }

        try {
            await updateVendaCorporativa({
                id,
                ativo: !ativo
            });
            toast.success('Status atualizado com sucesso');
        } catch (error) {
            console.error('Failed to update status:', error);
            toast.error('Falha ao atualizar status');
        }
    }, [checkPermission, updateVendaCorporativa]);

    // Handle edit venda corporativa
    const handleEditVendaCorporativa = useCallback((id) => {
        // Expanded permission check to include more roles
        if (!checkPermission(['EDIT_VENDA_CORPORATIVA', 'ADMIN', 'GERENCIAR_VENDAS_CORPORATIVAS'])) {
            toast.warning('Você não tem permissão para editar vendas corporativas');
            return;
        }

        setSelectedVendaCorporativaId(id);
        setIsModalOpen(true);
    }, [checkPermission]);

    // Handle new venda corporativa
    const handleNewVendaCorporativa = useCallback(() => {
        // Expanded permission check to include more roles
        if (!checkPermission(['CREATE_VENDA_CORPORATIVA', 'ADMIN', 'GERENCIAR_VENDAS_CORPORATIVAS'])) {
            toast.warning('Você não tem permissão para criar vendas corporativas');
            return;
        }

        setSelectedVendaCorporativaId(null);
        setIsModalOpen(true);
    }, [checkPermission]);

    // Handle delete venda corporativa with toast confirmation
    // Handle delete venda corporativa with toast confirmation
    const handleDeleteClick = useCallback((id) => {
        // Expanded permission check to include more roles
        if (!checkPermission(['DELETE_VENDA_CORPORATIVA', 'ADMIN', 'GERENCIAR_VENDAS_CORPORATIVAS'])) {
            toast.warning('Você não tem permissão para excluir vendas corporativas');
            return;
        }

        // Find the venda corporativa by id to get its name
        const vendaCorporativa = vendasCorporativas.find(vc => vc.id === id);
        const nome = vendaCorporativa ? vendaCorporativa.nome : 'esta venda corporativa';

        toast.info(
            <div>
                <p className="mb-2">Tem certeza que deseja excluir a venda corporativa "{nome}"?</p>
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
                                await deleteVendaCorporativa(id);
                                toast.success('Venda corporativa excluída com sucesso');
                            } catch (error) {
                                console.error('Failed to delete venda corporativa:', error);
                                toast.error('Falha ao excluir venda corporativa');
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
    }, [checkPermission, deleteVendaCorporativa, vendasCorporativas]);


    // Handle row click
    const handleRowClick = useCallback((row) => {
        // Expanded permission check to include more roles
        if (!checkPermission(['VIEW_VENDA_CORPORATIVA_DETAILS', 'EDIT_VENDA_CORPORATIVA', 'ADMIN', 'GERENCIAR_VENDAS_CORPORATIVAS'])) {
            toast.warning('Você não tem permissão para visualizar detalhes de vendas corporativas');
            return;
        }

        setSelectedVendaCorporativaId(row.id);
        setIsModalOpen(true);
    }, [checkPermission]);

    // Handle close modal
    const handleCloseModal = useCallback(() => {
        setIsModalOpen(false);
        setSelectedVendaCorporativaId(null);
    }, []);

    // Handle save venda corporativa
    const handleSaveVendaCorporativa = useCallback(() => {
        refetchVendasCorporativas();
        setIsModalOpen(false);
    }, [refetchVendasCorporativas]);

    // Define permission options with specific capabilities for each action
    // Updated to include more roles and make it less restrictive
    const permissionOptions = {
        userCapabilities: capacidadesArray || [],
        requiredCapabilities: ['ADMIN', 'GERENCIAR_VENDAS_CORPORATIVAS'],
        actionCapabilities: {
            edit: ['EDIT_VENDA_CORPORATIVA', 'ADMIN', 'GERENCIAR_VENDAS_CORPORATIVAS'],
            delete: ['DELETE_VENDA_CORPORATIVA', 'ADMIN', 'GERENCIAR_VENDAS_CORPORATIVAS'],
            status: ['UPDATE_STATUS', 'ADMIN', 'GERENCIAR_VENDAS_CORPORATIVAS']
        }
    };

    // Debounced search
    const debouncedSearch = useDebounce((query) => {
        setSearchQuery(query);
    }, 300);

    const handleSearchChange = (e) => {
        debouncedSearch(e.target.value);
    };

    // Check if user has permission to create new venda corporativa
    // Expanded permission check to include more roles
    const canCreateVendaCorporativa = checkPermission(['CREATE_VENDA_CORPORATIVA', 'ADMIN', 'GERENCIAR_VENDAS_CORPORATIVAS']);

    return (
        <div className="flex flex-col items-center justify-center mt-4 my-4">
            <h2 className="text-2xl font-bold my-4">Vendas Corporativas</h2>

            <button
                onClick={handleNewVendaCorporativa}
                className="btn btn-primary mb-4 md:mb-0 bg-base-200 border-white hover:bg-white hover:border-base-200 hover:text-base-200"
                disabled={!canCreateVendaCorporativa}
            >
                <FaPlus className="mr-2" />
                Nova Venda Corporativa
            </button>

            {/* Custom Filter Section - Styled like FuncaoPage */}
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
                            <span className="label-text">Mostrar apenas ativas</span>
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
                            data={filteredVendasCorporativas}
                            columns={columns}
                            searchable={false}
                            onRowClick={handleRowClick}
                            emptyMessage="Nenhuma venda corporativa encontrada"
                            className="table-auto"
                            // Use the enhanced permission options like in FuncaoPage
                            includeStatusColumn={true}
                            statusColumnOptions={{
                                handleActiveChange: handleActiveChange,
                                permissionOptions: permissionOptions
                            }}
                            includeActionsColumn={true}
                            actionsColumnOptions={{
                                handlers: {
                                    onEdit: handleEditVendaCorporativa,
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
                <VendaCorporativaModal
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    vendaCorporativaId={selectedVendaCorporativaId}
                    onSave={handleSaveVendaCorporativa}
                />
            )}
        </div>
    );
}

