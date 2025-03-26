import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { tipoDespesaService } from '../services/tipoDespesaService';
import Modal from './Modal';

const TipoDespesaModal = ({ isOpen, onClose, tipoDespesa }) => {
  const [formData, setFormData] = useState({
    nome: '',
    ativo: true
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (tipoDespesa) {
      setFormData({
        nome: tipoDespesa.nome || '',
        ativo: tipoDespesa.ativo !== undefined ? tipoDespesa.ativo : true
      });
    } else {
      setFormData({
        nome: '',
        ativo: true
      });
    }
  }, [tipoDespesa]);

  const validateForm = () => {
    const newErrors = {};
    if (!formData.nome.trim()) {
      newErrors.nome = 'Nome é obrigatório';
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
      if (tipoDespesa) {
        // Update existing tipo despesa
        await tipoDespesaService.updateTipoDespesa({
          id: tipoDespesa.id,
          ...formData
        });
        toast.success('Tipo de despesa atualizado com sucesso!');
      } else {
        // Create new tipo despesa
        await tipoDespesaService.createTipoDespesa(formData);
        toast.success('Tipo de despesa criado com sucesso!');
      }
      onClose(true); // Close modal and refresh data
    } catch (error) {
      console.error('Error saving tipo despesa:', error);
      toast.error(error.response?.data?.error || 'Erro ao salvar tipo de despesa');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => onClose(false)}
      title={tipoDespesa ? 'Editar Tipo de Despesa' : 'Novo Tipo de Despesa'}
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
            placeholder="Nome do tipo de despesa"
          />
          {errors.nome && <span className="text-error text-sm mt-1">{errors.nome}</span>}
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

export default TipoDespesaModal;
