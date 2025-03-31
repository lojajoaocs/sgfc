import React, { useState, useMemo, useCallback } from 'react';
import { toast } from 'react-toastify';
import { FaPlus } from 'react-icons/fa';
import DataTable from '../../components/common/DataTable';
import TipoDespesaModal from '../../components/modal/TipoDespesaModal';
import ConfirmationModal from '../../components/modal/ConfirmationModal';
import { useTipoDespesa } from '../../hooks/useTipoDespesa';
import { useDebounce } from '../../hooks/useDebounce';
import { usePermissions } from '../../hooks/usePermissions';

export default function TipoDespesaPage() {
  // Use the hook directly
  const {
    tiposDespesa,
    isLoadingTipos,
    updateTipoDespesaStatus,
    deleteTipoDespesa,
    refetchTipos,
    isUpdatingStatus,
    isDeleting
  } = useTipoDespesa();

  const { isAdmin, capacidadesArray } = usePermissions();

  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentTipoDespesa, setCurrentTipoDespesa] = useState(null);
  
  // Add filter state
  const [showOnlyActive, setShowOnlyActive] = useState(false);
  
  // State for confirmation modal
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);

  // Enhanced checkPermission function that accepts specific capabilities
  const checkSpecificPermission = useCallback((requiredCapabilities = ['GERENCIAR_DESPESAS']) => {
    if (isAdmin) return true; // Admin always has all permissions

    // Check if user has any of the required capabilities
    return requiredCapabilities.some(cap => capacidadesArray?.includes(cap));
  }, [isAdmin, capacidadesArray]);

  // Filtered data using useMemo
  const filteredTiposDespesa = useMemo(() => {
    if (!tiposDespesa || !Array.isArray(tiposDespesa)) return [];

    let result = [...tiposDespesa];

    // Filter by active status if checkbox is checked
    if (showOnlyActive) {
      result = result.filter(tipo => tipo.ativo);
    }

    // Filter by search term
    if (searchTerm) {
      result = result.filter(tipo =>
        tipo.nome.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    return result;
  }, [tiposDespesa, searchTerm, showOnlyActive]);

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
    if (!checkSpecificPermission(['ADMIN', 'GERENCIAR_DESPESAS'])) {
      toast.warning('Você não tem permissão para editar tipos de despesa');
      return;
    }
    
    // Set the current tipo and open the modal
    setCurrentTipoDespesa(row);
    setIsModalOpen(true);
  }, [checkSpecificPermission]);

  const handleOpenModal = useCallback((id = null) => {
    if (id) {
      const tipoDespesa = tiposDespesa?.find(tipo => tipo.id === id);
      setCurrentTipoDespesa(tipoDespesa);
    } else {
      setCurrentTipoDespesa(null);
    }
    setIsModalOpen(true);
  }, [tiposDespesa]);

  const handleCloseModal = useCallback((shouldRefresh = false) => {
    setIsModalOpen(false);
    setCurrentTipoDespesa(null);
    if (shouldRefresh) {
      refetchTipos();
    }
  }, [refetchTipos]);

  const handleStatusChange = useCallback(async (id, currentStatus) => {
    try {
      await updateTipoDespesaStatus(id, !currentStatus);
      toast.success(`Tipo de despesa ${currentStatus ? 'desativado' : 'ativado'} com sucesso`);
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Erro ao atualizar status do tipo de despesa');
    }
  }, [updateTipoDespesaStatus]);

  // Updated to use confirmation modal
  const handleDeleteClick = useCallback((id, nome) => {
    setDeleteItem({ id, nome });
    setIsConfirmModalOpen(true);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteItem) return;

    try {
      await deleteTipoDespesa(deleteItem.id);
      toast.success('Tipo de despesa excluído com sucesso');
    } catch (error) {
      console.error('Error deleting tipo despesa:', error);
      toast.error('Erro ao excluir tipo de despesa');
    } finally {
      setIsConfirmModalOpen(false);
      setDeleteItem(null);
    }
  }, [deleteItem, deleteTipoDespesa]);

  const handleCancelDelete = useCallback(() => {
    setIsConfirmModalOpen(false);
    setDeleteItem(null);
  }, []);

  const permissionOptions = useMemo(() => ({
    isAdmin,
    userCapabilities: capacidadesArray || [],
    requiredCapabilities: ['ADMIN', 'GERENCIAR_DESPESAS'],
    actionCapabilities: {
      edit: ['ADMIN', 'GERENCIAR_DESPESAS'],
      delete: ['ADMIN', 'GERENCIAR_DESPESAS'],
      status: ['ADMIN', 'GERENCIAR_DESPESAS']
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
      }
      // Status and actions columns will be added by DataTable
    ];
  }, [handleStatusChange, handleOpenModal, handleDeleteClick]);

  // Check if user has permission to create new tipos
  const canCreateTipo = checkSpecificPermission(['ADMIN', 'GERENCIAR_DESPESAS']);

  return (
    <div className="flex flex-col items-center justify-center mt-4 my-4">
      <h2 className="text-2xl font-bold my-4">Tipos de Despesa</h2>

      <button
        className="btn btn-primary mb-4 md:mb-0 bg-base-200 border-white hover:bg-white hover:border-base-200 hover:text-base-200"
        onClick={() => handleOpenModal()}
        disabled={!canCreateTipo}
      >
        <FaPlus className="mr-2" /> Novo Tipo de Despesa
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
            data={filteredTiposDespesa}
            columns={columns}
            isLoading={isLoadingTipos}
            emptyMessage="Nenhum tipo de despesa encontrado"
            searchable={false} // We're handling search manually
            onRowClick={handleRowClick} // Add row click handler for double-click to edit
            
            // Add status and actions columns like in CategoriaDespesaPage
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
        <TipoDespesaModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          tipoDespesa={currentTipoDespesa}
        />
      )}

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={isConfirmModalOpen}
        onClose={handleCancelDelete}
        onConfirm={handleConfirmDelete}
        title="Excluir Tipo de Despesa"
        message={`Tem certeza que deseja excluir o tipo de despesa "${deleteItem?.nome}"?`}
        cancelText="Cancelar"
        confirmText={isDeleting ? "Excluindo..." : "Excluir"}
        confirmButtonClass="btn-error"
        isLoading={isDeleting}
        disabled={isDeleting}
      />
    </div>
  );
}
