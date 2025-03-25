import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { FaPlus, FaTrashAlt } from 'react-icons/fa';
import { instance } from '../../services/axios';
import Table from '../../components/Table';
import Loading from '../../components/Loading';
import { toast } from "react-toastify";
import { errorToastObject } from '../../utils/toastObject';
import FuncaoModal from '../../components/modal/FuncaoModal';
import DeleteModal from '../../components/modal/DeleteModal';
import { capacidades } from '../../utils/capacidades';
import { userService } from '../../services/userService';

export default function FuncaoPage() {
  const [funcoes, setFuncoes] = useState([]);
  const [filteredFuncoes, setFilteredFuncoes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchField, setSearchField] = useState('nome');
  const [searchQuery, setSearchQuery] = useState('');
  const [showActive, setShowActive] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedFuncaoId, setSelectedFuncaoId] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [funcaoToDelete, setFuncaoToDelete] = useState(null);
  const [funcaoNameToDelete, setFuncaoNameToDelete] = useState("");
  const [capacidadesArray, setCapacidadesArray] = useState([]);

  useEffect(() => {
    fetchFuncoes();
    checkAdminStatus();
  }, []);

  const checkAdminStatus = async () => {
    try {
      const response = await userService.checkIsAdmin();
      console.log('Check is admin Funcao', response.data);
      setIsAdmin(response.data?.isAdmin || false);
      if (response.data?.user?.capacidades)
        setCapacidadesArray(capacidades(response.data?.user?.capacidades));
    } catch (error) {
      console.error('Failed to check admin status:', error);
      setIsAdmin(false);
    }
  };

  const fetchFuncoes = async () => {
    try {
      const response = await instance.get('funcao/all');
      setFuncoes(response.data);
      setFilteredFuncoes(response.data);
    } catch (error) {
      console.error('Failed to fetch funcoes:', error);
      toast.error('Failed to fetch funcoes', errorToastObject);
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
      await instance.put('funcao/update/id', {
        id,
        ativo: !ativo
      });
      fetchFuncoes();
      toast.success('Status atualizado com sucesso');
    } catch (error) {
      console.error('Failed to update status:', error);
      toast.error('Falha ao atualizar status');
    }
  }, [isAdmin, capacidadesArray]);

  const openDeleteModal = (id, nome) => {
    if (!isAdmin && !capacidadesArray.includes('COD2')) {
      toast.warning('Você não tem permissão para excluir funções');
      return;
    }

    setFuncaoToDelete(id);
    setFuncaoNameToDelete(nome);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteFuncao = async () => {
    if (!isAdmin && !capacidadesArray.includes('COD2')) {
      toast.warning('Você não tem permissão para excluir funções');
      return;
    }

    try {
      await instance.delete('funcao/delete/id', { data: { id: funcaoToDelete } });
      toast.success('Função excluída com sucesso');
      fetchFuncoes();
      setIsDeleteModalOpen(false);
    } catch (error) {
      console.error('Failed to delete funcao:', error);
      toast.error('Falha ao excluir função');
    }
  };

  const columns = useMemo(() => {
    if (!funcoes.length) return [];

    // Define fields to hide from the table
    const hiddenFields = ['id', 'created_at', 'updated_at', 'lojasColaboradores', 'vendasDiretasColaboradores', 'pontosExtrasColaboradores','codigo'];

    // Define custom headers for better display
    const customHeaders = {
      nome: 'Nome',
      codigo: 'Código',
      nivel_acesso: 'Nível de Acesso',
      ativo: 'Status'
    };

    // Format text function to capitalize first letter and replace underscores with spaces
    const formatText = (text) => {
      if (!text) return '';
      // Replace underscores with spaces and convert to lowercase
      const textWithSpaces = text.toLowerCase().replace(/_/g, ' ');
      // Capitalize first letter
      return textWithSpaces.charAt(0).toUpperCase() + textWithSpaces.slice(1);
    };

    // Generate columns dynamically from the data
    const dynamicColumns = Object.keys(funcoes[0])
      .filter(key => !hiddenFields.includes(key))
      .map(key => {
        if (key === 'ativo') {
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
        } else if (key === 'nivel_acesso') {
          return {
            header: customHeaders[key] || key.charAt(0).toUpperCase() + key.slice(1),
            accessor: key,
            render: (row) => formatText(row[key])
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
            onClick={() => { openDeleteModal(row.id, row.nome) }}
            disabled={!isAdmin && !capacidadesArray.includes('COD2')}
          >
            <FaTrashAlt />
          </button>
        </div>
      )
    };

    return [...dynamicColumns, actionsColumn];
  }, [funcoes, handleActiveChange, isAdmin, capacidadesArray]);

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
      let filtered = funcoes;
      if (query) {
        filtered = funcoes.filter(funcao =>
          String(funcao[field] || '').toLowerCase().includes(query.toLowerCase())
        );
      }
      if (showActive) {
        filtered = filtered.filter(funcao => funcao.ativo);
      }
      setFilteredFuncoes(filtered);
    }, 300),
    [funcoes, showActive]
  );

  const handleSearch = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    debouncedSearch(query, searchField);
  };

  const handleRowClick = (row) => {
    setSelectedFuncaoId(row.id);
    setIsModalOpen(true);
  };

  return (
    <div className="flex flex-col items-center justify-center mt-4 my-4">
      <h2 className="text-2xl font-bold my-4">Funções</h2>
      <button
        onClick={() => {
          setSelectedFuncaoId(null);
          setIsModalOpen(true);
        }}
        className="btn btn-primary mb-4 md:mb-0 bg-base-200 border-white hover:bg-white hover:border-base-200 hover:text-base-200"
      >
        <FaPlus className="mr-2" />
        Nova Função
      </button>

      <div className="flex flex-col md:flex-row gap-2 w-full md:w-auto my-4">
        <select
          value={searchField}
          onChange={(e) => setSearchField(e.target.value)}
          className="select select-bordered w-full md:w-32"
        >
          <option value="nome">Nome</option>
          <option value="codigo">Código</option>
          <option value="nivel_acesso">Nível de Acesso</option>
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
                ? filteredFuncoes.filter(funcao => funcao.ativo)
                : funcoes;
              setFilteredFuncoes(filtered);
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
            data={filteredFuncoes}
            onRowClick={handleRowClick}
            className="w-full"
          />
        </div>
      )}

      <FuncaoModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedFuncaoId(null);
        }}
        funcaoId={selectedFuncaoId}
        onSave={() => {
          fetchFuncoes();
          setIsModalOpen(false);
        }}
      />

      <DeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteFuncao}
        title="Excluir Função"
        message={`Tem certeza que deseja excluir a função "${funcaoNameToDelete}"? Esta ação não pode ser desfeita.`}
      />
    </div>
  );
}
