import React, { useState } from 'react';
import { FaPlus, FaTrashAlt } from 'react-icons/fa';
import Table from '../../components/Table';
import Loading from '../../components/Loading';
import { toast } from "react-toastify";
import CampanhaModal from '../../components/modal/CampanhaModal';
import DeleteModal from '../../components/modal/DeleteModal';
import { useCampanhas } from '../../hooks/useCampanhas';
import { usePermissions } from '../../hooks/usePermissions';
import { formatDate } from '../../utils/formattDateCurrency';

export default function CampanhaPage() {
  // Use the useCampanhas hook
  const { 
    filteredCampanhas, 
    isLoading, 
    error,
    searchField, 
    searchQuery, 
    showActive,
    setSearchField,
    setSearchQuery,
    setShowActive,
    updateCampanhaStatus,
    deleteCampanha,
    refetchCampanhas
  } = useCampanhas();

  // Use the usePermissions hook - only destructure what we need
  const { checkPermission } = usePermissions();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCampanhaId, setSelectedCampanhaId] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [campaignToDelete, setCampaignToDelete] = useState(null);
  const [campaignNameToDelete, setCampaignNameToDelete] = useState("");

  // Show error toast if campanhas fetch fails
  if (error) {
    toast.error('Falha ao carregar campanhas');
  }

  const handleActiveChange = async (id, ativo) => {
    if (!checkPermission('ADMIN')) {
      toast.warning('Apenas administradores podem alterar o status');
      return;
    }
    
    try {
      await updateCampanhaStatus({ id, ativo });
    } catch (error) {
      console.error('Failed to update status:', error);
      toast.error('Falha ao atualizar status');
    }
  };

  const openDeleteModal = (id, name) => {
    if (!checkPermission('ADMIN')) {
      toast.warning('Apenas administradores podem excluir campanhas');
      return;
    }
    
    setCampaignToDelete(id);
    setCampaignNameToDelete(name);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteCampanha = async () => {
    if (!checkPermission('ADMIN')) {
      toast.warning('Apenas administradores podem excluir campanhas');
      return;
    }
    
    try {
      await deleteCampanha(campaignToDelete);
      setIsDeleteModalOpen(false);
    } catch (error) {
      console.error('Failed to delete campanha:', error);
      toast.error('Falha ao excluir campanha');
    }
  };
    
  const columns = [
    {
      header: 'Nome',
      accessor: 'nome',
    },
    {
      header: 'Descrição',
      accessor: 'descricao',
    },
    {
      header: 'Data Inicial',
      accessor: 'data_inicial',
      render: (row) => formatDate(row.data_inicial)
    },
    {
      header: 'Data Final',
      accessor: 'data_final',
      render: (row) => formatDate(row.data_final)
    },
    {
      header: 'Status',
      accessor: 'ativo',
      cellClassName: 'text-center',
      render: (row) => (
        <div className="flex items-center gap-2 justify-left w-[100px]">
          <span className={`px-2 py-1 rounded-full text-xs min-w-[60px] text-center ${row.ativo ? 'bg-success/20 text-success' : 'bg-error/20 text-error'}`}>
            {row.ativo ? 'Ativo' : 'Inativo'}
          </span>
          <input
            type="checkbox"
            className={`toggle ${row.ativo ? 'toggle-success' : 'toggle-error'}`}
            checked={row.ativo}
            onChange={() => handleActiveChange(row.id, !row.ativo)}
            onClick={(e) => e.stopPropagation()}
            disabled={!checkPermission('ADMIN')}
          />
        </div>
      )
    },
    {
      header: 'Ações',
      accessor: 'actions',
      cellClassName: 'text-center',
      render: (row) => (
        <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
          <button
            className={`btn btn-xs btn-ghost tooltip bg-error/20 text-error ${!checkPermission('ADMIN') ? 'opacity-50 cursor-not-allowed' : ''}`}
            data-tip="Deletar"
            onClick={() => openDeleteModal(row.id, row.nome)}
            disabled={!checkPermission('ADMIN') && !checkPermission('COD2')}
          >
            <FaTrashAlt className="w-4 h-4 text-error"/>
          </button>
        </div>
      )
    }
  ];

  const handleSearch = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleRowClick = (row) => {
    setSelectedCampanhaId(row.id);
    setIsModalOpen(true);
  };
 
  return (
    <div className="flex flex-col items-center justify-center mt-4 my-4">
      <h2 className="text-2xl font-bold my-4">Campanhas</h2>
      <button
        onClick={() => {
          setSelectedCampanhaId(null);
          setIsModalOpen(true);
        }}
        className="btn btn-primary mb-4 md:mb-0 bg-base-200 border-white hover:bg-white hover:border-base-200 hover:text-base-200"
      >
        <FaPlus className="mr-2" />
        Nova Campanha
      </button>

      <div className="flex flex-col md:flex-row gap-2 w-full md:w-auto my-4">
        <select
          value={searchField}
          onChange={(e) => setSearchField(e.target.value)}
          className="select select-bordered w-full md:w-32"
        >
          <option value="nome">Nome</option>
          <option value="descricao">Descrição</option>
        </select>

        <input
          type="text"
          value={searchQuery}
          onChange={handleSearch}
          placeholder="Buscar..."
          className="input input-bordered w-full md:w-64"
        />

        <label className="label cursor-pointer justify-start gap-2">
          <span className="label-text">Mostrar apenas ativos</span>
          <input
            type="checkbox"
            checked={showActive}
            onChange={(e) => setShowActive(e.target.checked)}
            className="checkbox checkbox-primary"
          />
        </label>
      </div>

      {isLoading ? (
        <Loading />
      ) : (
        <div className="overflow-x-auto">
          <Table
            columns={columns}
            data={filteredCampanhas}
            onRowClick={handleRowClick}
            className="w-full"
          />
        </div>
      )}

      <CampanhaModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedCampanhaId(null);
        }}
        campanhaId={selectedCampanhaId}
        onSave={refetchCampanhas}
      />
      
      <DeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteCampanha}
        title="Excluir Campanha"
        message={`Tem certeza que deseja excluir a campanha "${campaignNameToDelete}"? Esta ação não pode ser desfeita.`}
      />
    </div>
  );
}
