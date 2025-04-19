import React, { useState, useMemo, useCallback } from 'react';
import { FaInfoCircle } from 'react-icons/fa';
import EnhancedDataTable from '../../components/common/EnhancedDataTable';
import TipoDespesaModal from '../../components/modal/TipoDespesaModal';
import { useTipoDespesa } from '../../hooks/useTipoDespesa';
import { toast } from "react-toastify";
import { usePermissions } from '../../hooks/usePermissions';
import { confirmToastObject } from '../../utils/toastObject';

export default function TipoDespesaPage() {
  const {
    tiposDespesa,
    isLoadingTipos: isLoading,
    deleteTipoDespesa,
    refetchTipos, // This is the correct function name from the hook
    updateTipoDespesa,
    isUpdating,
    isDeleting
  } = useTipoDespesa();

  const { checkPermission } = usePermissions();

  // State for UI controls
  const [searchQuery, setSearchQuery] = useState('');
  const [showOnlyActive, setShowOnlyActive] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTipoDespesaId, setSelectedTipoDespesaId] = useState(null);
  const [expandedRowId, setExpandedRowId] = useState(null);

  // Check permissions
  const canCreate = useMemo(() =>
    checkPermission(['ADMIN', 'GERENCIAR_DESPESAS']),
    [checkPermission]
  );

  const canEdit = useMemo(() =>
    checkPermission(['ADMIN', 'GERENCIAR_DESPESAS']),
    [checkPermission]
  );

  const canDelete = useMemo(() =>
    checkPermission(['ADMIN', 'GERENCIAR_DESPESAS']),
    [checkPermission]
  );

  const canToggleActive = useMemo(() =>
    checkPermission(['ADMIN', 'GERENCIAR_DESPESAS']),
    [checkPermission]
  );

  // Filter the data with useMemo
  const filteredTiposDespesa = useMemo(() => {
    if (!tiposDespesa) return [];

    return tiposDespesa.filter(tipoDespesa => {
      // Filter by active status
      const matchesActive = !showOnlyActive || tipoDespesa.ativo;

      // Filter by search query
      const matchesSearch = !searchQuery ||
        tipoDespesa.nome?.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesActive && matchesSearch;
    });
  }, [tiposDespesa, searchQuery, showOnlyActive]);

  // Handle confirmed deletion - Define this before handleDeleteClick
  const confirmDelete = useCallback(async (id) => {
    try {
      await deleteTipoDespesa(id);
      toast.success('Tipo de despesa excluído com sucesso');
      refetchTipos(); // Use the correct function name
    } catch (error) {
      console.error('Failed to delete tipo despesa:', error);
      toast.error('Falha ao excluir tipo de despesa');
    }
  }, [deleteTipoDespesa, refetchTipos]);

  // Handle active status change
  const handleActiveChange = useCallback(async (tipoDespesa) => {
    if (!canToggleActive) {
      toast.warning('Você não tem permissão para alterar o status');
      return;
    }

    try {
      await updateTipoDespesa({
        id: tipoDespesa.id,
        ativo: !tipoDespesa.ativo
      });
      toast.success('Status atualizado com sucesso');
      refetchTipos(); // Use the correct function name
    } catch (error) {
      console.error('Failed to update status:', error);
      toast.error('Falha ao atualizar status');
    }
  }, [canToggleActive, updateTipoDespesa, refetchTipos]);

  // Handle edit tipo despesa
  const handleEditClick = useCallback((tipoDespesa) => {
    if (!canEdit) {
      toast.warning('Você não tem permissão para editar tipos de despesa');
      return;
    }

    setSelectedTipoDespesaId(tipoDespesa.id);
    setIsModalOpen(true);
  }, [canEdit]);

  // Handle new tipo despesa
  const handleNewTipoDespesa = useCallback(() => {
    if (!canCreate) {
      toast.warning('Você não tem permissão para criar tipos de despesa');
      return;
    }

    setSelectedTipoDespesaId(null);
    setIsModalOpen(true);
  }, [canCreate]);

  // Handle delete click to open confirmation toast
  const handleDeleteClick = useCallback((tipoDespesa) => {
    if (!canDelete) {
      toast.warning('Você não tem permissão para excluir tipos de despesa');
      return;
    }
  
    // Use toast confirmation instead of modal
    toast.warn(
      <div>
        <p>Tem certeza que deseja excluir o tipo de despesa "{tipoDespesa.nome}"?</p>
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
            onClick={() => {
              toast.dismiss(); // Dismiss the confirmation toast first
              confirmDelete(tipoDespesa.id);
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
  const handleRowClick = useCallback((tipoDespesa) => {
    setExpandedRowId(expandedRowId === tipoDespesa.id ? null : tipoDespesa.id);
  }, [expandedRowId]);

  // Handle close modal
  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedTipoDespesaId(null);
    refetchTipos(); // Use the correct function name
  }, [refetchTipos]);

  // Define columns for the data table
  const columns = useMemo(() => [
    {
      header: 'Nome',
      accessor: 'nome',
      className: 'w-2/3',
      render: (tipoDespesa) => (
        <div className="font-medium text-primary">
          {tipoDespesa.nome}
          {!tipoDespesa.ativo && (
            <span className="ml-2 badge badge-sm badge-ghost">Inativo</span>
          )}
        </div>
      )
    }
  ], []);

  // Define expandable row configuration
  const expandableConfig = useMemo(() => ({
    isRowExpanded: (row) => row.id === expandedRowId,
    onRowClick: handleRowClick,
    renderExpandedContent: (tipoDespesa) => (
      <div className="bg-base-200/30 p-4 rounded-md">
        <h4 className="font-medium text-base-content mb-2 flex items-center">
          <FaInfoCircle className="mr-2 text-primary" /> Detalhes do Tipo de Despesa
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm"><span className="font-medium">ID:</span> {tipoDespesa.id}</p>
            <p className="text-sm"><span className="font-medium">Nome:</span> {tipoDespesa.nome}</p>
            <p className="text-sm"><span className="font-medium">Status:</span> {tipoDespesa.ativo ? 'Ativo' : 'Inativo'}</p>
          </div>
          <div>
            <p className="text-sm"><span className="font-medium">Data de Criação:</span> {tipoDespesa.createdAt ? new Date(tipoDespesa.createdAt).toLocaleDateString('pt-BR') : 'N/A'}</p>
            <p className="text-sm"><span className="font-medium">Última Atualização:</span> {tipoDespesa.updatedAt ? new Date(tipoDespesa.updatedAt).toLocaleDateString('pt-BR') : 'N/A'}</p>
          </div>
        </div>
      </div>
    )
  }), [expandedRowId, handleRowClick]);

  const selectedTipoDespesa = useMemo(() => {
    if (!selectedTipoDespesaId) return null;
    return tiposDespesa?.find(tipo => tipo.id === selectedTipoDespesaId) || null;
  }, [selectedTipoDespesaId, tiposDespesa]);
  

  return (
    <>
      <div className="flex justify-center">
        <div className="overflow-x-auto">
          <EnhancedDataTable
            data={filteredTiposDespesa}
            columns={columns}
            isLoading={isLoading}
            title="Tipos de Despesa"
            titleIcon={<FaInfoCircle size={24} />}
            subtitle="Gerencie os tipos de despesa do sistema"
            emptyMessage="Nenhum tipo de despesa encontrado. Crie um novo tipo de despesa para começar."
            onSearch={setSearchQuery}
            showActiveFilter={true}
            activeFilterValue={showOnlyActive}
            onActiveFilterChange={setShowOnlyActive}
            canCreate={canCreate}
            onCreateClick={handleNewTipoDespesa}
            createButtonLabel="Novo Tipo de Despesa"
            expandableConfig={expandableConfig}
            searchPlaceholder="Buscar tipos de despesa..."
            containerWidth="max-w-4xl"
            createButtonPosition="top"
            actions={{
              canToggleActive,
              onToggleActive: handleActiveChange,
              isUpdatingStatus: isUpdating,
              activeField: 'ativo',
              
              canEdit,
              onEdit: handleEditClick,
              editLabel: 'Editar',
              
              canDelete,
              onDelete: handleDeleteClick,
              isDeleting,
              deleteLabel: 'Excluir'
            }}
          />
        </div>
      </div>

      {/* Modal for creating/editing tipos de despesa */}
      {isModalOpen && (
        <TipoDespesaModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        tipoDespesa={selectedTipoDespesa}
        canCreate={canCreate}  
        canEdit={canEdit}
      />
      )}
    </>
  );
}

