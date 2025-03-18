import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { FaPlus, FaTrashAlt } from 'react-icons/fa';
import { instance } from '../../services/axios';
import Table from '../../components/Table';
import Loading from '../../components/Loading';
import { toast } from "react-toastify";
import LojaModal from '../../components/modal/LojaModal';
import DeleteModal from '../../components/modal/DeleteModal';
import { errorToastObject } from '../../utils/toastObject';
import {userService} from '../../services/userService';
import { capacidades } from '../../utils/capacidades';

export default function LojaPage() {
  const [lojas, setLojas] = useState([]);
  const [filteredLojas, setFilteredLojas] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchField, setSearchField] = useState('nome');
  const [searchQuery, setSearchQuery] = useState('');
  const [showActive, setShowActive] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedLojaId, setSelectedLojaId] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [lojaToDelete, setLojaToDelete] = useState(null);
  const [lojaNameToDelete, setLojaNameToDelete] = useState("");
  const [campanhas, setCampanhas] = useState([]);
  const [capacidadesArray, setCapacidadesArray] = useState([]);

  // Define the region display mapping
  const regionDisplay = {
    Norte: 'Norte',
    Nordeste: 'Nordeste',
    Centro_Oeste: 'Centro-Oeste',
    Sudeste: 'Sudeste',
    Sul: 'Sul'
  };

  useEffect(() => {
    fetchLojas();
    checkAdminStatus();
    fetchCampanhas();
  }, []);

  

  const checkAdminStatus = async () => {
    try {
      const response = await userService.checkIsAdmin();
      console.log('Check is admin Loja', response.data);
      setIsAdmin(response.data?.isAdmin || false);
      if(response.data?.user?.capacidades)
        setCapacidadesArray(capacidades(response.data?.user?.capacidades))
    } catch (error) {
      console.error('Failed to check admin status:', error);
      setIsAdmin(false);
    }
  };

  const fetchCampanhas = async () => {
    try {
      const response = await instance.get('campanha/all');
      setCampanhas(response.data);
    } catch (error) {
      console.error('Failed to fetch campanhas:', error);
      toast.error('Failed to fetch campanhas', errorToastObject);
    }
  };

  const fetchLojas = async () => {
    try {
      const response = await instance.get('loja/all');
      setLojas(response.data);
      setFilteredLojas(response.data);
    } catch (error) {
      console.error('Failed to fetch lojas:', error);
      toast.error('Failed to fetch lojas', errorToastObject);
    } finally {
      setIsLoading(false);
    }
  };

  const handleActiveChange = useCallback(async (id, ativo) => {
    if (!isAdmin && !capacidadesArray.includes('COD2')) {
      toast.warning('Você não tem permissão para alterar o status');
      return;
    }
    
    try {
      await instance.put('loja/update/id', {
        id,
        ativo: !ativo
      });
      fetchLojas();
      toast.success('Status atualizado com sucesso');
    } catch (error) {
      console.error('Failed to update status:', error);
      toast.error('Falha ao atualizar status');
    }
  }, [isAdmin, capacidadesArray]);

  const openDeleteModal = (id, nome) => {
    if (!isAdmin && !capacidadesArray.includes('COD2')) {
      toast.warning('Você não tem permissão para excluir lojas');
      return;
    }
    
    setLojaToDelete(id);
    setLojaNameToDelete(nome);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteLoja = async () => {
    if (!isAdmin && !capacidadesArray.includes('COD2')) {
      toast.warning('Você não tem permissão para excluir lojas');
      return;
    }
    
    try {
      await instance.delete('loja/delete', { data: { id: lojaToDelete } });
      toast.success('Loja excluída com sucesso');
      fetchLojas();
      setIsDeleteModalOpen(false);
    } catch (error) {
      console.error('Failed to delete loja:', error);
      toast.error('Falha ao excluir loja');
    }
  };
    
  const columns = useMemo(() => {
    if (!lojas.length) return [];

    // Define fields to hide from the table
    const hiddenFields = ['id', 'created_at', 'updated_at', 'campanha_id', 'endereco', 'cidade', 'estado','colaboradores', 'vendasDiretas','pontosExtras','registrosCaixas', 'registrosDespesas','metas'];

    // Define custom headers for better display
    const customHeaders = {
      codigo: 'Código',
      nome: 'Nome',
      endereco: 'Endereço',
      cidade: 'Cidade',
      estado: 'Estado',
      regiao: 'Região',
      campanha: 'Campanha',
      ativo: 'Status'
    };

    // Generate columns dynamically from the data
    const dynamicColumns = Object.keys(lojas[0])
      .filter(key => !hiddenFields.includes(key))
      .map(key => {
        if (key === 'regiao') {
          return {
            header: customHeaders[key] || key.charAt(0).toUpperCase() + key.slice(1),
            accessor: key,
            render: (row) => regionDisplay[row.regiao] || 'N/A'
          };
        } else if (key === 'campanha') {
          return {
            header: customHeaders[key] || key.charAt(0).toUpperCase() + key.slice(1),
            accessor: key,
            render: (row) => row.campanha?.nome || 'N/A'
          };
        } else if (key === 'ativo') {
          return {
            header: customHeaders[key] || key.charAt(0).toUpperCase() + key.slice(1),
            accessor: key,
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
                  onChange={() => handleActiveChange(row.id, row.ativo)}
                  onClick={(e) => e.stopPropagation()}
                  disabled={!isAdmin && !capacidadesArray.includes('COD2')}
                />
              </div>
            )
          };
        } else {
          return {
            header: customHeaders[key] || key.charAt(0).toUpperCase() + key.slice(1),
            accessor: key,
          };
        }
      });

    // Add actions column
    const actionsColumn = {
      header: 'Ações',
      accessor: 'actions',
      cellClassName: 'text-center',
      render: (row) => (
        <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
          <button
           className={`btn btn-xs btn-ghost tooltip bg-error/20 text-error ${!isAdmin ? 'opacity-50 cursor-not-allowed' : ''}`}
            data-tip="Deletar"
            onClick={() => {openDeleteModal(row.id, row.nome)}}
            disabled={!isAdmin && !capacidadesArray.includes('COD2')}
          >
            <FaTrashAlt />
          </button>
        </div>
      )
    };

    return [...dynamicColumns, actionsColumn];
  }, [lojas, handleActiveChange, isAdmin, capacidadesArray]);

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
      let filtered = lojas;
      if (query) {
        filtered = lojas.filter(loja =>
          String(loja[field] || '').toLowerCase().includes(query.toLowerCase())
        );
      }
      if (showActive) {
        filtered = filtered.filter(loja => loja.ativo);
      }
      setFilteredLojas(filtered);
    }, 300),
    [lojas, showActive]
  );

  const handleSearch = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    debouncedSearch(query, searchField);
  };

  const handleRowClick = (row) => {
    setSelectedLojaId(row.id);
    setIsModalOpen(true);
  };

  return (
    <div className="flex flex-col items-center justify-center mt-4 my-4">
      <h2 className="text-2xl font-bold my-4">Lojas</h2>
      <button
        onClick={() => {
          setSelectedLojaId(null);
          setIsModalOpen(true);
        }}
        className="btn btn-primary mb-4 md:mb-0 bg-base-200 border-white hover:bg-white hover:border-base-200 hover:text-base-200"
      >
        <FaPlus className="mr-2" />
        Nova Loja
      </button>

      <div className="flex flex-col md:flex-row gap-2 w-full md:w-auto my-4">
        <select
          value={searchField}
          onChange={(e) => setSearchField(e.target.value)}
          className="select select-bordered w-full md:w-32"
        >
          <option value="codigo">Código</option>
          <option value="nome">Nome</option>
          {/* <option value="cidade">Cidade</option>
          <option value="estado">Estado</option> */}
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
                ? filteredLojas.filter(loja => loja.ativo)
                : lojas;
              setFilteredLojas(filtered);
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
            data={filteredLojas}
            onRowClick={handleRowClick}
            className="w-full"
          />
        </div>
      )}

      <LojaModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedLojaId(null);
        }}
        lojaId={selectedLojaId}
        onSave={() => {
          fetchLojas();
          setIsModalOpen(false);
        }}
        campanhas={campanhas}
      />
      
      <DeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteLoja}
        title="Excluir Loja"
        message={`Tem certeza que deseja excluir a loja "${lojaNameToDelete}"? Esta ação não pode ser desfeita.`}
      />
    </div>
  );
}


