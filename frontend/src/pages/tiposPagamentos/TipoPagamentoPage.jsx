import React, { useState, useMemo, useCallback } from 'react';
import { toast } from 'react-toastify';
import { FaPlus } from 'react-icons/fa';
import DataTable from '../../components/common/DataTable';
import TipoPagamentoModal from '../../components/modal/TipoPagamentoModal';
import ConfirmationModal from '../../components/modal/ConfirmationModal';
import { useTipoPagamento } from '../../hooks/useTipoPagamento';
import { useDebounce } from '../../hooks/useDebounce';
import { usePermissions } from '../../hooks/usePermissions';

export default function TipoPagamentoPage() {
    // Use the hook directly
    const {
        tiposPagamento,
        isLoadingTipos,
        updateTipoPagamentoStatus,
        deleteTipoPagamento,
        refetchTipos,
        isUpdatingStatus,
        isDeleting
    } = useTipoPagamento();

    const { isAdmin, capacidadesArray } = usePermissions();

    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentTipoPagamento, setCurrentTipoPagamento] = useState(null);

    // Add filter state
    const [showOnlyActive, setShowOnlyActive] = useState(false);

    // State for confirmation modal
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [deleteItem, setDeleteItem] = useState(null);

    // Enhanced checkPermission function that accepts specific capabilities
    const checkSpecificPermission = useCallback((requiredCapabilities = ['GERENCIAR_FINANCEIRO']) => {
        if (isAdmin) return true; // Admin always has all permissions

        // Check if user has any of the required capabilities
        return requiredCapabilities.some(cap => capacidadesArray?.includes(cap));
    }, [isAdmin, capacidadesArray]);

    // Filtered data using useMemo
    const filteredTiposPagamento = useMemo(() => {
        if (!tiposPagamento || !Array.isArray(tiposPagamento)) return [];

        let result = [...tiposPagamento];

        // Filter by active status if checkbox is checked
        if (showOnlyActive) {
            result = result.filter(tipo => tipo.ativo);
        }

        // Filter by search term
        if (searchTerm) {
            result = result.filter(tipo =>
                tipo.descricao?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                tipo.tipo?.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        return result;
    }, [tiposPagamento, searchTerm, showOnlyActive]);

    const debouncedSearch = useDebounce((term) => {
        setSearchTerm(term);
    }, 300);

    const handleSearchChange = useCallback((e) => {
        const term = e.target.value;
        debouncedSearch(term);
    }, [debouncedSearch]);

    // Handler for row click (double-click to edit)
    const handleRowClick = useCallback((row) => {
        // Check if user has permission to edit
        if (!checkSpecificPermission(['ADMIN', 'GERENCIAR_FINANCEIRO'])) {
            toast.warning('Você não tem permissão para editar tipos de pagamento');
            return;
        }

        // Set the current tipo and open the modal
        setCurrentTipoPagamento(row);
        setIsModalOpen(true);
    }, [checkSpecificPermission]);

    const handleOpenModal = useCallback((id = null) => {
        if (id) {
            const tipoPagamento = tiposPagamento?.find(tipo => tipo.id === id);
            setCurrentTipoPagamento(tipoPagamento);
        } else {
            setCurrentTipoPagamento(null);
        }
        setIsModalOpen(true);
    }, [tiposPagamento]);

    const handleCloseModal = useCallback((shouldRefresh = false) => {
        setIsModalOpen(false);
        setCurrentTipoPagamento(null);
        if (shouldRefresh) {
            refetchTipos();
        }
    }, [refetchTipos]);

    const handleStatusChange = useCallback(async (id, currentStatus) => {
        try {
          await updateTipoPagamentoStatus({ id, ativo: !currentStatus });
          toast.success(`Tipo de pagamento ${currentStatus ? 'desativado' : 'ativado'} com sucesso`);
        } catch (error) {
          console.error('Error updating status:', error);
          toast.error('Erro ao atualizar status do tipo de pagamento');
        }
      }, [updateTipoPagamentoStatus]);

    // Updated to use confirmation modal
    const handleDeleteClick = useCallback((id, descricao) => {
        setDeleteItem({ id, descricao });
        setIsConfirmModalOpen(true);
    }, []);

    const handleConfirmDelete = useCallback(async () => {
        if (!deleteItem) return;

        try {
            await deleteTipoPagamento(deleteItem.id);
            toast.success('Tipo de pagamento excluído com sucesso');
        } catch (error) {
            console.error('Error deleting tipo pagamento:', error);
            toast.error('Erro ao excluir tipo de pagamento');
        } finally {
            setIsConfirmModalOpen(false);
            setDeleteItem(null);
        }
    }, [deleteItem, deleteTipoPagamento]);

    const handleCancelDelete = useCallback(() => {
        setIsConfirmModalOpen(false);
        setDeleteItem(null);
    }, []);

    const permissionOptions = useMemo(() => ({
        isAdmin,
        userCapabilities: capacidadesArray || [],
        requiredCapabilities: ['ADMIN', 'GERENCIAR_FINANCEIRO'],
        actionCapabilities: {
            edit: ['ADMIN', 'GERENCIAR_FINANCEIRO'],
            delete: ['ADMIN', 'GERENCIAR_FINANCEIRO'],
            status: ['ADMIN', 'GERENCIAR_FINANCEIRO']
        }
    }), [isAdmin, capacidadesArray]);

    const columns = useMemo(() => {
        // Safety check to ensure handlers are defined
        if (!handleStatusChange || !handleOpenModal || !handleDeleteClick) {
            return [];
        }

        return [
            {
                header: 'Descrição',
                accessor: 'descricao',
                className: 'min-w-[200px]'
            },
            {
                header: 'Tipo',
                accessor: 'tipo',
                className: 'min-w-[150px]',
                render: (row) => row.tipo?.replace('_', ' ') || 'N/A'
            }
            // Status and actions columns will be added by DataTable
        ];
    }, [handleStatusChange, handleOpenModal, handleDeleteClick]);

    // Check if user has permission to create new tipos
    const canCreateTipo = checkSpecificPermission(['ADMIN', 'GERENCIAR_FINANCEIRO']);

    return (
        <div className="flex flex-col items-center justify-center mt-4 my-4">
            <h2 className="text-2xl font-bold my-4">Tipos de Pagamento</h2>

            <button
                className="btn btn-primary mb-4 md:mb-0 bg-base-200 border-white hover:bg-white hover:border-base-200 hover:text-base-200"
                onClick={() => handleOpenModal()}
                disabled={!canCreateTipo}
            >
                <FaPlus className="mr-2" /> Novo Tipo de Pagamento
            </button>

            {/* Custom Filter Section */}
            <div className="w-full max-w-6xl px-4 mb-4">
                <div className="flex flex-wrap gap-4 items-center justify-center bg-base-200 p-4 rounded-lg">
                    {/* Search by Name */}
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

            <div className="flex justify-center">
                <div className="overflow-x-auto">
                    <DataTable
                        data={filteredTiposPagamento}
                        columns={columns}
                        isLoading={isLoadingTipos}
                        emptyMessage="Nenhum tipo de pagamento encontrado"
                        searchable={false} // We're handling search manually
                        onRowClick={handleRowClick} // Add row click handler for double-click to edit

                        // Add status and actions columns
                        includeStatusColumn={true}
                        statusColumnOptions={{
                            handleActiveChange: handleStatusChange,
                            permissionOptions,
                            isLoading: isUpdatingStatus
                        }}

                        includeActionsColumn={true}
                        actionsColumnOptions={{
                            handlers: {
                                onEdit: handleOpenModal,
                                onDelete: handleDeleteClick
                            },
                            permissionOptions,
                            options: {
                                showEdit: true,
                                showDelete: true,
                                nameField: 'descricao'
                            },
                            isLoading: {
                                isDeleting
                            }
                        }}
                    />
                </div>
            </div>

            {isModalOpen && (
                <TipoPagamentoModal
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    tipoPagamento={currentTipoPagamento}
                />
            )}

            {/* Confirmation Modal */}
            <ConfirmationModal
                isOpen={isConfirmModalOpen}
                onClose={handleCancelDelete}
                onConfirm={handleConfirmDelete}
                title="Excluir Tipo de Pagamento"
                message={`Tem certeza que deseja excluir o tipo de pagamento "${deleteItem?.descricao}"?`}
                cancelText="Cancelar"
                confirmText={isDeleting ? "Excluindo..." : "Excluir"}
                confirmButtonClass="btn-error"
                isLoading={isDeleting}
                disabled={isDeleting}
            />
        </div>
    );
}

