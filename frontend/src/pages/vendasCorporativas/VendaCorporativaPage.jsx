import React, { useState, useMemo, useCallback } from 'react';
import { FaInfoCircle, FaEye, FaEyeSlash, FaStore } from 'react-icons/fa';
import EnhancedDataTable from '../../components/common/EnhancedDataTable';
import VendaCorporativaModal from '../../components/modal/VendaCorporativaModal';
import ConfirmationModal from '../../components/modal/ConfirmationModal';
import { useVendaCorporativa } from '../../hooks/useVendaCorporativa';
import { toast } from "react-toastify";
import { usePermissions } from '../../hooks/usePermissions';
import { useLojas } from '../../hooks/useLojas';

export default function VendaCorporativaPage() {
    const {
        vendasCorporativas,
        isLoading,
        deleteVendaCorporativa,
        refetchVendasCorporativas,
        updateVendaCorporativa
    } = useVendaCorporativa();

    const { checkPermission } = usePermissions();
    const { lojas } = useLojas();

    // State for UI controls
    const [searchQuery, setSearchQuery] = useState('');
    const [showOnlyActive, setShowOnlyActive] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedVendaCorporativaId, setSelectedVendaCorporativaId] = useState(null);
    const [selectedLoja, setSelectedLoja] = useState('');
    const [expandedRowId, setExpandedRowId] = useState(null);

    // State for confirmation modal
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [deleteItem, setDeleteItem] = useState(null);

    // Check permissions
    const canCreate = useMemo(() =>
        checkPermission(['CREATE_VENDA_CORPORATIVA', 'ADMIN', 'GERENCIAR_VENDAS_CORPORATIVAS']),
        [checkPermission]
    );

    const canEdit = useMemo(() =>
        checkPermission(['EDIT_VENDA_CORPORATIVA', 'ADMIN', 'GERENCIAR_VENDAS_CORPORATIVAS']),
        [checkPermission]
    );

    const canDelete = useMemo(() =>
        checkPermission(['DELETE_VENDA_CORPORATIVA', 'ADMIN', 'GERENCIAR_VENDAS_CORPORATIVAS']),
        [checkPermission]
    );

    const canToggleActive = useMemo(() =>
        checkPermission(['UPDATE_STATUS', 'ADMIN', 'GERENCIAR_VENDAS_CORPORATIVAS']),
        [checkPermission]
    );

    // Filter the data with useMemo
    const filteredVendasCorporativas = useMemo(() => {
        if (!vendasCorporativas) return [];

        return vendasCorporativas.filter(vendaCorporativa => {
            // Filter by active status
            const matchesActive = !showOnlyActive || vendaCorporativa.ativo;

            // Filter by search query
            const matchesSearch = !searchQuery ||
                vendaCorporativa.nome?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                vendaCorporativa.loja?.nome?.toLowerCase().includes(searchQuery.toLowerCase());

            // Filter by selected loja
            const matchesLoja = !selectedLoja || vendaCorporativa.loja_id === selectedLoja;

            return matchesActive && matchesSearch && matchesLoja;
        });
    }, [vendasCorporativas, searchQuery, showOnlyActive, selectedLoja]);

    // Handle active status change
    const handleActiveChange = useCallback(async (vendaCorporativa) => {
        if (!canToggleActive) {
            toast.warning('Você não tem permissão para alterar o status');
            return;
        }

        try {
            await updateVendaCorporativa({
                id: vendaCorporativa.id,
                ativo: !vendaCorporativa.ativo
            });
            toast.success('Status atualizado com sucesso');
            refetchVendasCorporativas();
        } catch (error) {
            console.error('Failed to update status:', error);
            toast.error('Falha ao atualizar status');
        }
    }, [canToggleActive, updateVendaCorporativa, refetchVendasCorporativas]);

    // Handle edit venda corporativa
    const handleEditClick = useCallback((vendaCorporativa) => {
        if (!canEdit) {
            toast.warning('Você não tem permissão para editar vendas corporativas');
            return;
        }

        setSelectedVendaCorporativaId(vendaCorporativa.id);
        setIsModalOpen(true);
    }, [canEdit]);

    // Handle new venda corporativa
    const handleNewVendaCorporativa = useCallback(() => {
        if (!canCreate) {
            toast.warning('Você não tem permissão para criar vendas corporativas');
            return;
        }

        setSelectedVendaCorporativaId(null);
        setIsModalOpen(true);
    }, [canCreate]);

    // Handle delete click to open confirmation modal
    const handleDeleteClick = useCallback((vendaCorporativa) => {
        if (!canDelete) {
            toast.warning('Você não tem permissão para excluir vendas corporativas');
            return;
        }

        setDeleteItem(vendaCorporativa);
        setIsConfirmModalOpen(true);
    }, [canDelete]);

    // Handle confirmed deletion
    const handleConfirmDelete = useCallback(async () => {
        if (!deleteItem) return;

        try {
            await deleteVendaCorporativa(deleteItem.id);
            toast.success('Venda corporativa excluída com sucesso');
            setIsConfirmModalOpen(false);
            setDeleteItem(null);
        } catch (error) {
            console.error('Failed to delete venda corporativa:', error);
            toast.error('Falha ao excluir venda corporativa');
        }
    }, [deleteItem, deleteVendaCorporativa]);

    // Handle row click to expand/collapse details
    const handleRowClick = useCallback((vendaCorporativa) => {
        if (!checkPermission(['VIEW_VENDA_CORPORATIVA_DETAILS', 'EDIT_VENDA_CORPORATIVA', 'ADMIN', 'GERENCIAR_VENDAS_CORPORATIVAS'])) {
            toast.warning('Você não tem permissão para visualizar detalhes de vendas corporativas');
            return;
        }

        setExpandedRowId(expandedRowId === vendaCorporativa.id ? null : vendaCorporativa.id);
    }, [expandedRowId, checkPermission]);

    // Handle close modal
    const handleCloseModal = useCallback(() => {
        setIsModalOpen(false);
        setSelectedVendaCorporativaId(null);
        refetchVendasCorporativas();
    }, [refetchVendasCorporativas]);

    // Define columns for the data table
    const columns = useMemo(() => [
        {
            header: 'Nome',
            accessor: 'nome',
            className: 'w-1/3',
            render: (vendaCorporativa) => (
                <div className="font-medium text-primary">
                    {vendaCorporativa.nome}
                    {!vendaCorporativa.ativo && (
                        <span className="ml-2 badge badge-sm badge-ghost">Inativo</span>
                    )}
                </div>
            )
        },
        {
            header: 'Loja',
            accessor: 'loja.nome',
            className: 'w-1/3',
            render: (vendaCorporativa) => (
                <div className="flex items-center">
                    <FaStore className="text-secondary mr-1" size={12} />
                    <span>{vendaCorporativa.loja?.nome || 'N/A'}</span>
                </div>
            )
        },
        {
            header: 'Ações',
            className: 'w-1/3 text-right',
            render: (vendaCorporativa) => (
                <div className="flex justify-end gap-1">
                    {canToggleActive && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                handleActiveChange(vendaCorporativa);
                            }}
                            className={`btn btn-xs ${vendaCorporativa.ativo ? 'btn-warning' : 'btn-success'}`}
                            title={vendaCorporativa.ativo ? 'Desativar' : 'Ativar'}
                        >
                            {vendaCorporativa.ativo ? <FaEyeSlash size={12} /> : <FaEye size={12} />}
                        </button>
                    )}
                    {canEdit && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                handleEditClick(vendaCorporativa);
                            }}
                            className="btn btn-xs btn-primary"
                            title="Editar"
                        >
                            Editar
                        </button>
                    )}
                    {canDelete && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteClick(vendaCorporativa);
                            }}
                            className="btn btn-xs btn-error"
                            title="Excluir"
                        >
                            Excluir
                        </button>
                    )}
                </div>
            )
        }
    ], [canEdit, canDelete, canToggleActive, handleEditClick, handleDeleteClick, handleActiveChange]);

    // Define expandable row configuration
    const expandableConfig = useMemo(() => ({
        isRowExpanded: (row) => row.id === expandedRowId,
        onRowClick: handleRowClick,
        renderExpandedContent: (vendaCorporativa) => (
            <div className="bg-base-200/30 p-4 rounded-md">
                <h4 className="font-medium text-base-content mb-2 flex items-center">
                    <FaInfoCircle className="mr-2 text-primary" /> Detalhes da Venda Corporativa
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <p className="text-sm"><span className="font-medium">ID:</span> {vendaCorporativa.id}</p>
                        <p className="text-sm"><span className="font-medium">Nome:</span> {vendaCorporativa.nome}</p>
                        <p className="text-sm"><span className="font-medium">Loja:</span> {vendaCorporativa.loja?.nome || 'N/A'}</p>
                        <p className="text-sm"><span className="font-medium">Status:</span> {vendaCorporativa.ativo ? 'Ativo' : 'Inativo'}</p>
                    </div>
                    <div>
                        <p className="text-sm"><span className="font-medium">Data de Criação:</span> {vendaCorporativa.createdAt ? new Date(vendaCorporativa.createdAt).toLocaleDateString('pt-BR') : 'N/A'}</p>
                        <p className="text-sm"><span className="font-medium">Última Atualização:</span> {vendaCorporativa.updatedAt ? new Date(vendaCorporativa.updatedAt).toLocaleDateString('pt-BR') : 'N/A'}</p>
                    </div>
                </div>
            </div>
        )
    }), [expandedRowId, handleRowClick]);

    return (
        <>
            <div className="flex justify-center">
                <div className="overflow-x-auto">

                    <EnhancedDataTable
                        data={filteredVendasCorporativas}
                        columns={columns}
                        isLoading={isLoading}
                        title="Vendas Corporativas"
                        subtitle="Gerencie as vendas corporativas do sistema"
                        emptyMessage="Nenhuma venda corporativa encontrada. Crie uma nova venda corporativa para começar."
                        onSearch={setSearchQuery}
                        showActiveFilter={true}
                        activeFilterValue={showOnlyActive}
                        onActiveFilterChange={setShowOnlyActive}
                        lojaFilterOptions={lojas}
                        lojaFilterValue={selectedLoja}
                        onLojaFilterChange={setSelectedLoja}
                        canCreate={canCreate}
                        onCreateClick={handleNewVendaCorporativa}
                        createButtonLabel="Nova Venda Corporativa"
                        expandableConfig={expandableConfig}
                        searchPlaceholder="Buscar vendas corporativas..."
                    />
                </div>
            </div>

            {/* Modal for creating/editing vendas corporativas */}
            {isModalOpen && (
                <VendaCorporativaModal
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    vendaCorporativaId={selectedVendaCorporativaId}
                    onSave={handleCloseModal}
                />
            )}

            {/* Confirmation modal for deletion */}
            {isConfirmModalOpen && (
                <ConfirmationModal
                    isOpen={isConfirmModalOpen}
                    onClose={() => setIsConfirmModalOpen(false)}
                    onConfirm={handleConfirmDelete}
                    title="Confirmar Exclusão"
                    message={`Tem certeza que deseja excluir a venda corporativa "${deleteItem?.nome}"? Esta ação não pode ser desfeita.`}
                    confirmButtonText="Excluir"
                    confirmButtonClass="btn-error"
                />
            )}
        </>
    );
}
