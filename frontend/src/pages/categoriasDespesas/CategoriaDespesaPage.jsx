import React, { useState, useMemo, useCallback } from 'react';
import { FaInfoCircle, FaTag, FaSearch } from 'react-icons/fa';
import EnhancedDataTable from '../../components/common/EnhancedDataTable';
import CategoriaDespesaModal from '../../components/modal/CategoriaDespesaModal';
import { useCategoriaDespesa } from '../../hooks/useCategoriaDespesa';
import { useTipoDespesa } from '../../hooks/useTipoDespesa';
import { toast } from "react-toastify";
import { usePermissions } from '../../hooks/usePermissions';
import { confirmToastObject } from '../../utils/toastObject';

export default function CategoriaDespesaPage() {
  const {
    categoriasDespesa,
    isLoadingCategorias: isLoading,
    deleteCategoriaDespesa,
    refetchCategorias,
    updateCategoriaDespesa,
    isUpdating,
    isDeleting
  } = useCategoriaDespesa();

  const { tiposDespesa } = useTipoDespesa();
  const { checkPermission } = usePermissions();

  // State for UI controls
  const [searchQuery, setSearchQuery] = useState('');
  const [showOnlyActive, setShowOnlyActive] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCategoriaDespesa, setSelectedCategoriaDespesa] = useState(null); // Changed from ID to full object
  const [selectedTipoDespesa, setSelectedTipoDespesa] = useState('');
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
  const filteredCategoriasDespesa = useMemo(() => {
    if (!categoriasDespesa) return [];

    return categoriasDespesa.filter(categoriaDespesa => {
      // Filter by active status
      const matchesActive = !showOnlyActive || categoriaDespesa.ativo;

      // Filter by search query
      const matchesSearch = !searchQuery ||
        categoriaDespesa.nome?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        categoriaDespesa.tipoDespesa?.nome?.toLowerCase().includes(searchQuery.toLowerCase());

      // Filter by selected tipo despesa
      const matchesTipo = !selectedTipoDespesa || categoriaDespesa.tipo_despesa_id === selectedTipoDespesa;

      return matchesActive && matchesSearch && matchesTipo;
    });
  }, [categoriasDespesa, searchQuery, showOnlyActive, selectedTipoDespesa]);

  // Confirm delete function
  const confirmDelete = useCallback(async (id) => {
    try {
      await deleteCategoriaDespesa(id);
      toast.success('Categoria de despesa excluída com sucesso');
      refetchCategorias();
    } catch (error) {
      console.error('Failed to delete categoria despesa:', error);
      toast.error('Falha ao excluir categoria de despesa');
    }
  }, [deleteCategoriaDespesa, refetchCategorias]);

  // Handle active status change
  const handleActiveChange = useCallback(async (categoriaDespesa) => {
    if (!canToggleActive) {
      toast.warning('Você não tem permissão para alterar o status');
      return;
    }

    try {
      await updateCategoriaDespesa({
        id: categoriaDespesa.id,
        ativo: !categoriaDespesa.ativo
      });
      toast.success('Status atualizado com sucesso');
      refetchCategorias();
    } catch (error) {
      console.error('Failed to update status:', error);
      toast.error('Falha ao atualizar status');
    }
  }, [canToggleActive, updateCategoriaDespesa, refetchCategorias]);

  // Handle edit categoria despesa - Pass the full object instead of just the ID
  const handleEditClick = useCallback((categoriaDespesa) => {
    if (!canEdit) {
      toast.warning('Você não tem permissão para editar categorias de despesa');
      return;
    }

    setSelectedCategoriaDespesa(categoriaDespesa); // Store the full object
    setIsModalOpen(true);
  }, [canEdit]);

  // Handle new categoria despesa
  const handleNewCategoriaDespesa = useCallback(() => {
    if (!canCreate) {
      toast.warning('Você não tem permissão para criar categorias de despesa');
      return;
    }

    setSelectedCategoriaDespesa(null);
    setIsModalOpen(true);
  }, [canCreate]);

  // Handle delete click with toast confirmation
  const handleDeleteClick = useCallback((categoriaDespesa) => {
    if (!canDelete) {
      toast.warning('Você não tem permissão para excluir categorias de despesa');
      return;
    }

    // Use toast.info with a custom action button for confirmation
    toast.warn(
      <div>
        <p>Tem certeza que deseja excluir a categoria de despesa "{categoriaDespesa.nome}"?</p>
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
            onClick={() => confirmDelete(categoriaDespesa.id)}
          >
            Excluir
          </button>
        </div>
      </div>,
      confirmToastObject
    );
  }, [canDelete, confirmDelete]);

  // Handle row click to expand/collapse details
  const handleRowClick = useCallback((categoriaDespesa) => {
    setExpandedRowId(expandedRowId === categoriaDespesa.id ? null : categoriaDespesa.id);
  }, [expandedRowId]);

  // Handle close modal
  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedCategoriaDespesa(null);
    refetchCategorias();
  }, [refetchCategorias]);

  // Define columns for the data table
  const columns = useMemo(() => [
    {
      header: 'Nome',
      accessor: 'nome',
      className: 'min-w-[200px]',
      render: (categoriaDespesa) => (
        <div className="font-medium text-primary">
          {categoriaDespesa.nome}
          {!categoriaDespesa.ativo && (
            <span className="ml-2 badge badge-sm badge-ghost">Inativo</span>
          )}
        </div>
      )
    },
    {
      header: 'Tipo de Despesa',
      accessor: 'tipoDespesa.nome',
      className: 'w-1/2',
      render: (categoriaDespesa) => (
        <div className="flex items-center">
          <FaTag className="text-secondary mr-1" size={12} />
          <span>{categoriaDespesa.tipoDespesa?.nome || 'N/A'}</span>
        </div>
      )
    }
  ], []);

  // Define expandable row configuration
  const expandableConfig = useMemo(() => ({
    isRowExpanded: (row) => row.id === expandedRowId,
    onRowClick: handleRowClick,
    renderExpandedContent: (categoriaDespesa) => (
      <div className="bg-base-200/30 p-4 rounded-md">
        <h4 className="font-medium text-base-content mb-2 flex items-center">
          <FaInfoCircle className="mr-2 text-primary" /> Detalhes da Categoria de Despesa
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm"><span className="font-medium">Nome:</span> {categoriaDespesa.nome}</p>
            <p className="text-sm"><span className="font-medium">Tipo de Despesa:</span> {categoriaDespesa.tipoDespesa?.nome || 'N/A'}</p>
            <p className="text-sm"><span className="font-medium">Status:</span> {categoriaDespesa.ativo ? 'Ativo' : 'Inativo'}</p>
          </div>
          <div>
            <p className="text-sm"><span className="font-medium">Data de Criação:</span> {categoriaDespesa.createdAt ? new Date(categoriaDespesa.createdAt).toLocaleDateString('pt-BR') : 'N/A'}</p>
            <p className="text-sm"><span className="font-medium">Última Atualização:</span> {categoriaDespesa.updatedAt ? new Date(categoriaDespesa.updatedAt).toLocaleDateString('pt-BR') : 'N/A'}</p>
          </div>
        </div>
      </div>
    )
  }), [expandedRowId, handleRowClick]);

  // Create custom search and filters with tipo despesa filter
  const customSearchAndFilters = useMemo(() => (
    <div className="flex items-center gap-2 w-full">
      {/* Search input */}
      <div className="relative flex-grow">
        <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
          <FaSearch className="text-gray-400 text-sm" />
        </div>
        <input
          type="text"
          placeholder="Buscar categorias de despesa..."
          className="input input-sm input-bordered w-full pl-7"
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Tipo Despesa filter */}
      {tiposDespesa && tiposDespesa.length > 0 && (
        <select
          className="select select-sm select-bordered min-w-[150px] max-w-[180px]"
          value={selectedTipoDespesa}
          onChange={(e) => setSelectedTipoDespesa(e.target.value)}
        >
          <option value="">Todos os Tipos</option>
          {tiposDespesa.map(tipo => (
            <option key={tipo.id} value={tipo.id}>{tipo.nome}</option>
          ))}
        </select>
      )}

      {/* Active filter toggle */}
      <button
        className={`btn btn-sm ${showOnlyActive ? 'btn-primary' : 'btn-outline'} whitespace-nowrap`}
        onClick={() => setShowOnlyActive(!showOnlyActive)}
      >
        {showOnlyActive ? 'Somente Ativos' : 'Todos'}
      </button>
    </div>
  ), [tiposDespesa, selectedTipoDespesa, showOnlyActive, setSearchQuery, setSelectedTipoDespesa, setShowOnlyActive]);

  return (
    <>
      <div className="flex justify-center">
        <div className="overflow-x-auto">
          <EnhancedDataTable
            data={filteredCategoriasDespesa}
            columns={columns}
            isLoading={isLoading}
            title="Categorias de Despesa"
            titleIcon={<FaTag size={24} />}
            subtitle="Gerencie as categorias de despesa do sistema"
            emptyMessage="Nenhuma categoria de despesa encontrada. Crie uma nova categoria de despesa para começar."
            onSearch={setSearchQuery}
            showActiveFilter={false} // We're handling this in customSearchAndFilters
            canCreate={canCreate}
            onCreateClick={handleNewCategoriaDespesa}
            createButtonLabel="Nova Categoria de Despesa"
            expandableConfig={expandableConfig}
            searchPlaceholder="Buscar categorias de despesa..."
            containerWidth="max-w-5xl"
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
              onDelete: handleDeleteClick,
              isDeleting,
              deleteLabel: 'Excluir'
            }}
          />
        </div>
      </div>

      {/* Modal for creating/editing categorias de despesa */}
      {isModalOpen && (
        <CategoriaDespesaModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          categoriaDespesa={selectedCategoriaDespesa}
          tiposDespesa={tiposDespesa}
          onSave={refetchCategorias}
          canCreate={canCreate}
          canEdit={canEdit}
        />
      )}
    </>
  );
}
