import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'react-toastify';
import { FaPlus } from 'react-icons/fa';
import DataTable from '../components/DataTable';
import CategoriaDespesaModal from '../components/CategoriaDespesaModal';
import { categoriaDespesaService } from '../services/categoriaDespesaService';
import { buildActionsColumn, buildStatusColumn } from '../utils/columnBuilder';
import { useDebounce } from '../hooks/useDebounce';
import PageTitle from '../components/PageTitle';

const CategoriaDespesaPage = () => {
  const { user } = useAuth();
  const [categoriasDespesa, setCategoriasDespesa] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentCategoriaDespesa, setCurrentCategoriaDespesa] = useState(null);
  const [filteredCategoriasDespesa, setFilteredCategoriasDespesa] = useState([]);

  const debouncedSearch = useDebounce((term) => {
    if (!categoriasDespesa) return;
    
    if (!term) {
      setFilteredCategoriasDespesa(categoriasDespesa);
      return;
    }
    
    const filtered = categoriasDespesa.filter(categoria => 
      categoria.nome.toLowerCase().includes(term.toLowerCase()) ||
      categoria.tipoDespesa?.nome.toLowerCase().includes(term.toLowerCase())
    );
    
    setFilteredCategoriasDespesa(filtered);
  }, 300);

  const handleSearchChange = (e) => {
    const term = e.target.value;
    setSearchTerm(term);
    debouncedSearch(term);
  };

  const fetchCategoriasDespesa = async () => {
    setIsLoading(true);
    try {
      const data = await categoriaDespesaService.getAllCategoriasDespesa();
      setCategoriasDespesa(data);
      setFilteredCategoriasDespesa(data);
    } catch (error) {
      console.error('Error fetching categorias despesa:', error);
      toast.error('Erro ao carregar categorias de despesa');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCategoriasDespesa();
  }, []);

  const handleOpenModal = (id = null) => {
    if (id) {
      const categoriaDespesa = categoriasDespesa.find(categoria => categoria.id === id);
      setCurrentCategoriaDespesa(categoriaDespesa);
    } else {
      setCurrentCategoriaDespesa(null);
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = (shouldRefresh = false) => {
    setIsModalOpen(false);
    setCurrentCategoriaDespesa(null);
    if (shouldRefresh) {
      fetchCategoriasDespesa();
    }
  };

  const handleStatusChange = async (id, currentStatus) => {
    try {
      await categoriaDespesaService.updateCategoriaDespesaStatus(id, !currentStatus);
      toast.success(`Categoria de despesa ${currentStatus ? 'desativada' : 'ativada'} com sucesso`);
      fetchCategoriasDespesa();
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Erro ao atualizar status da categoria de despesa');
    }
  };

  const handleDelete = async (id, nome) => {
    if (window.confirm(`Tem certeza que deseja excluir a categoria de despesa "${nome}"?`)) {
      try {
        await categoriaDespesaService.deleteCategoriaDespesa(id);
        toast.success('Categoria de despesa excluída com sucesso');
        fetchCategoriasDespesa();
      } catch (error) {
        console.error('Error deleting categoria despesa:', error);
        toast.error('Erro ao excluir categoria de despesa');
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
    {
      header: 'Tipo de Despesa',
      accessor: 'tipoDespesa',
      className: 'min-w-[200px]',
      render: (row) => row.tipoDespesa?.nome || 'N/A'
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
      <PageTitle title="Categorias de Despesa" />
      
      <div className="flex justify-between items-center mb-4">
        <div className="w-1/3">
          <input
            type="text"
            placeholder="Buscar categoria de despesa..."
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
          <FaPlus className="mr-2" /> Nova Categoria de Despesa
        </button>
      </div>
      
      <DataTable
        data={filteredCategoriasDespesa}
        columns={columns}
        isLoading={isLoading}
        emptyMessage="Nenhuma categoria de despesa encontrada"
      />
      
      {isModalOpen && (
        <CategoriaDespesaModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          categoriaDespesa={currentCategoriaDespesa}
        />
      )}
    </div>
  );
};

export default CategoriaDespesaPage;
