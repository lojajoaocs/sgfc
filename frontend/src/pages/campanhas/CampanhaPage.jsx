import React, { useState, useMemo, useCallback } from 'react';
import { FaPlus, FaSearch, FaEye, FaEyeSlash, FaCalendarAlt } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useCampanhas } from '../../hooks/useCampanhas';
import CampanhaModal from '../../components/modal/CampanhaModal';
import EnhancedDataTable from '../../components/common/EnhancedDataTable';
import { usePermissions } from '../../hooks/usePermissions';
import { confirmToastObject } from '../../utils/toastObject';
import { formatDate } from '../../utils/formattDateCurrency';
import { getCampaignIconComponent } from '../../utils/campaignIcons';
import { useLojas } from '../../hooks/useLojas'; // Add this import
import AdvancedExportButtons from '../../components/export/AdvancedExportButtons'; // Add this import

export default function CampanhaPage() {
  // State for modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCampanhaId, setSelectedCampanhaId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showOnlyActive, setShowOnlyActive] = useState(true);

  // Get permissions
  const { checkPermission, user } = usePermissions();

  // Get campanhas data and functions
  const {
    campanhas,
    isLoading,
    isUpdating,
    isDeleting,
    refetchCampanhas,
    updateCampanha,
    deleteCampanha
  } = useCampanhas();

  // Get lojas data for export
  const { lojas } = useLojas();

  // Check permissions
  const canCreate = useMemo(() => checkPermission(['CREATE_CAMPANHA', 'ADMIN']), [checkPermission]);
  const canEdit = useMemo(() => checkPermission(['EDIT_CAMPANHA', 'ADMIN']), [checkPermission]);
  const canDelete = useMemo(() => checkPermission(['DELETE_CAMPANHA', 'ADMIN']), [checkPermission]);
  const canToggleActive = useMemo(() => checkPermission(['TOGGLE_CAMPANHA', 'ADMIN']), [checkPermission]);
  const hasFullAccess = useMemo(() => checkPermission(['ALL-CAMPANHAS', 'ADMIN']), [checkPermission]);
  const canExport = useMemo(() => checkPermission(['EXPORT_CAMPANHA', 'ADMIN']), [checkPermission]);

  // Filter campanhas based on user permissions
  const filteredCampanhas = useMemo(() => {
    if (!campanhas) return [];

    // First filter by user permissions
    let filtered = campanhas;

    // If user doesn't have full access, filter by their assigned stores' campaigns
    if (!hasFullAccess && user && user.lojaFuncionarios) {
      const userStoreIds = user.lojaFuncionarios.map(lf => lf.loja_id);
      filtered = filtered.filter(campanha =>
        campanha.lojaCampanhas &&
        campanha.lojaCampanhas.some(lc => userStoreIds.includes(lc.loja_id))
      );
    }

    // Then apply UI filters
    return filtered.filter(campanha => {
      // Filter by active status
      const matchesActive = !showOnlyActive || campanha.ativo;

      // Filter by search query
      const matchesSearch = !searchQuery ||
        (campanha.nome && campanha.nome.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (campanha.descricao && campanha.descricao.toLowerCase().includes(searchQuery.toLowerCase()));

      return matchesActive && matchesSearch;
    });
  }, [campanhas, showOnlyActive, searchQuery, hasFullAccess, user]);

  const isExpired = useCallback((dataFinal) => {
    if (!dataFinal) return false;

    // Create date objects for comparison
    const endDate = new Date(dataFinal);
    endDate.setHours(23, 59, 59, 999); // Set to end of day

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(23, 59, 59, 999); // Set to end of yesterday

    return endDate <= yesterday;
  }, []);

  // Handle row click
  const handleRowClick = useCallback((campanha) => {
    if (!canEdit) {
      toast.warning('Você não tem permissão para editar campanhas');
      return;
    }

    // Check if user has permission for this campaign
    if (!hasFullAccess && user && user.lojaFuncionarios) {
      const userStoreIds = user.lojaFuncionarios.map(lf => lf.loja_id);
      const userHasAccessToCampanha = campanha.lojaCampanhas &&
        campanha.lojaCampanhas.some(lc => userStoreIds.includes(lc.loja_id));

      if (!userHasAccessToCampanha) {
        toast.warning('Você não tem permissão para editar esta campanha');
        return;
      }
    }

    setSelectedCampanhaId(campanha.id);
    setIsModalOpen(true);
  }, [canEdit, hasFullAccess, user]);

  // Handle add button click
  const handleAddClick = useCallback(() => {
    if (!canCreate) {
      toast.warning('Você não tem permissão para criar campanhas');
      return;
    }

    setSelectedCampanhaId(null);
    setIsModalOpen(true);
  }, [canCreate]);

  // Handle toggle active
  const handleToggleActive = useCallback(async (campanha) => {
    if (!canToggleActive) {
      toast.warning('Você não tem permissão para alterar o status de campanhas');
      return;
    }

    // Check if user has permission for this campaign
    if (!hasFullAccess && user && user.lojaFuncionarios) {
      const userStoreIds = user.lojaFuncionarios.map(lf => lf.loja_id);
      const userHasAccessToCampanha = campanha.lojaCampanhas &&
        campanha.lojaCampanhas.some(lc => userStoreIds.includes(lc.loja_id));

      if (!userHasAccessToCampanha) {
        toast.warning('Você não tem permissão para alterar o status desta campanha');
        return;
      }
    }

    try {
      await updateCampanha({
        id: campanha.id,
        ativo: !campanha.ativo
      });
      toast.success(`Campanha ${!campanha.ativo ? 'ativada' : 'desativada'} com sucesso`);
      refetchCampanhas();
    } catch (error) {
      toast.error('Erro ao alterar status da campanha', error);
    }
  }, [canToggleActive, updateCampanha, refetchCampanhas, hasFullAccess, user]);

  // Confirm delete function using toast
  const confirmDelete = useCallback(async (id) => {
    try {
      await deleteCampanha(id);
      toast.success('Campanha excluída com sucesso');
      refetchCampanhas();
    } catch (error) {
      console.error('Failed to delete campanha:', error);
      toast.error('Falha ao excluir campanha');
    }
  }, [deleteCampanha, refetchCampanhas]);

  // Handle delete
  const handleDeleteCampanha = useCallback((campanha) => {
    if (!canDelete) {
      toast.warning('Você não tem permissão para excluir campanhas');
      return;
    }

    // Check if user has permission for this campaign
    if (!hasFullAccess && user && user.lojaFuncionarios) {
      const userStoreIds = user.lojaFuncionarios.map(lf => lf.loja_id);
      const userHasAccessToCampanha = campanha.lojaCampanhas &&
        campanha.lojaCampanhas.some(lc => userStoreIds.includes(lc.loja_id));

      if (!userHasAccessToCampanha) {
        toast.warning('Você não tem permissão para excluir esta campanha');
        return;
      }
    }

    // Use toast for confirmation instead of modal
    toast.warn(
      <div>
        <p>Tem certeza que deseja excluir a campanha "{campanha.nome}"?</p>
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
              confirmDelete(campanha.id); // Then call the delete function
            }}
          >
            Excluir
          </button>
        </div>
      </div>,
      confirmToastObject
    );
  }, [canDelete, confirmDelete, hasFullAccess, user]);

  // Handle modal close
  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedCampanhaId(null);
  }, []);

  // Handle save
  const handleSave = useCallback(() => {
    refetchCampanhas();
    setIsModalOpen(false);
    setSelectedCampanhaId(null);
  }, [refetchCampanhas]);

  // Define columns for the data table
  const columns = useMemo(() => [
    {
      header: '',
      accessor: 'icon',
      className: 'w-10',
      render: (campanha) => getCampaignIconComponent(campanha.nome, 18)
    },
    {
      header: 'Nome',
      accessor: 'nome',
      className: 'min-w-[100px]',
      render: (campanha) => (
        <div className="font-medium text-primary">
          {campanha.nome}
          {!campanha.ativo && (
            <span className="ml-2 badge badge-sm badge-ghost">Inativo</span>
          )}
          {campanha.ativo && isExpired(campanha.data_final) && (
            <span className="ml-2 badge badge-sm badge-warning">Vencida</span>
          )}
        </div>
      )
    },
    {
      header: 'Descrição',
      accessor: 'descricao',
      className: 'min-w-[100px]',
      render: (campanha) => (
        <div className="text-sm text-white truncate max-w-xs">
          {campanha.descricao || 'Sem descrição'}
        </div>
      )
    },
    {
      header: 'Data Início',
      accessor: 'data_inicial', // Changed from data_inicio to data_inicial
      className: 'min-w-[28px]',
      render: (campanha) => formatDate(campanha.data_inicial) // Changed from data_inicio to data_inicial
    },
    {
      header: 'Data Fim',
      accessor: 'data_final', // Changed from data_fim to data_final
      className: 'min-w-[28px]',
      render: (campanha) => formatDate(campanha.data_final) // Changed from data_fim to data_final
    },
    {
      header: 'Lojas',
      accessor: 'lojaCampanhas',
      className: 'min-w-[20px]',
      render: (campanha) => {
        const count = campanha.lojaCampanhas?.length || 0;
        return (
          <div className="text-center">
            <span className="badge badge-info badge-sm">{count}</span>
          </div>
        );
      }
    }
  ], [isExpired]);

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
          placeholder="Buscar campanhas..."
          className="input input-sm input-bordered w-full pl-7"
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Active filter toggle */}
      <button
        className={`btn btn-sm ${showOnlyActive ? 'btn-primary' : 'btn-outline'} whitespace-nowrap`}
        onClick={() => setShowOnlyActive(!showOnlyActive)}
      >
        {showOnlyActive ? (
          <>
            <FaEye className="mr-1" size={12} />
            Somente Ativas
          </>
        ) : (
          <>
            <FaEyeSlash className="mr-1" size={12} />
            Todas
          </>
        )}
      </button>

      {/* Add Export Buttons */}
      <div className="ml-auto">
        <AdvancedExportButtons
          data={filteredCampanhas}
          fileName="campanhas"
          title="Relatório de Campanhas"
          type="campanhas"
          disabled={isLoading || filteredCampanhas.length === 0 || !canExport}
          filterParams={{
            showOnlyActive: showOnlyActive,
            searchQuery: searchQuery
          }}
          initialServerSide={true}
          showOptions={true}
          lojas={lojas}
        />
      </div>
    </div>
  ), [showOnlyActive, filteredCampanhas, isLoading, lojas, canExport, searchQuery]);

  return (
    <>
      <div className="flex justify-center px-2">
        <div className="overflow-hidden">
          <EnhancedDataTable
            data={filteredCampanhas}
            columns={columns}
            isLoading={isLoading}
            title="Campanhas"
            titleIcon={<FaCalendarAlt size={24} />}
            subtitle="Gerencie as campanhas do sistema"
            emptyMessage="Nenhuma campanha encontrada. Crie uma nova campanha para começar."
            onRowClick={handleRowClick}
            showActiveFilter={false}
            canCreate={canCreate}
            onCreateClick={handleAddClick}
            createButtonLabel="Nova Campanha"
            searchPlaceholder="Buscar campanhas..."
            containerWidth="max-w-5xl"
            createButtonPosition="top"
            customSearchAndFilters={customSearchAndFilters}
            getRowClassName={(row) => isExpired(row.data_final) && row.ativo ? 'bg-warning bg-opacity-20' : ''}
            actions={{
              canToggleActive,
              onToggleActive: handleToggleActive,
              isUpdatingStatus: isUpdating,
              activeField: 'ativo',

              canEdit,
              onEdit: handleRowClick,
              editLabel: 'Editar',

              canDelete,
              onDelete: handleDeleteCampanha,
              isDeleting,
              deleteLabel: 'Excluir'
            }}
          />
        </div>
      </div>

      {/* Modal for creating/editing campanhas */}
      {isModalOpen && (
        <CampanhaModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          campanha={selectedCampanhaId ? campanhas.find(c => c.id === selectedCampanhaId) : null}
          onSave={handleSave}
          canCreate={canCreate}
          canEdit={canEdit}
          hasFullAccess={hasFullAccess}
          userStoreIds={hasFullAccess ? [] : (user?.lojaFuncionarios?.map(lf => lf.loja_id) || [])}
        />
      )}
    </>
  );
}

