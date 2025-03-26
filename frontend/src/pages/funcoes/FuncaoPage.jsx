import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { FaPlus } from 'react-icons/fa';
import DataTable from '../../components/common/DataTable';
import Loading from '../../components/Loading';
import FuncaoModal from '../../components/modal/FuncaoModal';
import ConfirmationModal from '../../components/modal/ConfirmationModal';
import { instance } from '../../services/axios';
import { toast } from "react-toastify";
import { errorToastObject } from '../../utils/toastObject';
import { capacidades } from '../../utils/capacidades';
import { userService } from '../../services/userService';
import { useDebounce } from '../../hooks/useDebounce';

export default function FuncaoPage() {
  const [funcoes, setFuncoes] = useState([]);
  const [filteredFuncoes, setFilteredFuncoes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showOnlyActive, setShowOnlyActive] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedFuncaoId, setSelectedFuncaoId] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [funcaoToDelete, setFuncaoToDelete] = useState(null);
  const [funcaoNameToDelete, setFuncaoNameToDelete] = useState("");
  const [capacidadesArray, setCapacidadesArray] = useState([]);

  // Wrap fetchFuncoes in useCallback to maintain reference stability
  const fetchFuncoes = useCallback(async () => {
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
  }, []);

  useEffect(() => {
    fetchFuncoes();
    checkAdminStatus();
  }, [fetchFuncoes]);

  const checkAdminStatus = async () => {
    try {
      const response = await userService.checkIsAdmin();
      setIsAdmin(response.data?.isAdmin || false);
      if (response.data?.user?.capacidades)
        setCapacidadesArray(capacidades(response.data?.user?.capacidades));
    } catch (error) {
      console.error('Failed to check admin status:', error);
      setIsAdmin(false);
    }
  };

  // Create a more flexible checkPermission function that accepts specific capabilities
  const checkPermission = useCallback((requiredCapabilities = ['COD2']) => {
    if (isAdmin) return true; // Admin always has all permissions
    
    // Check if user has any of the required capabilities
    return requiredCapabilities.some(cap => capacidadesArray.includes(cap));
  }, [isAdmin, capacidadesArray]);

  // Update the handleActiveChange function with specific permission check
  const handleActiveChange = useCallback(async (id, ativo) => {
    // Check for UPDATE_STATUS permission specifically
    if (!checkPermission(['UPDATE_STATUS', 'COD2', 'ADMIN'])) {
      toast.warning('Você não tem permissão para alterar o status');
      return;
    }

    try {
      await instance.put('funcao/update/id', {
        id,
        ativo: !ativo
      });

      // Update local state directly instead of refetching
      setFuncoes(prevFuncoes =>
        prevFuncoes.map(funcao =>
          funcao.id === id ? { ...funcao, ativo: !ativo } : funcao
        )
      );

      toast.success('Status atualizado com sucesso');
    } catch (error) {
      console.error('Failed to update status:', error);
      toast.error('Falha ao atualizar status');
    }
  }, [checkPermission]);

  // Add handleEditFuncao function with specific permission check
  const handleEditFuncao = useCallback((id) => {
    // Check for EDIT_FUNCAO permission specifically
    if (!checkPermission(['EDIT_FUNCAO', 'COD2', 'ADMIN'])) {
      toast.warning('Você não tem permissão para editar funções');
      return;
    }
    
    setSelectedFuncaoId(id);
    setIsModalOpen(true);
  }, [checkPermission]);

  const handleNewFuncao = useCallback(() => {
    // Check for CREATE_FUNCAO permission specifically
    if (!checkPermission(['CREATE_FUNCAO', 'COD2', 'ADMIN'])) {
      toast.warning('Você não tem permissão para criar funções');
      return;
    }
    
    setSelectedFuncaoId(null);
    setIsModalOpen(true);
  }, [checkPermission]);

  const openDeleteModal = useCallback((id, nome) => {
    // Check for DELETE_FUNCAO permission specifically
    if (!checkPermission(['DELETE_FUNCAO', 'COD2', 'ADMIN'])) {
      toast.warning('Você não tem permissão para excluir funções');
      return;
    }

    setFuncaoToDelete(id);
    setFuncaoNameToDelete(nome);
    setIsDeleteModalOpen(true);
  }, [checkPermission]);

  const handleDeleteFuncao = async () => {
    // Check for DELETE_FUNCAO permission specifically
    if (!checkPermission(['DELETE_FUNCAO', 'COD2', 'ADMIN'])) {
      toast.warning('Você não tem permissão para excluir funções');
      return;
    }

    try {
      await instance.delete('funcao/delete/id', { data: { id: funcaoToDelete } });

      // Update local state directly
      setFuncoes(prevFuncoes =>
        prevFuncoes.filter(funcao => funcao.id !== funcaoToDelete)
      );

      toast.success('Função excluída com sucesso');
      setIsDeleteModalOpen(false);
    } catch (error) {
      console.error('Failed to delete funcao:', error);
      toast.error('Falha ao excluir função');
    }
  };

  const handleRowClick = useCallback((row) => {
    // Check for VIEW_FUNCAO_DETAILS permission specifically
    if (!checkPermission(['VIEW_FUNCAO_DETAILS', 'EDIT_FUNCAO', 'COD2', 'ADMIN'])) {
      toast.warning('Você não tem permissão para visualizar detalhes de funções');
      return;
    }
    
    setSelectedFuncaoId(row.id);
    setIsModalOpen(true);
  }, [checkPermission]);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedFuncaoId(null);
  }, []);

  const handleSaveFuncao = useCallback(() => {
    fetchFuncoes();
    setIsModalOpen(false);
  }, [fetchFuncoes]);

  // Format text function to capitalize first letter and replace underscores with spaces
  const formatText = (text) => {
    if (!text) return '';
    // Replace underscores with spaces and convert to lowercase
    const textWithSpaces = text.toLowerCase().replace(/_/g, ' ');
    // Capitalize first letter
    return textWithSpaces.charAt(0).toUpperCase() + textWithSpaces.slice(1);
  };

  // Define columns directly in the component
  const columns = useMemo(() => {
    if (!funcoes || !funcoes.length) return [];

    return [
      {
        header: 'Nome',
        accessor: 'nome',
        className: 'min-w-[150px]',
        render: (row) => row.nome
      },
      {
        header: 'Nível de Acesso',
        accessor: 'nivel_acesso',
        className: 'min-w-[150px]',
        render: (row) => formatText(row.nivel_acesso)
      }
    ];
  }, [funcoes]);

  // Define permission options with specific capabilities for each action
  const permissionOptions = {
    isAdmin,
    userCapabilities: capacidadesArray,
    requiredCapabilities: ['COD2', 'ADMIN'],
    // Add specific capabilities for each action type
    actionCapabilities: {
      edit: ['EDIT_FUNCAO', 'COD2', 'ADMIN'],
      delete: ['DELETE_FUNCAO', 'COD2', 'ADMIN'],
      status: ['UPDATE_STATUS', 'COD2', 'ADMIN']
    }
  };

  // Debounced search
  const debouncedSearch = useDebounce((query) => {
    setSearchQuery(query);
  }, 300);

  // Apply filters when dependencies change
  useEffect(() => {
    if (!funcoes) return;

    let result = [...funcoes];

    // Filter by active status if checkbox is checked
    if (showOnlyActive) {
      result = result.filter(funcao => funcao.ativo);
    }

    // Filter by name search query
    if (searchQuery) {
      result = result.filter(funcao =>
        (funcao.nome && funcao.nome.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (funcao.codigo && funcao.codigo.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (funcao.nivel_acesso && funcao.nivel_acesso.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    setFilteredFuncoes(result);
  }, [funcoes, searchQuery, showOnlyActive]);

  const handleSearchChange = (e) => {
    debouncedSearch(e.target.value);
  };

  // Check if user has permission to create new functions
  const canCreateFuncao = checkPermission(['CREATE_FUNCAO', 'COD2', 'ADMIN']);

  return (
    <div className="flex flex-col items-center justify-center mt-4 my-4">
      <h2 className="text-2xl font-bold my-4">Funções</h2>

      <button
        onClick={handleNewFuncao}
        className="btn btn-primary mb-4 md:mb-0 bg-base-200 border-white hover:bg-white hover:border-base-200 hover:text-base-200"
        disabled={!canCreateFuncao}
      >
        <FaPlus className="mr-2" />
        Nova Função
      </button>

      {/* Custom Filter Section */}
      <div className="w-full max-w-6xl px-4 mb-4">
        <div className="flex flex-wrap gap-4 items-center justify-center bg-base-200 p-4 rounded-lg">
          {/* Search Input */}
          <div className="form-control">
            <input
              type="text"
              placeholder="Pesquisar..."
              className="input input-bordered min-w-[200px] w-auto"
              onChange={handleSearchChange}
            />
          </div>

          {/* Status Checkbox */}
          <div className="form-control">
            <label className="label cursor-pointer gap-2">
              <span className="label-text">Mostrar apenas ativas</span>
              <input
                type="checkbox"
                className="checkbox checkbox-success"
                checked={showOnlyActive}
                onChange={() => setShowOnlyActive(!showOnlyActive)}
              />
            </label>
          </div>
        </div>
      </div>

      {isLoading ? (
        <Loading />
      ) : (
        <div className="flex justify-center">
          <div className="overflow-x-auto">
            <DataTable
              data={filteredFuncoes}
              columns={columns}
              searchable={false}
              onRowClick={handleRowClick}
              emptyMessage="Nenhuma função encontrada"
              className="table-auto"
              // Use the enhanced permission options
              includeStatusColumn={true}
              statusColumnOptions={{
                handleActiveChange: handleActiveChange,
                permissionOptions: permissionOptions
              }}
              includeActionsColumn={true}
              actionsColumnOptions={{
                handlers: {
                  onEdit: handleEditFuncao,
                  onDelete: openDeleteModal
                },
                permissionOptions: permissionOptions,
                options: {
                  showEdit: true,
                  showDelete: true,
                  nameField: 'nome'
                }
              }}
            />
          </div>
        </div>
      )}

      <FuncaoModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        funcaoId={selectedFuncaoId}
        onSave={handleSaveFuncao}
      />

      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteFuncao}
        title="Excluir Função"
        message={`Tem certeza que deseja excluir a função "${funcaoNameToDelete}"? Esta ação não pode ser desfeita.`}
        confirmText="Excluir"
        confirmButtonClass="btn-error"
      />
    </div>
  );
}
