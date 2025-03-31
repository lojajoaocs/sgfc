import React, { useState, useMemo, useCallback } from 'react';
import { toast } from 'react-toastify';
import { FaPlus } from 'react-icons/fa';
import DataTable from '../../components/common/DataTable';
import CategoriaPagamentoModal from '../../components/modal/CategoriaPagamentoModal';
import ConfirmationModal from '../../components/modal/ConfirmationModal';
import { useCategoriaPagamento } from '../../hooks/useCategoriaPagamento';
import { useTipoPagamento } from '../../hooks/useTipoPagamento';
import { useDebounce } from '../../hooks/useDebounce';
import { usePermissions } from '../../hooks/usePermissions';

export default function CategoriaPagamentoPage() {
  // Use the hooks directly
  const {
    categoriasPagamento,
    isLoadingCategorias,
    updateCategoriaPagamentoStatus,
    deleteCategoriaPagamento,
    refetchCategorias,
    isUpdatingStatus,
    isDeleting
  } = useCategoriaPagamento();

  const { tiposPagamento, isLoadingTipos } = useTipoPagamento();
  const { isAdmin, capacidadesArray } = usePermissions();

  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentCategoriaPagamento, setCurrentCategoriaPagamento] = useState(null);
  
  // Add filter state
  const [showOnlyActive, setShowOnlyActive] = useState(false);
  const [selectedTipoPagamento, setSelectedTipoPagamento] = useState('');
  
  // State for confirmation modal
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);

  // Enhanced checkPermission function that accepts specific capabilities
  const checkSpecificPermission = useCallback((requiredCapabilities = ['GERENCIAR_FINANCEIRO']) => {
    if (isAdmin) return true; // Admin always has all permissions

    // Check if user has any of the required capabilities
    return requiredCapabilities.some(cap => capacidadesArray?.includes(cap));
  }, [isAdmin, capacidadesArray]);

  // Get tipo pagamento name by id
  const getTipoPagamentoName = useCallback((tipoId) => {
    if (!tiposPagamento) return 'N/A';
    const tipo = tiposPagamento.find(t => t.id === tipoId);
    return tipo ? `${tipo.descricao} (${tipo.tipo})` : 'N/A';
  }, [tiposPagamento]);

  // Filtered data using useMemo
  const filteredCategoriasPagamento = useMemo(() => {
    if (!categoriasPagamento || !Array.isArray(categoriasPagamento)) return [];

    let result = [...categoriasPagamento];

    // Filter by active status if checkbox is checked
    if (showOnlyActive) {
      result = result.filter(categoria => categoria.ativo);
    }

    // Filter by selected tipo pagamento
    if (selectedTipoPagamento) {
      result = result.filter(categoria => categoria.tipo_pagamento_id === selectedTipoPagamento);
    }

    // Filter by search term
    if (searchTerm) {
      result = result.filter(categoria =>
        categoria.nome.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    return result;
  }, [categoriasPagamento, searchTerm, showOnlyActive, selectedTipoPagamento]);

  const debouncedSearch = useDebounce((term) => {
    setSearchTerm(term);
  }, 300);

  const handleSearchChange = useCallback((e) => {
    const term = e.target.value;
    debouncedSearch(term);
  }, [debouncedSearch]);

  const handleTipoPagamentoChange = useCallback((e) => {
    setSelectedTipoPagamento(e.target.value);
  }, []);

  // Handler for row click (double-click to edit)
  const handleRowClick = useCallback((row) => {
    // Check if user has permission to edit
    if (!checkSpecificPermission(['ADMIN', 'GERENCIAR_FINANCEIRO'])) {
      toast.warning('Você não tem permissão para editar categorias de pagamento');
      return;
    }
    
    // Set the current categoria and open the modal
    setCurrentCategoriaPagamento(row);
    setIsModalOpen(true);
  }, [checkSpecificPermission]);

  const handleOpenModal = useCallback((id = null) => {
    if (id) {
      const categoriaPagamento = categoriasPagamento?.find(categoria => categoria.id === id);
      setCurrentCategoriaPagamento(categoriaPagamento);
    } else {
      setCurrentCategoriaPagamento(null);
    }
    setIsModalOpen(true);
  }, [categoriasPagamento]);

  const handleCloseModal = useCallback((shouldRefresh = false) => {
    setIsModalOpen(false);
    setCurrentCategoriaPagamento(null);
    if (shouldRefresh) {
      refetchCategorias();
    }
  }, [refetchCategorias]);

  const handleStatusChange = useCallback(async (id, currentStatus) => {
    try {
      await updateCategoriaPagamentoStatus({id, ativo:!currentStatus});
      toast.success(`Categoria de pagamento ${currentStatus ? 'desativada' : 'ativada'} com sucesso`);
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Erro ao atualizar status da categoria de pagamento');
    }
  }, [updateCategoriaPagamentoStatus]);

  // Updated to use confirmation modal
  const handleDeleteClick = useCallback((id, nome) => {
    setDeleteItem({ id, nome });
    setIsConfirmModalOpen(true);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteItem) return;

    try {
      await deleteCategoriaPagamento(deleteItem.id);
      toast.success('Categoria de pagamento excluída com sucesso');
    } catch (error) {
      console.error('Error deleting categoria pagamento:', error);
      toast.error('Erro ao excluir categoria de pagamento');
    } finally {
      setIsConfirmModalOpen(false);
      setDeleteItem(null);
    }
  }, [deleteItem, deleteCategoriaPagamento]);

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
        header: 'Nome',
        accessor: 'nome',
        className: 'min-w-[200px]'
      },
      {
        header: 'Tipo de Pagamento',
        accessor: 'tipo_pagamento_id',
        className: 'min-w-[200px]',
        render: (row) => getTipoPagamentoName(row.tipo_pagamento_id)
      }
      // Status and actions columns will be added by DataTable
    ];
  }, [handleStatusChange, handleOpenModal, handleDeleteClick, getTipoPagamentoName]);

  // Check if user has permission to create new categorias
  const canCreateCategoria = checkSpecificPermission(['ADMIN', 'GERENCIAR_FINANCEIRO']);

  // Loading state for the entire page
  const isLoading = isLoadingCategorias || isLoadingTipos;

  return (
    <div className="flex flex-col items-center justify-center mt-4 my-4">
      <h2 className="text-2xl font-bold my-4">Categorias de Pagamento</h2>

      <button
        className="btn btn-primary mb-4 md:mb-0 bg-base-200 border-white hover:bg-white hover:border-base-200 hover:text-base-200"
        onClick={() => handleOpenModal()}
        disabled={!canCreateCategoria || isLoading}
      >
        <FaPlus className="mr-2" /> Nova Categoria de Pagamento
      </button>

      {/* Custom Filter Section */}
      <div className="w-full max-w-6xl px-4 mb-4">
        <div className="flex flex-wrap gap-4 items-center justify-center bg-base-200 p-4 rounded-lg">
          {/* Search by Name */}
          <div className="form-control">
            <input
              type="text"
              placeholder="Pesquisar por nome..."
              className="input input-bordered min-w-[200px] w-auto"
              onChange={handleSearchChange}
            />
          </div>

          {/* Filter by Tipo Pagamento */}
          <div className="form-control">
            <select
              className="select select-bordered min-w-[200px] w-auto"
              value={selectedTipoPagamento}
              onChange={handleTipoPagamentoChange}
            >
              <option value="">Todos os tipos de pagamento</option>
              {tiposPagamento && tiposPagamento.map(tipo => (
                <option key={tipo.id} value={tipo.id}>
                  {tipo.descricao} ({tipo.tipo})
                </option>
              ))}
            </select>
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
            data={filteredCategoriasPagamento}
            columns={columns}
            isLoading={isLoading}
            emptyMessage="Nenhuma categoria de pagamento encontrada"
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
                nameField: 'nome'
              },
              isLoading: {
                isDeleting
              }
            }}
          />
        </div>
      </div>

      {isModalOpen && (
        <CategoriaPagamentoModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          categoriaPagamento={currentCategoriaPagamento}
          tiposPagamento={tiposPagamento}
        />
      )}

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={isConfirmModalOpen}
        onClose={handleCancelDelete}
        onConfirm={handleConfirmDelete}
        title="Excluir Categoria de Pagamento"
        message={`Tem certeza que deseja excluir a categoria de pagamento "${deleteItem?.nome}"?`}
        cancelText="Cancelar"
        confirmText={isDeleting ? "Excluindo..." : "Excluir"}
        confirmButtonClass="btn-error"
        isLoading={isDeleting}
        disabled={isDeleting}
      />
    </div>
  );
}
