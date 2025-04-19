import React, { useState, useMemo, useCallback } from 'react';
import { toast } from 'react-toastify';
import { FaTag, FaSearch, FaInfoCircle, FaCalendarAlt, FaUser } from 'react-icons/fa';
import EnhancedDataTable from '../../components/common/EnhancedDataTable';
import CategoriaPagamentoModal from '../../components/modal/CategoriaPagamentoModal';
import { useCategoriaPagamento } from '../../hooks/useCategoriaPagamento';
import { useTipoPagamento } from '../../hooks/useTipoPagamento';
import { usePermissions } from '../../hooks/usePermissions';
import { confirmToastObject } from '../../utils/toastObject';
import { formatDate } from '../../utils/formattDateCurrency';

export default function CategoriaPagamentoPage() {
  // Use the hooks directly
  const {
    categoriasPagamento,
    isLoading: isLoadingCategorias,
    updateCategoriaPagamentoStatus,
    deleteCategoriaPagamento,
    refetchCategorias,
    isUpdatingStatus,
    isDeleting
  } = useCategoriaPagamento();

  const { tiposPagamento, isLoading: isLoadingTipos } = useTipoPagamento();

  // Use the usePermissions hook
  const { checkPermission } = usePermissions();

  // State for UI controls
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCategoriaPagamentoId, setSelectedCategoriaPagamentoId] = useState(null);
  const [showActive, setShowActive] = useState(false);
  const [selectedTipoPagamento, setSelectedTipoPagamento] = useState('');
  const [expandedRowId, setExpandedRowId] = useState(null);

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

  // Get the selected categoria pagamento object
  const selectedCategoriaPagamento = useMemo(() => {
    if (!selectedCategoriaPagamentoId) return null;
    return categoriasPagamento?.find(categoria => categoria.id === selectedCategoriaPagamentoId) || null;
  }, [selectedCategoriaPagamentoId, categoriasPagamento]);

  // Filter categorias pagamento
  const filteredCategoriasPagamento = useMemo(() => {
    if (!categoriasPagamento) return [];

    return categoriasPagamento.filter(categoria => {
      // Filter by active status
      const matchesActive = !showActive || categoria.ativo;

      // Filter by selected tipo pagamento
      const matchesTipo = !selectedTipoPagamento || categoria.tipo_pagamento_id === selectedTipoPagamento;

      // Filter by search query
      const matchesSearch = !searchQuery ||
        (categoria.nome && categoria.nome.toLowerCase().includes(searchQuery.toLowerCase()));

      return matchesActive && matchesTipo && matchesSearch;
    });
  }, [categoriasPagamento, showActive, selectedTipoPagamento, searchQuery]);

  const handleActiveChange = useCallback(async (categoria) => {
    if (!canToggleActive) {
      toast.warning('Você não tem permissão para alterar o status');
      return;
    }

    try {
      await updateCategoriaPagamentoStatus({
        id: categoria.id,
        ativo: !categoria.ativo
      });
      toast.success('Status atualizado com sucesso');
      refetchCategorias();
    } catch (error) {
      console.error('Failed to update status:', error);
      toast.error('Falha ao atualizar status');
    }
  }, [canToggleActive, updateCategoriaPagamentoStatus, refetchCategorias]);

  // Confirm delete function using toast
  const confirmDelete = useCallback(async (id) => {
    try {
      await deleteCategoriaPagamento(id);
      toast.success('Categoria de pagamento excluída com sucesso');
      refetchCategorias();
    } catch (error) {
      console.error('Failed to delete categoria pagamento:', error);
      toast.error('Falha ao excluir categoria de pagamento');
    }
  }, [deleteCategoriaPagamento, refetchCategorias]);

  const handleDeleteCategoriaPagamento = useCallback((categoria) => {
    if (!canDelete) {
      toast.warning('Você não tem permissão para excluir categorias de pagamento');
      return;
    }

    // Use toast for confirmation instead of modal
    toast.warn(
      <div>
        <p>Tem certeza que deseja excluir a categoria "{categoria.nome}"?</p>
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
              confirmDelete(categoria.id); // Then call the delete function
            }}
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
      toast.warning('Você não tem permissão para criar categorias de pagamento');
      return;
    }
    setSelectedCategoriaPagamentoId(null);
    setIsModalOpen(true);
  }, [canCreate]);

  const handleEditClick = useCallback((categoria) => {
    if (!canEdit) {
      toast.warning('Você não tem permissão para editar categorias de pagamento');
      return;
    }
    setSelectedCategoriaPagamentoId(categoria.id);
    setIsModalOpen(true);
  }, [canEdit]);

  const handleCloseModal = useCallback((shouldRefresh = false) => {
    setIsModalOpen(false);
    setSelectedCategoriaPagamentoId(null);
    if (shouldRefresh) {
      refetchCategorias();
    }
  }, [refetchCategorias]);

  // Handle row click for expandable rows
  const handleRowClick = useCallback((categoria) => {
    setExpandedRowId(prev => prev === categoria.id ? null : categoria.id);
  }, []);

  // Define columns for the data table
  const columns = useMemo(() => [
    {
      header: 'Nome',
      accessor: 'nome',
      className: 'min-w-[150px]',
      render: (categoria) => (
        <div className="font-medium text-primary">
          {categoria.nome}
          {!categoria.ativo && (
            <span className="ml-2 badge badge-sm badge-ghost">Inativo</span>
          )}
        </div>
      )
    },
    {
      header: 'Tipo de Pagamento',
      accessor: 'tipo_pagamento_id',
      className: 'min-w-[150px]',
      render: (categoria) => {
        const tipoPagamento = tiposPagamento?.find(tipo => tipo.id === categoria.tipo_pagamento_id);
        return tipoPagamento ? (
          <div className="flex items-center">
            <FaTag className="text-secondary mr-1" size={12} />
            <span>{tipoPagamento.descricao}</span>
          </div>
        ) : 'N/A';
      }
    }
  ], [tiposPagamento]);

  // Create custom search and filters with tipo pagamento filter
  const customSearchAndFilters = useMemo(() => (
    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 w-full">
      {/* Search input */}
      <div className="relative flex-grow w-full sm:w-auto">
        <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
          <FaSearch className="text-gray-400 text-sm" />
        </div>
        <input
          type="text"
          placeholder="Buscar categorias de pagamento..."
          className="input input-sm input-bordered w-full pl-7"
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap gap-2 w-full sm:w-auto">
        {/* Tipo Pagamento filter */}
        <select
          className="select select-sm select-bordered min-w-[150px] max-w-[180px] w-full sm:w-auto"
          value={selectedTipoPagamento}
          onChange={(e) => setSelectedTipoPagamento(e.target.value)}
        >
          <option value="">Todos os Tipos</option>
          {tiposPagamento?.map(tipo => (
            <option key={tipo.id} value={tipo.id}>
              {tipo.descricao}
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
  ), [selectedTipoPagamento, showActive, tiposPagamento]);

  // Expandable row configuration
  // Expandable row configuration
  const expandableConfig = useMemo(() => ({
    isRowExpanded: (row) => row.id === expandedRowId,
    onRowClick: handleRowClick,
    renderExpandedContent: (categoria) => {
      const tipoPagamento = tiposPagamento?.find(tipo => tipo.id === categoria.tipo_pagamento_id);

      return (
        <div className="p-3 bg-base-200 rounded-md space-y-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Details section */}
            <div className="space-y-1.5">
              <h3 className="font-bold text-[12px] flex items-center">
                <FaInfoCircle className="mr-1.5 text-primary" size={10} />
                Detalhes da Categoria
              </h3>

              <div className="grid grid-cols-2 gap-1.5 text-[12px]">
                <div className="font-semibold text-primary">Nome:</div>
                <div>{categoria.nome}</div>

                <div className="font-semibold text-primary">Status:</div>
                <div>
                  <span className={`badge badge-xs ${categoria.ativo ? 'badge-success' : 'badge-error'}`}>
                    {categoria.ativo ? 'Ativo' : 'Inativo'}
                  </span>
                </div>

                <div className="font-semibold text-primary">Tipo de Pagamento:</div>
                <div>{tipoPagamento?.descricao || 'N/A'}</div>

                <div className="font-semibold text-primary">Código do Tipo:</div>
                <div>{tipoPagamento?.tipo || 'N/A'}</div>
              </div>
            </div>

            {/* Dates and metadata section */}
            <div className="space-y-1.5">
              <h3 className="font-bold text-[12px] flex items-center">
                <FaCalendarAlt className="mr-1.5 text-primary" size={10} />
                Datas e Metadados
              </h3>

              <div className="grid grid-cols-2 gap-1.5 text-[12px]">
                <div className="font-semibold text-primary">Criado em:</div>
                <div>{categoria.created_at ? formatDate(new Date(categoria.created_at)) : 'N/A'}</div>

                <div className="font-semibold text-primary">Atualizado em:</div>
                <div>{categoria.updated_at ? formatDate(new Date(categoria.updated_at)) : 'N/A'}</div>

                <div className="font-semibold text-primary">Criado por:</div>
                <div className="flex items-center">
                  <FaUser className="mr-1 text-gray-500" size={10} />
                  {categoria.usuario?.username || 'N/A'}
                </div>
              </div>
            </div>
          </div>

          {/* Actions section */}
          <div className="flex justify-end gap-2 pt-1.5 border-t border-base-300">
            {canEdit && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleEditClick(categoria);
                }}
                className="btn btn-xs btn-primary"
              >
                Editar
              </button>
            )}

            {canDelete && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteCategoriaPagamento(categoria);
                }}
                className="btn btn-xs btn-error"
                disabled={isDeleting}
              >
                Excluir
              </button>
            )}
          </div>
        </div>
      );
    }
  }), [expandedRowId, handleRowClick, tiposPagamento, canEdit, canDelete, handleEditClick, handleDeleteCategoriaPagamento, isDeleting]);


  return (
    <>
      <div className="flex justify-center px-2">
        <div className="overflow-hidden">
          <EnhancedDataTable
            data={filteredCategoriasPagamento}
            columns={columns}
            isLoading={isLoadingCategorias || isLoadingTipos}
            title="Categorias de Pagamento"
            titleIcon={<FaTag size={24} />}
            subtitle="Gerencie as categorias de pagamento do sistema"
            emptyMessage="Nenhuma categoria de pagamento encontrada. Crie uma nova categoria para começar."
            showActiveFilter={false} // We're handling this in customSearchAndFilters
            canCreate={canCreate}
            onCreateClick={handleAddClick}
            createButtonLabel="Nova Categoria de Pagamento"
            searchPlaceholder="Buscar categorias de pagamento..."
            containerWidth="max-w-5xl w-full"
            createButtonPosition="top"
            customSearchAndFilters={customSearchAndFilters}
            expandableConfig={expandableConfig}
            actions={{
              canToggleActive,
              onToggleActive: handleActiveChange,
              isUpdatingStatus,
              activeField: 'ativo',

              canEdit,
              onEdit: handleEditClick,
              editLabel: 'Editar',

              canDelete,
              onDelete: handleDeleteCategoriaPagamento,
              isDeleting,
              deleteLabel: 'Excluir'
            }}
          />
        </div>
      </div>

      {/* Modal for creating/editing categorias de pagamento */}
      {isModalOpen && (
        <CategoriaPagamentoModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          categoriaPagamento={selectedCategoriaPagamento}
          tiposPagamento={tiposPagamento}
        />
      )}
    </>
  );
}

