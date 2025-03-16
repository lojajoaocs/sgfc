import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { FaPlus } from 'react-icons/fa';
import { instance } from '../../services/axios';
import Table from '../../components/Table';
import Loading from '../../components/Loading';
import { toast } from "react-toastify";
import CampanhaModal from '../../components/modal/CampanhaModal';
import { errorToastObject } from '../../utils/toastObject';

export default function Campanhas() {
  const [campanhas, setCampanhas] = useState([]);
  const [filteredCampanhas, setFilteredCampanhas] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchField, setSearchField] = useState('nome');
  const [searchQuery, setSearchQuery] = useState('');
  const [showActive, setShowActive] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCampanhaId, setSelectedCampanhaId] = useState(null);

  useEffect(() => {
    fetchCampanhas();
  }, []);

  const fetchCampanhas = async () => {
    try {
      const response = await instance.get('/campanhas');
      setCampanhas(response.data);
      setFilteredCampanhas(response.data);
    } catch (error) {
      console.error('Failed to fetch campanhas:', error);
      toast('Failed to fetch campanhas', errorToastObject, 4000);
    } finally {
      setIsLoading(false);
    }
  };

  const handleActiveToggle = useCallback(async (id, currentStatus) => {
    try {
      await instance.patch(`/campanhas/${id}/toggle-active`, {
        active: !currentStatus
      });
      fetchCampanhas();
      toast('Status updated successfully', 'success',4000);
    } catch (error) {
      console.error('Failed to update status:', error);
      toast('Failed to update status', 'error',4000);
    }
  }, []);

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
      render: (row) => (
        <label className="swap swap-rotate">
          <input
            type="checkbox"
            checked={row.ativo}
            onChange={() => handleActiveToggle(row.id, row.ativo)}
            className="toggle toggle-primary"
          />
        </label>
      )
    }
  ], [handleActiveToggle]);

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
    <div className="container mx-auto p-4">
      <div className="flex flex-col md:flex-row justify-between items-center mb-6">
        <button
          onClick={() => {
            setSelectedCampanhaId(null);
            setIsModalOpen(true);
          }}
          className="btn btn-primary mb-4 md:mb-0"
        >
          <FaPlus className="mr-2" />
          Nova Campanha
        </button>

        <div className="flex flex-col md:flex-row gap-2 w-full md:w-auto">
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
                debouncedSearch(searchQuery, searchField);
              }}
              className="checkbox checkbox-primary"
            />
          </label>
        </div>
      </div>

      {isLoading ? (
        <Loading />
      ) : (
        <div className="overflow-x-auto">
          <Table 
            columns={columns}
            data={filteredCampanhas}
            onRowClick={handleRowClick}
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
    </div>
  );
}
