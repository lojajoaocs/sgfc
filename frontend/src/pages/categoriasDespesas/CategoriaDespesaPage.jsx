import React, { useState, useMemo, useCallback } from 'react';
import { toast } from 'react-toastify';
import { FaPlus } from 'react-icons/fa';
import DataTable from '../../components/common/DataTable';
import CategoriaDespesaModal from '../../components/modal/CategoriaDespesaModal';
import ConfirmationModal from '../../components/modal/ConfirmationModal';
import { useCategoriaDespesa } from '../../hooks/useCategoriaDespesa';
import { useTipoDespesa } from '../../hooks/useTipoDespesa';
import { useDebounce } from '../../hooks/useDebounce';
import { usePermissions } from '../../hooks/usePermissions';

export default function CategoriaDespesaPage() {
  // Use the existing hooks
  const {
    categoriasDespesa,
    isLoadingCategorias,
    updateCategoriaDespesaStatus,
    deleteCategoriaDespesa,
    refetchCategorias,
    isUpdatingStatus,
    isDeleting
  } = useCategoriaDespesa();

  const { tiposDespesa } = useTipoDespesa();
  const { isAdmin, capacidadesArray } = usePermissions();

  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentCategoriaDespesa, setCurrentCategoriaDespesa] = useState(null);

  // Add filter states
  const [showOnlyActive, setShowOnlyActive] = useState(false);
  const [selectedTipoDespesa, setSelectedTipoDespesa] = useState('');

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
  const filteredCategoriasDespesa = useMemo(() => {
    if (!categoriasDespesa || !Array.isArray(categoriasDespesa)) return [];

    let result = [...categoriasDespesa];

    // Filter by active status if checkbox is checked
    if (showOnlyActive) {
      result = result.filter(categoria => categoria.ativo);
    }

    // Filter by tipo despesa
    if (selectedTipoDespesa) {
      result = result.filter(categoria => categoria.tipo_despesa_id === selectedTipoDespesa);
    }

    // Filter by search term
    if (searchTerm) {
      result = result.filter(categoria =>
        categoria.nome.toLowerCase().includes(searchTerm.toLowerCase())
        
      );
    }

    return result;
  }, [categoriasDespesa, searchTerm, showOnlyActive, selectedTipoDespesa]);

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
      toast.warning('Você não tem permissão para editar categorias de despesa');
      return;
    }
    
    // Set the current categoria and open the modal
    setCurrentCategoriaDespesa(row);
    setIsModalOpen(true);
  }, [checkSpecificPermission]); // Fixed: Added checkSpecificPermission to dependencies

  const handleOpenModal = useCallback((id = null) => {
    if (id) {
      const categoriaDespesa = categoriasDespesa?.find(categoria => categoria.id === id);
      setCurrentCategoriaDespesa(categoriaDespesa);
    } else {
      setCurrentCategoriaDespesa(null);
    }
    setIsModalOpen(true);
  }, [categoriasDespesa]);

  const handleCloseModal = useCallback((shouldRefresh = false) => {
    setIsModalOpen(false);
    setCurrentCategoriaDespesa(null);
    if (shouldRefresh) {
      refetchCategorias();
    }
  }, [refetchCategorias]);

  const handleStatusChange = useCallback(async (id, currentStatus) => {
    try {
      await updateCategoriaDespesaStatus(id, !currentStatus);
      toast.success(`Categoria de despesa ${currentStatus ? 'desativada' : 'ativada'} com sucesso`);
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Erro ao atualizar status da categoria de despesa');
    }
  }, [updateCategoriaDespesaStatus]);

  // Updated to use confirmation modal
  const handleDeleteClick = useCallback((id, nome) => {
    setDeleteItem({ id, nome });
    setIsConfirmModalOpen(true);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteItem) return;

    try {
      await deleteCategoriaDespesa(deleteItem.id);
      toast.success('Categoria de despesa excluída com sucesso');
    } catch (error) {
      console.error('Error deleting categoria despesa:', error);
      toast.error('Erro ao excluir categoria de despesa');
    } finally {
      setIsConfirmModalOpen(false);
      setDeleteItem(null);
    }
  }, [deleteItem, deleteCategoriaDespesa]);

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
      },
      {
        header: 'Tipo de Despesa',
        accessor: 'tipoDespesa',
        className: 'min-w-[200px]',
        render: (row) => row.tipoDespesa?.nome || 'N/A'
      }
      // Status and actions columns will be added by DataTable
    ];
  }, [handleStatusChange, handleOpenModal, handleDeleteClick]);

  // Check if user has permission to create new categorias
  const canCreateCategoria = checkSpecificPermission(['ADMIN', 'GERENCIAR_DESPESAS']);

  return (
    <div className="flex flex-col items-center justify-center mt-4 my-4">
      <h2 className="text-2xl font-bold my-4">Categorias de Despesa</h2>

      <button
        className="btn btn-primary mb-4 md:mb-0 bg-base-200 border-white hover:bg-white hover:border-base-200 hover:text-base-200"
        onClick={() => handleOpenModal()}
        disabled={!canCreateCategoria}
      >
        <FaPlus className="mr-2" /> Nova Categoria de Despesa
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

          {/* Tipo Despesa Dropdown */}
          <div className="form-control">
            <select
              className="select select-bordered min-w-[150px] w-auto"
              value={selectedTipoDespesa}
              onChange={(e) => setSelectedTipoDespesa(e.target.value)}
            >
              <option value="">Todos os Tipos</option>
              {tiposDespesa && tiposDespesa.map(tipo => (
                <option key={tipo.id} value={tipo.id}>
                  {tipo.nome}
                </option>
              ))}
            </select>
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

      <div className="flex justify-center">
        <div className="overflow-x-auto">
          <DataTable
            data={filteredCategoriasDespesa}
            columns={columns}
            isLoading={isLoadingCategorias}
            emptyMessage="Nenhuma categoria de despesa encontrada"
            searchable={false} // We're handling search manually
            onRowClick={handleRowClick} // Add row click handler for double-click to edit
            
            // Add status and actions columns like in MetaPage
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
        <CategoriaDespesaModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          categoriaDespesa={currentCategoriaDespesa}
          tiposDespesa={tiposDespesa} // Pass tipos despesa to the modal
        />
      )}

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={isConfirmModalOpen}
        onClose={handleCancelDelete}
        onConfirm={handleConfirmDelete}
        title="Excluir Categoria de Despesa"
        message={`Tem certeza que deseja excluir a categoria de despesa "${deleteItem?.nome}"?`}
        cancelText="Cancelar"
        confirmText={isDeleting ? "Excluindo..." : "Excluir"}
        confirmButtonClass="btn-error"
        isLoading={isDeleting}
        disabled={isDeleting}
      />
    </div>
  );
}
