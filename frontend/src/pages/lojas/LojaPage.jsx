import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { FaPlus, FaTrashAlt, FaEdit } from 'react-icons/fa';
import Table from '../../components/common/DataTable';
import Loading from '../../components/Loading';
import { toast } from "react-toastify";
import LojaModal from '../../components/modal/LojaModal';
import DeleteModal from '../../components/modal/DeleteModal';
import { useLojas } from '../../hooks/useLojas';
import { instance } from '../../services/axios';
import { userService } from '../../services/userService';
import { capacidades } from '../../utils/capacidades';
import { useDebounce } from '../../hooks/useDebounce';
import { buildRelatedItemsColumn } from '../../utils/columnBuilder.jsx';

export default function LojaPage() {
  // Destructure hook values for better readability
  const {
    lojas,
    isLoading,
    updateLojaStatus,
    deleteLoja,
    refetchLojas,
    isUpdatingStatus,
    isDeleting,
  } = useLojas();

  // Group related state together with a reducer or custom hook
  const [filters, setFilters] = useState({
    searchField: 'nome',
    searchQuery: '',
    showActive: false,
    selectedRegiao: '',
  });

  const [filteredLojas, setFilteredLojas] = useState([]);

  // Group modal-related state
  const [modalState, setModalState] = useState({
    isModalOpen: false,
    selectedLojaId: null,
    isDeleteModalOpen: false,
    lojaToDelete: null,
    lojaNameToDelete: "",
  });

  const [userPermissions, setUserPermissions] = useState({
    isAdmin: false,
    capacidadesArray: [],
  });

  const [campanhas, setCampanhas] = useState([]);

  // Define the Regiao enum values - move to constants file
  const regioes = [
    { value: '', label: 'Todas as Regiões' },
    { value: 'Norte', label: 'Norte' },
    { value: 'Nordeste', label: 'Nordeste' },
    { value: 'Centro_Oeste', label: 'Centro-Oeste' },
    { value: 'Sudeste', label: 'Sudeste' },
    { value: 'Sul', label: 'Sul' }
  ];

  // Initial data loading
  useEffect(() => {
    const loadInitialData = async () => {
      await checkAdminStatus();
      await fetchCampanhas();
    };

    loadInitialData();
  }, []);

  // Initialize filteredLojas when lojas data is first loaded
  useEffect(() => {
    if (lojas?.length > 0) {
      setFilteredLojas(lojas);
    }
  }, [lojas]);

  // Apply filters when dependencies change
  const applyFilters = useCallback(() => {
    if (!lojas?.length) return;

    const { searchQuery, searchField, showActive, selectedRegiao } = filters;

    let filtered = [...lojas];

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(loja =>
        String(loja[searchField] || '').toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply active filter
    if (showActive) {
      filtered = filtered.filter(loja => loja.ativo);
    }

    // Apply region filter
    if (selectedRegiao) {
      filtered = filtered.filter(loja => loja.regiao === selectedRegiao);
    }

    setFilteredLojas(filtered);
  }, [lojas, filters]);

  // Separate useEffect for filter changes
  useEffect(() => {
    if (lojas?.length > 0) {
      applyFilters();
    }
  }, [filters, applyFilters, lojas]);

  const checkAdminStatus = async () => {
    try {
      const response = await userService.checkIsAdmin();
      const isAdmin = response.data?.isAdmin || false;
      const userCapacidades = response.data?.user?.capacidades
        ? capacidades(response.data.user.capacidades)
        : [];

      setUserPermissions({
        isAdmin,
        capacidadesArray: userCapacidades
      });
    } catch (error) {
      console.error('Failed to check admin status:', error);
      toast.error('Falha ao verificar permissões');
    }
  };

  const fetchCampanhas = async () => {
    try {
      const response = await instance.get('campanha/all');
      setCampanhas(response.data);
    } catch (error) {
      console.error('Failed to fetch campanhas:', error);
      toast.error('Falha ao carregar campanhas');
    }
  };

  // Check permissions helper
  const hasPermission = useCallback((requiredCapability) => {
    return userPermissions.isAdmin || userPermissions.capacidadesArray.includes(requiredCapability);
  }, [userPermissions]);

  const handleActiveChange = useCallback(async (id, ativo) => {
    if (!hasPermission('COD2')) {
      toast.warning('Você não tem permissão para alterar o status');
      return;
    }

    try {
      await updateLojaStatus({ id, ativo: !ativo });
    } catch (error) {
      console.error('Failed to update status:', error);
      toast.error('Falha ao atualizar status');
    }
  }, [hasPermission, updateLojaStatus]);

  const openDeleteModal = useCallback((id, nome) => {
    if (!hasPermission('COD2')) {
      toast.warning('Você não tem permissão para excluir lojas');
      return;
    }

    setModalState(prev => ({
      ...prev,
      isDeleteModalOpen: true,
      lojaToDelete: id,
      lojaNameToDelete: nome
    }));
  }, [hasPermission]);

  const handleDeleteLoja = async () => {
    if (!hasPermission('COD2')) {
      toast.warning('Você não tem permissão para excluir lojas');
      return;
    }

    try {
      await deleteLoja(modalState.lojaToDelete);
      setModalState(prev => ({
        ...prev,
        isDeleteModalOpen: false
      }));
    } catch (error) {
      console.error('Failed to delete loja:', error);
      toast.error('Falha ao excluir loja');
    }
  };

  // Memoized column definitions
  const columns = useMemo(() => {
    // Define the region display mapping
    const regionDisplay = {
      Norte: 'Norte',
      Nordeste: 'Nordeste',
      Centro_Oeste: 'Centro-Oeste',
      Sudeste: 'Sudeste',
      Sul: 'Sul'
    };

    if (!lojas.length) return [];

    // Define fields to hide from the table
    const hiddenFields = ['id', 'created_at', 'updated_at', 'endereco', 'cidade', 'estado', 'colaboradores', 'vendasCorporativas', 'pontosExtras', 'registrosCaixas', 'registrosDespesas', 'metas'];

    // Define custom headers for better display
    const customHeaders = {
      codigo: 'Código',
      nome: 'Nome',
      regiao: 'Região',
      lojaCampanhas: 'Campanhas',
      ativo: 'Status',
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
        } else if (key === 'lojaCampanhas') {
          return buildRelatedItemsColumn('lojaCampanhas', 'Campanhas', {
            nameField: 'campanha.nome',
            relationField: 'campanha',
            emptyText: 'Sem campanhas',
            badgeColorClass: 'badge-soft badge-primary',
            maxItems: 6
          });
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
                  className={`toggle toggle-sm ${row.ativo ? 'toggle-success' : 'toggle-error'}`}
                  checked={row.ativo}
                  onChange={() => handleActiveChange(row.id, row.ativo)}
                  onClick={(e) => e.stopPropagation()}
                  disabled={!hasPermission('COD2') || isUpdatingStatus}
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

    // Define the desired column order
    const desiredOrder = ['codigo', 'nome', 'regiao', 'lojaCampanhas', 'ativo'];

    // Reorder the columns
    const orderedColumns = [];
    desiredOrder.forEach(accessor => {
      const column = dynamicColumns.find(col => col.accessor === accessor);
      if (column) {
        orderedColumns.push(column);
      }
    });

    // Add any remaining columns not in the desired order
    dynamicColumns.forEach(column => {
      if (!desiredOrder.includes(column.accessor)) {
        orderedColumns.push(column);
      }
    });

    // Add actions column
    const actionsColumn = {
      header: 'Ações',
      accessor: 'actions',
      cellClassName: 'text-center',
      render: (row) => (
        <div className="flex gap-2 justify-center" onClick={(e) => e.stopPropagation()}>
          <button
            className={`btn btn-xs btn-ghost tooltip bg-info/20 text-info ${!hasPermission('COD2') ? 'opacity-50 cursor-not-allowed' : ''}`}
            data-tip="Editar"
            onClick={() => handleRowClick(row)}
            disabled={!hasPermission('COD2')}
          >
            <FaEdit />
          </button>
          <button
            className={`btn btn-xs btn-ghost tooltip bg-error/20 text-error ${!hasPermission('COD2') ? 'opacity-50 cursor-not-allowed' : ''}`}
            data-tip="Deletar"
            onClick={() => openDeleteModal(row.id, row.nome)}
            disabled={!hasPermission('COD2') || isDeleting}
          >
            <FaTrashAlt />
          </button>
        </div>
      )
    };

    return [...orderedColumns, actionsColumn];
  }, [lojas, handleActiveChange, hasPermission, isUpdatingStatus, isDeleting, openDeleteModal]);

  // Use the custom hook with the memoized search function
  const debouncedSearch = useDebounce((query) => {
    setFilters(prev => ({ ...prev, searchQuery: query }));
  }, 300);

  const handleSearch = (e) => {
    const query = e.target.value;
    debouncedSearch(query);
  };

  const handleRowClick = (row) => {
    setModalState(prev => ({
      ...prev,
      selectedLojaId: row.id,
      isModalOpen: true
    }));
  };

  return (
    <div className="flex flex-col items-center justify-center mt-4 my-4">
      <h2 className="text-2xl font-bold my-4">Lojas</h2>

      <button
        onClick={() => {
          setModalState(prev => ({
            ...prev,
            selectedLojaId: null,
            isModalOpen: true
          }));
        }}
        className="btn btn-primary mb-4 md:mb-0 bg-base-200 border-white hover:bg-white hover:border-base-200 hover:text-base-200"
      >
        <FaPlus className="mr-2" />
        Nova Loja
      </button>

      {/* Filter Section */}
      <div className="w-full max-w-6xl px-4 mb-4 mt-4">
        <div className="flex flex-wrap gap-2 items-center justify-center bg-base-200 p-3 rounded-lg">
          {/* Field Selector */}
          <div className="form-control">
            <select
              value={filters.searchField}
              onChange={(e) => setFilters(prev => ({ ...prev, searchField: e.target.value }))}
              className="select select-bordered select-sm min-w-[120px]"
            >
              <option value="codigo">Código</option>
              <option value="nome">Nome</option>
            </select>
          </div>

          {/* Search Input */}
          <div className="form-control">
            <input
              type="text"
              onChange={handleSearch}
              placeholder="Buscar..."
              className="input input-bordered input-sm min-w-[180px]"
            />
          </div>

          {/* Region Filter */}
          <div className="form-control">
            <select
              value={filters.selectedRegiao}
              onChange={(e) => setFilters(prev => ({ ...prev, selectedRegiao: e.target.value }))}
              className="select select-bordered select-sm min-w-[150px]"
            >
              {regioes.map(regiao => (
                <option key={regiao.value} value={regiao.value}>
                  {regiao.label}
                </option>
              ))}
            </select>
          </div>

          {/* Status Checkbox */}
          <div className="form-control">
            <label className="label cursor-pointer py-0 gap-2">
              <span className="label-text">Apenas ativos</span>
              <input
                type="checkbox"
                checked={filters.showActive}
                onChange={() => setFilters(prev => ({ ...prev, showActive: !prev.showActive }))}
                className="checkbox checkbox-success checkbox-sm"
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
            <Table
              columns={columns}
              data={filteredLojas}
              onRowClick={handleRowClick}
              className="table-auto"
              searchable={false}
              emptyMessage="Nenhuma loja encontrada"
            />
          </div>
        </div>
      )}

      <LojaModal
        isOpen={modalState.isModalOpen}
        onClose={(shouldRefresh) => {
          if (shouldRefresh) {
            refetchLojas();
          }
          setModalState(prev => ({
            ...prev,
            isModalOpen: false,
            selectedLojaId: null
          }));
        }}
        lojaId={modalState.selectedLojaId}
        campanhas={campanhas}
      />

      <DeleteModal
        isOpen={modalState.isDeleteModalOpen}
        onClose={() => setModalState(prev => ({ ...prev, isDeleteModalOpen: false }))}
        onConfirm={handleDeleteLoja}
        title="Excluir Loja"
        message={`Tem certeza que deseja excluir a loja "${modalState.lojaNameToDelete}"? Esta ação não pode ser desfeita.`}
      />
    </div>
  );
}
