import React, { useState, useMemo, useCallback } from 'react';
import { FaUserTie, FaSearch } from 'react-icons/fa';
import EnhancedDataTable from '../../components/common/EnhancedDataTable';
import FuncaoModal from '../../components/modal/FuncaoModal';
import { toast } from "react-toastify";
import { confirmToastObject } from '../../utils/toastObject';
import { useFuncoes } from '../../hooks/useFuncoes';
import { usePermissions } from '../../hooks/usePermissions';

export default function FuncaoPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedFuncaoId, setSelectedFuncaoId] = useState(null);
  const [showOnlyActive, setShowOnlyActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Use the hooks instead of direct API calls
  const { checkPermission } = usePermissions();
  const {
    funcoes,
    isLoading,
    refetchFuncoes,
    updateFuncao,
    deleteFuncao,
    filterFuncoes,
    isUpdating,
    isDeleting
  } = useFuncoes();

  // Format text function to capitalize first letter and replace underscores with spaces
  const formatText = (text) => {
    if (!text) return '';
    // Replace underscores with spaces and convert to lowercase
    const textWithSpaces = text.toLowerCase().replace(/_/g, ' ');
    // Capitalize first letter
    return textWithSpaces.charAt(0).toUpperCase() + textWithSpaces.slice(1);
  };

  // Define columns directly in the component
  const columns = useMemo(() => [
    {
      header: 'Nome',
      accessor: 'nome',
      className: 'min-w-[150px]',
      render: (row) => (
        <div className="font-medium text-primary">
          {row.nome}
          {!row.ativo && (
            <span className="ml-2 badge badge-sm badge-ghost">Inativo</span>
          )}
        </div>
      )
    },
    {
      header: 'Nível de Acesso',
      accessor: 'nivel_acesso',
      className: 'min-w-[150px]',
      render: (row) => (
        <div className="flex items-center">
          <FaUserTie className="text-secondary mr-1" size={12} />
          <span>{formatText(row.nivel_acesso)}</span>
        </div>
      )
    }
  ], []);

  // Confirm delete function
  const confirmDeleteFuncao = useCallback(async (id) => {
    try {
      await deleteFuncao(id);
      toast.success('Função excluída com sucesso');
    } catch (error) {
      console.error('Failed to delete funcao:', error);
    }
  }, [deleteFuncao]);

  // Handle active status change
  const handleActiveChange = useCallback(async (funcao) => {
    // Check for UPDATE_STATUS permission specifically
    if (!checkPermission(['UPDATE_STATUS', 'COD2', 'ADMIN'])) {
      toast.warning('Você não tem permissão para alterar o status');
      return;
    }

    try {
      await updateFuncao({
        id: funcao.id,
        ativo: !funcao.ativo
      });

      toast.success(`Status da função ${funcao.nome} atualizado com sucesso`);
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  }, [checkPermission, updateFuncao]);

  // Handle edit function
  const handleEditFuncao = useCallback((funcao) => {
    // Check for EDIT_FUNCAO permission specifically
    if (!checkPermission(['EDIT_FUNCAO', 'COD2', 'ADMIN'])) {
      toast.warning('Você não tem permissão para editar funções');
      return;
    }

    setSelectedFuncaoId(funcao.id);
    setIsModalOpen(true);
  }, [checkPermission]);

  // Handle new function
  const handleNewFuncao = useCallback(() => {
    // Check for CREATE_FUNCAO permission specifically
    if (!checkPermission(['CREATE_FUNCAO', 'COD2', 'ADMIN'])) {
      toast.warning('Você não tem permissão para criar funções');
      return;
    }

    setSelectedFuncaoId(null);
    setIsModalOpen(true);
  }, [checkPermission]);

  // Handle delete function with toast confirmation
  const handleDeleteFuncao = useCallback((funcao) => {
    // Check for DELETE_FUNCAO permission specifically
    if (!checkPermission(['DELETE_FUNCAO', 'COD2', 'ADMIN'])) {
      toast.warning('Você não tem permissão para excluir funções');
      return;
    }

    // Use toast confirmation instead of modal
    toast.warn(
      <div>
        <p>Tem certeza que deseja excluir a função "{funcao.nome}"?</p>
        <p className="text-xs mt-2">Esta ação não pode ser desfeita.</p>
        <div className="flex justify-end gap-2 mt-3">
          <button
            className="btn btn-sm btn-outline"
            onClick={() => toast.dismiss()}
          >
            Cancelar
          </button>
          <button
            className="btn btn-sm btn-error"
            onClick={() => confirmDeleteFuncao(funcao.id)}
          >
            Excluir
          </button>
        </div>
      </div>,
      confirmToastObject
    );
  }, [checkPermission, confirmDeleteFuncao]);

  // Handle row click
  const handleRowClick = useCallback((funcao) => {
    // Check for VIEW_FUNCAO_DETAILS permission specifically
    if (!checkPermission(['VIEW_FUNCAO_DETAILS', 'EDIT_FUNCAO', 'COD2', 'ADMIN'])) {
      toast.warning('Você não tem permissão para visualizar detalhes de funções');
      return;
    }

    setSelectedFuncaoId(funcao.id);
    setIsModalOpen(true);
  }, [checkPermission]);

  // Handle close modal
  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedFuncaoId(null);
  }, []);

  // Handle save function
  const handleSaveFuncao = useCallback(() => {
    refetchFuncoes();
    setIsModalOpen(false);
  }, [refetchFuncoes]);

  // Handle search
  const handleSearch = useCallback((query) => {
    setSearchQuery(query);
  }, []);

  // Filter data based on search query and active status
  const filteredData = useMemo(() => {
    if (!funcoes) return [];

    // First filter by search query using the hook's filterFuncoes function
    let result = searchQuery ? filterFuncoes(searchQuery) : funcoes;

    // Then filter by active status
    if (showOnlyActive) {
      result = result.filter(funcao => funcao.ativo);
    }

    return result;
  }, [funcoes, filterFuncoes, searchQuery, showOnlyActive]);

  // Check permissions for actions
  const canCreate = checkPermission(['CREATE_FUNCAO', 'COD2', 'ADMIN']);
  const canEdit = checkPermission(['EDIT_FUNCAO', 'COD2', 'ADMIN']);
  const canDelete = checkPermission(['DELETE_FUNCAO', 'COD2', 'ADMIN']);
  const canToggleActive = checkPermission(['UPDATE_STATUS', 'COD2', 'ADMIN']);

  return (
    <div className="flex justify-center">
      <div className="overflow-x-auto">
        <EnhancedDataTable
          title="Funções"
          titleIcon={<FaUserTie size={24} />}
          primaryColor="primary"
          secondaryColor="secondary"
          data={filteredData}
          columns={columns}
          isLoading={isLoading}
          onSearch={handleSearch}
          onRowClick={handleRowClick}
          showActiveFilter={true}
          activeFilterValue={showOnlyActive}
          onActiveFilterChange={setShowOnlyActive}
          canCreate={canCreate}
          onCreateClick={handleNewFuncao}
          createButtonLabel="Nova Função"
          emptyMessage="Nenhuma função encontrada"
          searchPlaceholder="Buscar por nome ou nível de acesso..."
          actions={{
            canToggleActive,
            onToggleActive: handleActiveChange,
            isUpdatingStatus: isUpdating,
            activeField: 'ativo',

            canEdit,
            onEdit: handleEditFuncao,
            editLabel: 'Editar',

            canDelete,
            onDelete: handleDeleteFuncao,
            isDeleting,
            deleteLabel: 'Excluir'
          }}
        />

        <FuncaoModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          funcaoId={selectedFuncaoId}
          onSave={handleSaveFuncao}
        />
      </div>
    </div>
  );
}

