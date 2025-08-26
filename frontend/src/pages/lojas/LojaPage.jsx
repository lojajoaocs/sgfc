import React, { useState, useMemo, useCallback } from 'react';
import { FaInfoCircle, FaMapMarkerAlt, FaStore, FaBuilding, FaCalendarAlt } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useLojas } from '../../hooks/useLojas';
import { useCampanhas } from '../../hooks/useCampanhas';
import LojaModal from '../../components/modal/LojaModal';
import EnhancedDataTable from '../../components/common/EnhancedDataTable';
import { usePermissions } from '../../hooks/usePermissions';
import { confirmToastObject } from '../../utils/toastObject';
import { getCampaignIconComponent } from '../../utils/campaignIcons';

export default function LojaPage() {
  // State for UI controls
  const [searchQuery, setSearchQuery] = useState('');
  const [showOnlyActive, setShowOnlyActive] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedLojaId, setSelectedLojaId] = useState(null);
  const [expandedRowId, setExpandedRowId] = useState(null);

  // Get permissions
  const { checkPermission, user } = usePermissions();

  // Get lojas data and functions
  const {
    lojas,
    isLoading,
    isUpdating,
    isDeleting,
    refetchLojas,
    updateLoja,
    deleteLoja
  } = useLojas();

  // Get campanhas data
  const { campanhas, isLoading: isLoadingCampanhas } = useCampanhas();

  // Check permissions
  const canCreate = useMemo(() =>
    checkPermission(['CREATE_LOJA', 'ADMIN']),
    [checkPermission]
  );

  const canEdit = useMemo(() =>
    checkPermission(['EDIT_LOJA', 'ADMIN']),
    [checkPermission]
  );

  const canDelete = useMemo(() =>
    checkPermission(['DELETE_LOJA', 'ADMIN']),
    [checkPermission]
  );

  const canToggleActive = useMemo(() =>
    checkPermission(['TOGGLE_LOJA', 'ADMIN']),
    [checkPermission]
  );

  const hasFullAccess = useMemo(() =>
    checkPermission(['ALL-STORES', 'ADMIN']),
    [checkPermission]
  );

  // Filter lojas based on user permissions and UI filters
  const filteredLojas = useMemo(() => {
    if (!lojas) return [];

    // First filter by user permissions
    let filtered = lojas;

    // If user doesn't have full access, filter by their assigned stores
    if (!hasFullAccess && user && user.lojaFuncionarios) {
      const userStoreIds = user.lojaFuncionarios.map(lf => lf.loja_id);
      filtered = filtered.filter(loja => userStoreIds.includes(loja.id));
    }

    // Then apply UI filters
    return filtered.filter(loja => {
      // Filter by active status
      const matchesActive = !showOnlyActive || loja.ativo;

      // Filter by search query
      const matchesSearch = !searchQuery ||
        (loja.nome && loja.nome.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (loja.codigo && loja.codigo.toString().includes(searchQuery)) ||
        (loja.cidade && loja.cidade.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (loja.estado && loja.estado.toLowerCase().includes(searchQuery.toLowerCase()));

      return matchesActive && matchesSearch;
    });
  }, [lojas, showOnlyActive, searchQuery, hasFullAccess, user]);

  // Handle confirmed deletion
  const confirmDelete = useCallback(async (id) => {
    try {
      await deleteLoja(id);
      toast.success('Loja excluída com sucesso');
      refetchLojas();
    } catch (error) {
      console.error('Failed to delete loja:', error);
      toast.error('Falha ao excluir loja');
    }
  }, [deleteLoja, refetchLojas]);

  // Handle active status change
  const handleActiveChange = useCallback(async (loja) => {
    if (!canToggleActive) {
      toast.warning('Você não tem permissão para alterar o status');
      return;
    }

    try {
      await updateLoja({
        id: loja.id,
        ativo: !loja.ativo
      });
      toast.success('Status atualizado com sucesso');
      refetchLojas();
    } catch (error) {
      console.error('Failed to update status:', error);
      toast.error('Falha ao atualizar status');
    }
  }, [canToggleActive, updateLoja, refetchLojas]);

  // Handle edit loja
  const handleEditClick = useCallback((loja) => {
    if (!canEdit) {
      toast.warning('Você não tem permissão para editar lojas');
      return;
    }

    setSelectedLojaId(loja.id);
    setIsModalOpen(true);
  }, [canEdit]);

  // Handle new loja
  const handleNewLoja = useCallback(() => {
    if (!canCreate) {
      toast.warning('Você não tem permissão para criar lojas');
      return;
    }

    if (isLoadingCampanhas) {
      toast.info('Carregando dados de campanhas, aguarde um momento...');
      return;
    }

    setSelectedLojaId(null);
    setIsModalOpen(true);
  }, [canCreate, isLoadingCampanhas]);

  // Handle delete click to open confirmation toast
  const handleDeleteClick = useCallback((loja) => {
    if (!canDelete) {
      toast.warning('Você não tem permissão para excluir lojas');
      return;
    }

    // Use toast confirmation instead of modal
    toast.warn(
      <div>
        <p>Tem certeza que deseja excluir a loja "{loja.nome}"?</p>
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
              confirmDelete(loja.id);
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
  const handleRowClick = useCallback((loja) => {
    setExpandedRowId(expandedRowId === loja.id ? null : loja.id);
  }, [expandedRowId]);

  // Handle close modal
  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedLojaId(null);
    // No need to call refetchLojas here if it's already being invalidated in the mutation
  }, []);

  // Define columns for the data table
  const columns = useMemo(() => [
    {
      header: 'Código',
      accessor: 'codigo',
      className: 'min-w-[50px]',
      render: (loja) => loja.codigo || 'N/A'
    },
    {
      header: 'Nome',
      accessor: 'nome',
      className: 'min-w-[150px]',
      render: (loja) => (
        <div className="font-medium text-primary">
          {loja.nome}
          {!loja.ativo && (
            <span className="ml-2 badge badge-sm badge-ghost">Inativo</span>
          )}
        </div>
      )
    },
    {
      header: 'Cidade/UF',
      accessor: 'cidade',
      className: 'min-w-[150px]',
      render: (loja) => (
        <div className="flex items-center">
          <FaMapMarkerAlt className="text-secondary mr-1" size={12} />
          <span>{loja.cidade ? `${loja.cidade}/${loja.estado}` : 'N/A'}</span>
        </div>
      )
    },
    {
      header: 'Campanhas',
      accessor: 'campanhasCount',
      className: 'min-w-[50px]',
      render: (loja) => {
        const activeCampanhasCount = loja.lojaCampanhas
          ? loja.lojaCampanhas.filter(lc => lc.campanha && lc.campanha.ativo).length
          : 0;

        return (
          <div className="flex items-center justify-center">
            <span className="badge badge-info badge-md">{activeCampanhasCount}</span>
          </div>
        );
      }
    }
  ], []);

  // Define expandable row configuration
  const expandableConfig = useMemo(() => ({
    isRowExpanded: (row) => row.id === expandedRowId,
    onRowClick: handleRowClick,
    renderExpandedContent: (loja) => {
      // Use the lojaCampanhas directly from the loja object
      // Filter active campaigns from the loja's own lojaCampanhas array
      const activeCampanhas = loja.lojaCampanhas
        ?.filter(lc => lc.campanha && lc.campanha.ativo)
        .map(lc => lc.campanha) || [];
      // Force the component to use the latest data by adding a key
      const renderKey = `${loja.id}-${loja.updated_at}-${activeCampanhas.length}`;

      return (
        <div key={renderKey} className="bg-base-200/30 p-3 rounded-md text-xs">
          <h4 className="font-medium text-base-content mb-1 flex items-center text-sm">
            <FaInfoCircle className="mr-1 text-primary" size={14} /> Detalhes da Loja
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <div>
              <p className="text-xs"><span className="font-medium">Nome:</span> {loja.nome}</p>
              <p className="text-xs"><span className="font-medium">Código:</span> {loja.codigo || 'N/A'}</p>
              <p className="text-xs"><span className="font-medium">Endereço:</span> {loja.endereco || 'N/A'}</p>
              <p className="text-xs"><span className="font-medium">Cidade/UF:</span> {loja.cidade ? `${loja.cidade}/${loja.estado}` : 'N/A'}</p>
              <p className="text-xs"><span className="font-medium">CEP:</span> {loja.cep || 'N/A'}</p>
            </div>
            <div>
              <p className="text-xs"><span className="font-medium">Telefone:</span> {loja.telefone || 'N/A'}</p>
              <p className="text-xs"><span className="font-medium">Região:</span> {loja.regiao || 'N/A'}</p>
              <p className="text-xs"><span className="font-medium">Gerente:</span> {loja.gerente || 'N/A'}</p>
              <p className="text-xs"><span className="font-medium">Status:</span> <span className={loja.ativo ? 'text-success' : 'text-error'}>{loja.ativo ? 'Ativo' : 'Inativo'}</span></p>
              <p className="text-xs"><span className="font-medium">Data de Criação:</span> {loja.created_at ? new Date(loja.created_at).toLocaleDateString('pt-BR') : 'N/A'}</p>
              <p className="text-xs"><span className="font-medium">Última Atualização:</span> {loja.updated_at ? new Date(loja.updated_at).toLocaleDateString('pt-BR') : 'N/A'}</p>
            </div>
          </div>

          {/* Campanhas Ativas - Log before rendering */}
          {activeCampanhas.length > 0 && (
            <div className="mt-2">
              <h4 className="font-medium text-base-content mb-1 flex items-center text-sm">
                <FaCalendarAlt className="mr-1 text-primary" size={14} /> Campanhas Ativas ({activeCampanhas.length})
              </h4>
              <div className="overflow-x-auto">
                <table className="table table-xs table-compact">
                  <thead>
                  <tr className="text-xs">
                  <th className="py-1 min-w-[30]"></th>
                  <th className="py-1">Nome</th>
                  <th className="py-1">Início</th>
                  <th className="py-1">Fim</th>
                  <th className="py-1">Status</th>
                    <th className="py-1">Descrição</th>
                    </tr>
                           </thead>
                  <tbody>
                    {activeCampanhas.map(campanha => {
                      // Safely format dates to prevent "Invalid Date" display
                      const formatDate = (dateString) => {
                        try {
                          const date = new Date(dateString);
                          return isNaN(date.getTime()) ? 'Data inválida' : date.toLocaleDateString('pt-BR');
                        } catch (error) {
                          console.error('Error formatting date:', error);
                          return 'Data inválida';
                        }
                      };

                      // Use the correct property names: data_inicial and data_final
                      const inicioFormatted = formatDate(campanha.data_inicial);
                      const fimFormatted = formatDate(campanha.data_final);

                      // Check if campaign is expired (considering timezone)
                      const now = new Date();
                      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                      const campaignEndDate = new Date(campanha.data_final);
                      const campaignEnd = new Date(campaignEndDate.getFullYear(), campaignEndDate.getMonth(), campaignEndDate.getDate());
                      const isExpired = campaignEnd < today;

                      return (
                        <tr key={campanha.id} className="hover text-xs">
                          <td className="py-1">
                            {getCampaignIconComponent(campanha.nome, 14)}
                          </td>
                          <td className="py-1 font-medium">{campanha.nome}</td>
                          <td className="py-1">{inicioFormatted}</td>
                          <td className="py-1">{fimFormatted}</td>
                          <td className="py-1">
                            <div className="flex gap-1">
                              <span className="badge badge-success badge-xs">Ativa</span>
                              {isExpired && (
                                <span className="bg-yellow-100 text-yellow-700 badge badge-xs">Vencida</span>
                              )}
                            </div>
                          </td>
                          <td className="py-1 truncate max-w-[150px]">{campanha.descricao || 'N/A'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      );
    }
  }), [expandedRowId, handleRowClick]); // Remove campanhas dependency since we're using loja.lojaCampanhas


  const handleSaveLoja = useCallback((updatedData) => {
    // Refetch all necessary data
    refetchLojas();

    // If we have the updated data, update the expanded row if it's the same loja
    if (updatedData && expandedRowId === updatedData.id) {
      // Force a re-render of the expanded content by toggling and then setting back
      setExpandedRowId(null);

      // Use a slightly longer timeout to ensure data is refreshed
      setTimeout(() => {
        setExpandedRowId(updatedData.id);
      }, 100);
    }
  }, [refetchLojas, expandedRowId]);


  return (
    <>
      <div className="flex justify-center">
        <div className="overflow-x-auto">
          <EnhancedDataTable
            data={filteredLojas}
            columns={columns}
            isLoading={isLoading || isLoadingCampanhas}
            title="Lojas"
            titleIcon={<FaStore size={24} />}
            subtitle="Gerencie as lojas do sistema"
            emptyMessage="Nenhuma loja encontrada. Crie uma nova loja para começar."
            onSearch={setSearchQuery}
            showActiveFilter={true}
            activeFilterValue={showOnlyActive}
            onActiveFilterChange={setShowOnlyActive}
            canCreate={canCreate}
            onCreateClick={handleNewLoja}
            createButtonLabel="Nova Loja"
            expandableConfig={expandableConfig}
            searchPlaceholder="Buscar lojas..."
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

      {/* Modal for creating/editing lojas */}
      {isModalOpen && (
        <LojaModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          lojaId={selectedLojaId}
          onSave={handleSaveLoja}
          campanhas={campanhas}
          isLoadingCampanhas={isLoadingCampanhas}
          canCreate={canCreate}
          canEdit={canEdit}
          userStoreIds={hasFullAccess ? [] : (user?.lojaFuncionarios?.map(lf => lf.loja_id) || [])}
        />
      )}
    </>
  );
}

