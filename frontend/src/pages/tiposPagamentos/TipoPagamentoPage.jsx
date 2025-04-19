import React, { useState, useMemo, useCallback } from 'react';
import { toast } from 'react-toastify';
import { FaInfoCircle, FaTag, FaSearch } from 'react-icons/fa';
import EnhancedDataTable from '../../components/common/EnhancedDataTable';
import TipoPagamentoModal from '../../components/modal/TipoPagamentoModal';
import { useTipoPagamento } from '../../hooks/useTipoPagamento';
import { useCategoriaPagamento } from '../../hooks/useCategoriaPagamento';
import { usePermissions } from '../../hooks/usePermissions';
import { confirmToastObject } from '../../utils/toastObject';

export default function TipoPagamentoPage() {
    // Use the hooks
    const {
        tiposPagamento,
        isLoading,
        error,
        showActive,
        setSearchQuery,
        setShowActive,
        updateTipoPagamentoStatus,
        deleteTipoPagamento,
        refetchTiposPagamento,
        isUpdating,
        isDeleting
    } = useTipoPagamento();

    const { categoriasPagamento, isLoading: isLoadingCategorias } = useCategoriaPagamento();

    // Use the usePermissions hook
    const { checkPermission } = usePermissions();

    // State for UI controls
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedTipoPagamentoId, setSelectedTipoPagamentoId] = useState(null);
    const [expandedRowId, setExpandedRowId] = useState(null);
    const [selectedCategoriaPagamento, setSelectedCategoriaPagamento] = useState('');

    // Check permissions
    const canCreate = useMemo(() =>
        checkPermission(['ADMIN', 'GERENCIAR_PAGAMENTOS']),
        [checkPermission]
    );

    const canEdit = useMemo(() =>
        checkPermission(['ADMIN', 'GERENCIAR_PAGAMENTOS']),
        [checkPermission]
    );

    const canDelete = useMemo(() =>
        checkPermission(['ADMIN', 'GERENCIAR_PAGAMENTOS']),
        [checkPermission]
    );

    const canToggleActive = useMemo(() =>
        checkPermission(['ADMIN', 'GERENCIAR_PAGAMENTOS']),
        [checkPermission]
    );

    // Show error toast if fetch fails
    if (error) {
        toast.error('Falha ao carregar tipos de pagamento');
    }

    // Get the selected tipo pagamento object
    const selectedTipoPagamento = useMemo(() => {
        if (!selectedTipoPagamentoId) return null;
        return tiposPagamento?.find(tipo => tipo.id === selectedTipoPagamentoId) || null;
    }, [selectedTipoPagamentoId, tiposPagamento]);

    // Filter tipos pagamento by categoria
    const filteredTiposPagamento = useMemo(() => {
        if (!tiposPagamento) return [];

        return tiposPagamento.filter(tipoPagamento => {
            // Filter by active status
            const matchesActive = !showActive || tipoPagamento.ativo;

            // Filter by selected categoria pagamento
            const matchesCategoria = !selectedCategoriaPagamento ||
                tipoPagamento.categoriasPagamentos?.some(cat => cat.id === selectedCategoriaPagamento);

            return matchesActive && matchesCategoria;
        });
    }, [tiposPagamento, showActive, selectedCategoriaPagamento]);

    const handleActiveChange = useCallback(async (tipoPagamento) => {
        if (!canToggleActive) {
            toast.warning('Você não tem permissão para alterar o status');
            return;
        }

        try {
            await updateTipoPagamentoStatus({
                id: tipoPagamento.id,
                ativo: !tipoPagamento.ativo
            });
            toast.success('Status atualizado com sucesso');
            refetchTiposPagamento();
        } catch (error) {
            console.error('Failed to update status:', error);
            toast.error('Falha ao atualizar status');
        }
    }, [canToggleActive, updateTipoPagamentoStatus, refetchTiposPagamento]);

    // Confirm delete function
    const confirmDelete = useCallback(async (id) => {
        try {
            await deleteTipoPagamento(id);
            toast.success('Tipo de pagamento excluído com sucesso');
            refetchTiposPagamento();
        } catch (error) {
            console.error('Failed to delete tipo pagamento:', error);
            toast.error('Falha ao excluir tipo de pagamento');
        }
    }, [deleteTipoPagamento, refetchTiposPagamento]);

    const handleDeleteTipoPagamento = useCallback((tipoPagamento) => {
        if (!canDelete) {
            toast.warning('Você não tem permissão para excluir tipos de pagamento');
            return;
        }

        // Use toast for confirmation instead of modal
        toast.warn(
            <div>
                <p>Tem certeza que deseja excluir o tipo de pagamento "{tipoPagamento.descricao}"?</p>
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
                        onClick={() => confirmDelete(tipoPagamento.id)}
                    >
                        Excluir
                    </button>
                </div>
            </div>,
            confirmToastObject
        );
    }, [canDelete, confirmDelete]);

    const handleAddClick = useCallback(() => {
        if (!canCreate) {
            toast.warning('Você não tem permissão para criar tipos de pagamento');
            return;
        }
        setSelectedTipoPagamentoId(null);
        setIsModalOpen(true);
    }, [canCreate]);

    const handleEditClick = useCallback((tipoPagamento) => {
        if (!canEdit) {
            toast.warning('Você não tem permissão para editar tipos de pagamento');
            return;
        }
        setSelectedTipoPagamentoId(tipoPagamento.id);
        setIsModalOpen(true);
    }, [canEdit]);

    const handleCloseModal = useCallback(() => {
        setIsModalOpen(false);
        setSelectedTipoPagamentoId(null);
    }, []);

    // Handle row click to expand/collapse details
    const handleRowClick = useCallback((tipoPagamento) => {
        setExpandedRowId(expandedRowId === tipoPagamento.id ? null : tipoPagamento.id);
    }, [expandedRowId]);

    // Format tipo field to be more readable
    const formatTipo = (tipo) => {
        if (!tipo) return 'N/A';

        // Convert SNAKE_CASE to Title Case with spaces
        return tipo
            .replace(/_/g, ' ')
            .toLowerCase()
            .replace(/\b\w/g, char => char.toUpperCase());
    };

    // Define columns for the data table
    const columns = useMemo(() => [
        {
            header: 'Descrição',
            accessor: 'descricao',
            className: 'min-w-[150px]', // Reduce minimum width
            render: (tipoPagamento) => (
                <div className="font-medium text-primary">
                    {tipoPagamento.descricao}
                    {!tipoPagamento.ativo && (
                        <span className="ml-2 badge badge-sm badge-ghost">Inativo</span>
                    )}
                </div>
            )
        },
        {
            header: 'Tipo',
            accessor: 'tipo',
            className: 'min-w-[100px]', // Reduce minimum width
            render: (tipoPagamento) => formatTipo(tipoPagamento.tipo)
        },
        {
            header: 'Categorias',
            accessor: 'categoriasPagamentos',
            className: 'min-w-[100px]', // Reduce minimum width
            render: (tipoPagamento) => (
                <div className="flex flex-col gap-1">
                    {tipoPagamento.categoriasPagamentos && tipoPagamento.categoriasPagamentos.length > 0 ? (
                        tipoPagamento.categoriasPagamentos.map(categoria => (
                            <div key={categoria.id} className="flex items-center">
                                <FaTag className="text-secondary mr-1" size={12} />
                                <span className="truncate">{categoria.nome}</span> {/* Add truncate for long text */}
                            </div>
                        ))
                    ) : (
                        <span className="text-gray-400">Sem categorias</span>
                    )}
                </div>
            )
        }
    ], []);

    // Define expandable row configuration
    const expandableConfig = useMemo(() => ({
        isRowExpanded: (row) => row.id === expandedRowId,
        onRowClick: handleRowClick,
        renderExpandedContent: (tipoPagamento) => (
            <div className="bg-base-200/30 p-4 rounded-md">
                <h4 className="font-medium text-base-content mb-2 flex items-center">
                    <FaInfoCircle className="mr-2 text-primary" /> Detalhes do Tipo de Pagamento
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <p className="text-sm"><span className="font-medium">ID:</span> {tipoPagamento.id}</p>
                        <p className="text-sm"><span className="font-medium">Descrição:</span> {tipoPagamento.descricao}</p>
                        <p className="text-sm"><span className="font-medium">Tipo:</span> {formatTipo(tipoPagamento.tipo)}</p>
                    </div>
                    <div>
                        <p className="text-sm"><span className="font-medium">Status:</span> {tipoPagamento.ativo ? 'Ativo' : 'Inativo'}</p>
                        <p className="text-sm"><span className="font-medium">Data de Criação:</span> {tipoPagamento.created_at ? new Date(tipoPagamento.created_at).toLocaleDateString('pt-BR') : 'N/A'}</p>
                        <p className="text-sm"><span className="font-medium">Última Atualização:</span> {tipoPagamento.updated_at ? new Date(tipoPagamento.updated_at).toLocaleDateString('pt-BR') : 'N/A'}</p>
                    </div>
                </div>

                {/* Categorias de Pagamento */}
                {tipoPagamento.categoriasPagamentos && tipoPagamento.categoriasPagamentos.length > 0 && (
                    <div className="mt-3">
                        <h5 className="font-medium text-sm mb-2">Categorias de Pagamento</h5>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {tipoPagamento.categoriasPagamentos.map(categoria => (
                                <div key={categoria.id} className="bg-base-200 p-2 rounded flex items-center">
                                    <FaTag className="text-secondary mr-2" size={12} />
                                    <div>
                                        <p className="text-sm font-medium">{categoria.nome}</p>
                                        <p className="text-xs text-gray-500">
                                            {categoria.ativo ? 'Ativo' : 'Inativo'} •
                                            Atualizado em: {new Date(categoria.updated_at).toLocaleDateString('pt-BR')}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        )
    }), [expandedRowId, handleRowClick]);

    // Create custom search and filters with categoria pagamento filter
    const customSearchAndFilters = useMemo(() => (
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 w-full">
            {/* Search input */}
            <div className="relative flex-grow w-full sm:w-auto">
                <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                    <FaSearch className="text-gray-400 text-sm" />
                </div>
                <input
                    type="text"
                    placeholder="Buscar tipos de pagamento..."
                    className="input input-sm input-bordered w-full pl-7"
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>

            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                {/* Categoria Pagamento filter */}
                <select
                    className="select select-sm select-bordered min-w-[150px] max-w-[180px] w-full sm:w-auto"
                    value={selectedCategoriaPagamento}
                    onChange={(e) => setSelectedCategoriaPagamento(e.target.value)}
                >
                    <option value="">Todas as Categorias</option>
                    {categoriasPagamento?.map(categoria => (
                        <option key={categoria.id} value={categoria.id}>
                            {categoria.nome}
                        </option>
                    ))}
                </select>

                {/* Active filter toggle */}
                <button
                    className={`btn btn-sm ${showActive ? 'btn-primary' : 'btn-outline'} whitespace-nowrap`}
                    onClick={() => setShowActive(!showActive)}
                >
                    {showActive ? 'Somente Ativos' : 'Todos'}
                </button>
            </div>
        </div>
    ), [selectedCategoriaPagamento, showActive, setSearchQuery, setShowActive, categoriasPagamento]);

    return (
        <>
            <div className="flex justify-center">
                <div className="overflow-hidden">
                    <EnhancedDataTable
                        data={filteredTiposPagamento}
                        columns={columns}
                        isLoading={isLoading || isLoadingCategorias}
                        title="Tipos de Pagamento"
                        titleIcon={<FaTag size={24} />}
                        subtitle="Gerencie os tipos de pagamento do sistema"
                        emptyMessage="Nenhum tipo de pagamento encontrado. Crie um novo tipo para começar."
                        onSearch={setSearchQuery}
                        showActiveFilter={false} // We're handling this in customSearchAndFilters
                        canCreate={canCreate}
                        onCreateClick={handleAddClick}
                        createButtonLabel="Novo Tipo de Pagamento"
                        expandableConfig={expandableConfig}
                        searchPlaceholder="Buscar tipos de pagamento..."
                        containerWidth="max-w-5xl w-full" // Ensure full width on small screens
                        createButtonPosition="top"
                        customSearchAndFilters={customSearchAndFilters}
                        actions={{
                            canToggleActive,
                            onToggleActive: handleActiveChange,
                            isUpdatingStatus: isUpdating,
                            activeField: 'ativo',

                            canEdit,
                            onEdit: handleEditClick,
                            editLabel: 'Editar',

                            canDelete,
                            onDelete: handleDeleteTipoPagamento,
                            isDeleting,
                            deleteLabel: 'Excluir'
                        }}
                    />
                </div>
            </div>

            {/* Modal for creating/editing tipos de pagamento */}
            {isModalOpen && (
                <TipoPagamentoModal
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    tipoPagamento={selectedTipoPagamento}
                    onSave={refetchTiposPagamento}
                    canCreate={canCreate}
                    canEdit={canEdit}
                />
            )}
        </>
    );
}

