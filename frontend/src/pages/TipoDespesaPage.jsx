import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'react-toastify';
import { FaPlus } from 'react-icons/fa';
import DataTable from '../components/DataTable';
import TipoDespesaModal from '../components/TipoDespesaModal';
import { tipoDespesaService } from '../services/tipoDespesaService';
import { buildActionsColumn, buildStatusColumn } from '../utils/columnBuilder';
import { useDebounce } from '../hooks/useDebounce';
import PageTitle from '../components/PageTitle';

const TipoDespesaPage = () => {
  const { user } = useAuth();
  const [tiposDespesa, setTiposDespesa] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentTipoDespesa, setCurrentTipoDespesa] = useState(null);
  const [filteredTiposDespesa, setFilteredTiposDespesa] = useState([]);

  const debouncedSearch = useDebounce((term) => {
    if (!tiposDespesa) return;
    
    if (!term) {
      setFilteredTiposDespesa(tiposDespesa);
      return;
    }
    
    const filtered = tiposDespesa.filter(tipo => 
      tipo.nome.toLowerCase().includes(term.toLowerCase())
    );
    
    setFilteredTiposDespesa(filtered);
  }, 300);

  const handleSearchChange = (e) => {
    const term = e.target.value;
    setSearchTerm(term);
    debouncedSearch(term);
  };

  const fetchTiposDespesa = async () => {
    setIsLoading(true);
    try {
      const data = await tipoDespesaService.getAllTiposDespesa();
      setTiposDespesa(data);
      setFilteredTiposDespesa(data);
    } catch (error) {
      console.error('Error fetching tipos despesa:', error);
      toast.error('Erro ao carregar tipos de despesa');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTiposDespesa();
  }, []);

  const handleOpenModal = (id = null) => {
    if (id) {
      const tipoDespesa = tiposDespesa.find(tipo => tipo.id === id);
      setCurrentTipoDespesa(tipoDespesa);
    } else {
      setCurrentTipoDespesa(null);
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = (shouldRefresh = false) => {
    setIsModalOpen(false);
    setCurrentTipoDespesa(null);
    if (shouldRefresh) {
      fetchTiposDespesa();
    }
  };

  const handleStatusChange = async (id, currentStatus) => {
    try {
      await tipoDespesaService.updateTipoDespesaStatus(id, !currentStatus);
      toast.success(`Tipo de despesa ${currentStatus ? 'desativado' : 'ativado'} com sucesso`);
      fetchTiposDespesa();
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Erro ao atualizar status do tipo de despesa');
    }
  };

  const handleDelete = async (id, nome) => {
    if (window.confirm(`Tem certeza que deseja excluir o tipo de despesa "${nome}"?`)) {
      try {
        await tipoDespesaService.deleteTipoDespesa(id);
        toast.success('Tipo de despesa excluído com sucesso');
        fetchTiposDespesa();
      } catch (error) {
        console.error('Error deleting tipo despesa:', error);
        toast.error('Erro ao excluir tipo de despesa');
      }
    }
  };

  const permissionOptions = useMemo(() => ({
    isAdmin: user?.isAdmin,
    userCapabilities: user?.capacidades || [],
    requiredCapabilities: ['ADMIN', 'GERENCIAR_DESPESAS'],
    actionCapabilities: {
      edit: ['ADMIN', 'GERENCIAR_DESPESAS'],
      delete: ['ADMIN', 'GERENCIAR_DESPESAS'],
      status: ['ADMIN', 'GERENCIAR_DESPESAS']
    }
  }), [user]);

  const columns = useMemo(() => [
    {
      header: 'Nome',
      accessor: 'nome',
      className: 'min-w-[200px]'
    },
    buildStatusColumn(handleStatusChange, permissionOptions),
    buildActionsColumn(
      {
        onEdit: handleOpenModal,
        onDelete: handleDelete
      },
      permissionOptions
    )
  ], [permissionOptions]);

  return (
    <div className="container mx-auto p-4">
      <PageTitle title="Tipos de Despesa" />
      
      <div className="flex justify-between items-center mb-4">
        <div className="w-1/3">
          <input
            type="text"
            placeholder="Buscar tipo de despesa..."
            className="input input-bordered w-full"
            value={searchTerm}
            onChange={handleSearchChange}
          />
        </div>
        
        <button
          className="btn btn-primary"
          onClick={() => handleOpenModal()}
          disabled={!permissionOptions.isAdmin && !permissionOptions.userCapabilities.some(cap => 
            ['ADMIN', 'GERENCIAR_DESPESAS'].includes(cap)
          )}
        >
          <FaPlus className="mr-2" /> Novo Tipo de Despesa
        </button>
      </div>
      
      <DataTable
        data={filteredTiposDespesa}
        columns={columns}
        isLoading={isLoading}
        emptyMessage="Nenhum tipo de despesa encontrado"
      />
      
      {isModalOpen && (
        <TipoDespesaModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          tipoDespesa={currentTipoDespesa}
        />
      )}
    </div>
  );
};

export default TipoDespesaPage;
