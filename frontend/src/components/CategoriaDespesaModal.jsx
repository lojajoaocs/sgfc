import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { categoriaDespesaService } from '../services/categoriaDespesaService';
import { tipoDespesaService } from '../services/tipoDespesaService';
import Modal from './Modal';

const CategoriaDespesaModal = ({ isOpen, onClose, categoriaDespesa }) => {
  const [formData, setFormData] = useState({
    nome: '',
    tipo_despesa_id: '',
    ativo: true
  });
  const [tiposDespesa, setTiposDespesa] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingTipos, setIsLoadingTipos] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchTiposDespesa();
  }, []);

  useEffect(() => {
    if (categoriaDespesa) {
      setFormData({
        nome: categoriaDespesa.nome || '',
        tipo_despesa_id: categoriaDespesa.tipo_despesa_id || '',
        ativo: categoriaDespesa.ativo !== undefined ? categoriaDespesa.ativo : true
      });
    } else {
      setFormData({
        nome: '',
        tipo_despesa_id: '',
        ativo: true
      });
    }
  }, [categoriaDespesa]);

  const fetchTiposDespesa = async () => {
    setIsLoadingTipos(true);
    try {
      const data = await tipoDespesaService.getAllTiposDespesa();
      // Filter only active tipos
      const activeTipos = data.filter(tipo => tipo.ativo);
      setTiposDespesa(activeTipos);
    } catch (error) {
      console.error('Error fetching tipos despesa:', error);
      toast.error('Erro ao carregar tipos de despesa');
    } finally {
      setIsLoadingTipos(false);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.nome.trim()) {
      newErrors.nome = 'Nome é obrigatório';
    }
    if (!formData.tipo_despesa_id) {
      newErrors.tipo_despesa_id = 'Tipo de despesa é obrigatório';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    // Clear error when field is edited
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setIsSubmitting(true);
    try {
      if (categoriaDespesa) {
        // Update existing categoria despesa
        await categoriaDespesaService.updateCategoriaDespesa({
          id: categoriaDespesa.id,
          ...formData
        });
        toast.success('Categoria de despesa atualizada com sucesso!');
      } else {
        // Create new categoria despesa
        await categoriaDespesaService.createCategoriaDespesa(formData);
        toast.success('Categoria de despesa criada com sucesso!');
      }
      onClose(true); // Close modal and refresh data
    } catch (error) {
      console.error('Error saving categoria despesa:', error);
      toast.error(error.response?.data?.error || 'Erro ao salvar categoria de despesa');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => onClose(false)}
      title={categoriaDespesa ? 'Editar Categoria de Despesa' : 'Nova Categoria de Despesa'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="form-control">
          <label className="label">
            <span className="label-text">Nome</span>
          </label>
          <input
            type="text"
            name="nome"
            value={formData.nome}
            onChange={handleChange}
            className={`input input-bordered w-full ${errors.nome ? 'input-error' : ''}`}
            placeholder="Nome da categoria de despesa"
          />
          {errors.nome && <span className="text-error text-sm mt-1">{errors.nome}</span>}
        </div>
        
        <div className="form-control">
          <label className="label">
            <span className="label-text">Tipo de Despesa</span>
          </label>
          <select
            name="tipo_despesa_id"
            value={formData.tipo_despesa_id}
            onChange={handleChange}
            className={`select select-bordered w-full ${errors.tipo_despesa_id ? 'select-error' : ''}`}
            disabled={isLoadingTipos}
          >
            <option value="">Selecione um tipo de despesa</option>
            {tiposDespesa.map(tipo => (
              <option key={tipo.id} value={tipo.id}>
                {tipo.nome}
              </option>
            ))}
          </select>
          {errors.tipo_despesa_id && <span className="text-error text-sm mt-1">{errors.tipo_despesa_id}</span>}
          {isLoadingTipos && <span className="text-sm mt-1">Carregando tipos de despesa...</span>}
        </div>
        
        <div className="form-control">
          <label className="label cursor-pointer">
            <span className="label-text">Ativo</span>
            <input
              type="checkbox"
              name="ativo"
              checked={formData.ativo}
              onChange={handleChange}
              className="toggle toggle-primary"
            />
          </label>
        </div>
        
        <div className="modal-action">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onClose(false)}
            disabled={isSubmitting}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <span className="loading loading-spinner"></span>
                Salvando...
              </>
            ) : (
              'Salvar'
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default CategoriaDespesaModal;
