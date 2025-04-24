import React, { useState, useMemo, useCallback } from 'react';
import { FaInfoCircle, FaEye, FaEyeSlash, FaStore, FaSearch } from 'react-icons/fa';
import EnhancedDataTable from '../../components/common/EnhancedDataTable';
import VendaCorporativaModal from '../../components/modal/VendaCorporativaModal';
import { useVendaCorporativa } from '../../hooks/useVendaCorporativa';
import { toast } from "react-toastify";
import { usePermissions } from '../../hooks/usePermissions';
import { useLojas } from '../../hooks/useLojas';
import { confirmToastObject } from '../../utils/toastObject';

export default function VendaCorporativaPage() {
    const {
        vendasCorporativas,
        isLoading,
        deleteVendaCorporativa,
        refetchVendasCorporativas,
        updateVendaCorporativa,
        isUpdating,
        isDeleting
    } = useVendaCorporativa();

    const { checkPermission } = usePermissions();
    const { lojas } = useLojas();

    // State for UI controls
    const [searchQuery, setSearchQuery] = useState('');
    const [showOnlyActive, setShowOnlyActive] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedVendaCorporativa, setSelectedVendaCorporativa] = useState(null);
    const [selectedLoja, setSelectedLoja] = useState('');
    const [expandedRowId, setExpandedRowId] = useState(null);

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

    // Handle toggle active status
    const handleToggleActive = useCallback(async (vendaCorporativa) => {
        if (!canToggleActive) {
            toast.warning('Você não tem permissão para alterar o status');
            return;
        }

        try {
            await updateVendaCorporativa({
                id: vendaCorporativa.id,
                ativo: !vendaCorporativa.ativo
            });
            toast.success(`Venda corporativa ${!vendaCorporativa.ativo ? 'ativada' : 'desativada'} com sucesso`);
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

        setSelectedVendaCorporativa(vendaCorporativa);
        setIsModalOpen(true);
    }, [canEdit]);

    // Handle new venda corporativa
    const handleNewVendaCorporativa = useCallback(() => {
        if (!canCreate) {
            toast.warning('Você não tem permissão para criar vendas corporativas');
            return;
        }

        setSelectedVendaCorporativa(null);
        setIsModalOpen(true);
    }, [canCreate]);

    // Confirm delete function using toast
    const confirmDelete = useCallback(async (id) => {
        try {
            await deleteVendaCorporativa(id);
            toast.success('Venda corporativa excluída com sucesso');
            refetchVendasCorporativas();
        } catch (error) {
            console.error('Failed to delete venda corporativa:', error);
            toast.error('Falha ao excluir venda corporativa');
        }
    }, [deleteVendaCorporativa, refetchVendasCorporativas]);

    // Handle delete with toast confirmation
    const handleDeleteVendaCorporativa = useCallback((vendaCorporativa) => {
        if (!canDelete) {
            toast.warning('Você não tem permissão para excluir vendas corporativas');
            return;
        }

        // Use toast for confirmation instead of modal
        toast.warn(
            <div>
                <p>Tem certeza que deseja excluir a venda corporativa "{vendaCorporativa.nome}"?</p>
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
                            confirmDelete(vendaCorporativa.id); // Then call the delete function
                        }}
                    >
                        Excluir
                    </button>
                </div>
            </div>,
            confirmToastObject
        );
    }, [canDelete, confirmDelete]);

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
        setSelectedVendaCorporativa(null);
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
        }
    ], []);

    // Define expandable row configuration
    const expandableConfig = useMemo(() => ({
        isRowExpanded: (row) => row.id === expandedRowId,
        onRowClick: handleRowClick,
        renderExpandedContent: (vendaCorporativa) => (
            <div className="bg-base-200/30 p-4 rounded-md">
                <h5 className="font-medium text-base-content mb-2 flex items-center">
                    <FaInfoCircle className="mr-2 text-primary" /> Detalhes da Venda Corporativa
                </h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <p className="text-[12px]"><span className="font-medium">Nome:</span> {vendaCorporativa.nome}</p>
                        <p className="text-[12px]"><span className="font-medium">Loja:</span> {vendaCorporativa.loja?.nome || 'N/A'}</p>
                        <p className="text-[12px]"><span className="font-medium">Status:</span> {vendaCorporativa.ativo ? 'Ativo' : 'Inativo'}</p>
                    </div>
                    <div>
                        <p className="text-[12px]"><span className="font-medium">Data de Criação:</span> {vendaCorporativa.createdAt ? new Date(vendaCorporativa.createdAt).toLocaleDateString('pt-BR') : 'N/A'}</p>
                        <p className="text-[12px]"><span className="font-medium">Última Atualização:</span> {vendaCorporativa.updatedAt ? new Date(vendaCorporativa.updatedAt).toLocaleDateString('pt-BR') : 'N/A'}</p>
                    </div>
                </div>
            </div>
        )
    }), [expandedRowId, handleRowClick]);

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
                    placeholder="Buscar vendas corporativas..."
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

    return (
        <>
            <div className="flex justify-center px-2">
                <div className="overflow-hidden">
                    <EnhancedDataTable
                        data={filteredVendasCorporativas}
                        columns={columns}
                        isLoading={isLoading}
                        title="Vendas Corporativas"
                        titleIcon={<FaStore size={24} />}
                        subtitle="Gerencie as vendas corporativas do sistema"
                        emptyMessage="Nenhuma venda corporativa encontrada. Crie uma nova venda corporativa para começar."
                        onRowClick={handleRowClick}
                        showActiveFilter={false}
                        canCreate={canCreate}
                        onCreateClick={handleNewVendaCorporativa}
                        createButtonLabel="Nova Venda Corporativa"
                        searchPlaceholder="Buscar vendas corporativas..."
                        containerWidth="max-w-5xl"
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
                            onDelete: handleDeleteVendaCorporativa,
                            isDeleting,
                            deleteLabel: 'Excluir'
                        }}
                    />
                </div>
            </div>

            {/* Modal for creating/editing vendas corporativas */}
            {isModalOpen && (
                <VendaCorporativaModal
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    vendaCorporativa={selectedVendaCorporativa}
                    onSave={handleCloseModal}
                />
            )}
        </>
    );
}
