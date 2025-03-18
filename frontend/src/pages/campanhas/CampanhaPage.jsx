import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { FaPlus, FaTrash, FaTrashAlt  } from 'react-icons/fa';
import { instance } from '../../services/axios';
import Table from '../../components/Table';
import Loading from '../../components/Loading';
import { toast } from "react-toastify";
import CampanhaModal from '../../components/modal/CampanhaModal';
import { errorToastObject } from '../../utils/toastObject';
import { userService } from '../../services/userService';
import DeleteModal from '../../components/modal/DeleteModal';
import { capacidades } from '../../utils/capacidades';

export default function CampanhaPage() {
  const [campanhas, setCampanhas] = useState([]);
  const [filteredCampanhas, setFilteredCampanhas] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchField, setSearchField] = useState('nome');
  const [searchQuery, setSearchQuery] = useState('');
  const [showActive, setShowActive] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCampanhaId, setSelectedCampanhaId] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [campaignToDelete, setCampaignToDelete] = useState(null);
  const [campaignNameToDelete, setCampaignNameToDelete] = useState("");
  const [capacidadesArray, setCapacidadesArray] = useState([]);

  useEffect(() => {
    fetchCampanhas();
    checkAdminStatus();
  }, []);

  const checkAdminStatus = async () => {
    try {
      const response = await userService.checkIsAdmin() 
      console.log('Check is admin Campanha ',response.data.isAdmin)
      setIsAdmin(response.data || false);
      setCapacidadesArray(capacidades(response.data?.user?.capacidades))
    } catch (error) {
      console.error('Failed to check admin status:', error);
      setIsAdmin(false);
    }
  };

  const fetchCampanhas = async () => {
    try {
      const response = await instance.get('campanha/all');
      if(response.data.length === 0) {
        toast.warning('Nenhuma campanha encontrada, cadastre uma camapnha primeiro');
        return;
      }
      setCampanhas(response.data);
      setFilteredCampanhas(response.data);
    } catch (error) {
      console.error('Failed to fetch campanhas:', error);
      toast('Failed to fetch campanhas', errorToastObject, 4000);
    } finally {
      setIsLoading(false);
    }
  };

  const handleActiveChange = useCallback(async (id, ativo) => {
    if (!isAdmin) {
      toast.warning('Apenas administradores podem alterar o status');
      return;
    }
    
    try {
      await instance.put('campanha/update/id', {
        id,
        ativo
      });
      fetchCampanhas();
      toast.success('Status atualizado com sucesso');
    } catch (error) {
      console.error('Failed to update status:', error);
      toast.error('Falha ao atualizar status');
    }
  }, [isAdmin]);

  const openDeleteModal = (id, name) => {
    if (!isAdmin) {
      toast.warning('Apenas administradores podem excluir campanhas');
      return;
    }
    
    setCampaignToDelete(id);
    setCampaignNameToDelete(name);
    setIsDeleteModalOpen(true);
  };


  const handleDeleteCampanha = async () => {
    if (!isAdmin) {
      toast.warning('Apenas administradores podem excluir campanhas');
      return;
    }
    
    try {
      await instance.delete('campanha/delete', { data: { id: campaignToDelete } });
      toast.success('Campanha excluída com sucesso');
      fetchCampanhas();
      setIsDeleteModalOpen(false);
    } catch (error) {
      console.error('Failed to delete campanha:', error);
      toast.error('Falha ao excluir campanha');
    }
  };
    
  const columns = useMemo(() => [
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
      render: (row) => new Date(row.data_inicial).toLocaleDateString('pt-BR')
    },
    {
      header: 'Data Final',
      accessor: 'data_final',
      render: (row) => new Date(row.data_final).toLocaleDateString('pt-BR')
    },
    {
      header: 'Status',
      accessor: 'ativo',
      cellClassName: 'text-center',
      render: (row) => (
        <div className="flex items-center gap-2 justify-left  w-[100px]">
          <span className={`px-2 py-1 rounded-full text-xs min-w-[60px] text-center ${row.ativo ? 'bg-success/20 text-success' : 'bg-error/20 text-error'}`}>
            {row.ativo ? 'Ativo' : 'Inativo'}
          </span>
          <input
            type="checkbox"
            className={`toggle ${row.ativo ? 'toggle-success' : 'toggle-error'}`}
            checked={row.ativo}
            onChange={() => handleActiveChange(row.id, !row.ativo)}
            onClick={(e) => e.stopPropagation()}
            disabled={!isAdmin}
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
            className={`btn btn-xs btn-ghost tooltip bg-error/20 text-error ${!isAdmin ? 'opacity-50 cursor-not-allowed' : ''}`}
            data-tip="Deletar"
            onClick={() => openDeleteModal(row.id, row.nome)}
            disabled={!isAdmin && !(capacidadesArray?.includes('COD2'))}
          >
            <FaTrashAlt className="w-4 h-4 text-error"/>
          </button>
        </div>
      )
    }
  ], [handleActiveChange, isAdmin]);

  const useDebounce = (callback, delay) => {
    const timeoutRef = useRef(null);

    return (...args) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        callback(...args);
      }, delay);
    };
  };

  const debouncedSearch = useCallback(
    useDebounce((query, field) => {
      let filtered = campanhas;
      if (query) {
        filtered = campanhas.filter(campanha =>
          campanha[field].toLowerCase().includes(query.toLowerCase())
        );
      }
      if (showActive) {
        filtered = filtered.filter(campanha => campanha.ativo);
      }
      setFilteredCampanhas(filtered);
    }, 300),
    [campanhas, showActive]
  );

  const handleSearch = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    debouncedSearch(query, searchField);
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
              onChange={(e) => {
                setShowActive(e.target.checked);
                // Immediate filter before debounce
                const filtered = e.target.checked 
                  ? filteredCampanhas.filter(campanha => campanha.ativo)
                  : campanhas;
                setFilteredCampanhas(filtered);
              }}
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
          onSave={() => {
            fetchCampanhas();
            setIsModalOpen(false);
          }}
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
