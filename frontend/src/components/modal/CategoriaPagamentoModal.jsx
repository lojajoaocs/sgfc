import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import { FaTimes, FaSave } from 'react-icons/fa';
import { useCategoriaPagamento } from '../../hooks/useCategoriaPagamento';
import ConfirmationModal from './ConfirmationModal';

export default function CategoriaPagamentoModal ({ isOpen, onClose, categoriaPagamento, tiposPagamento }) {
  // Use the hook directly
  const {
    createCategoriaPagamento,
    updateCategoriaPagamento,
    isCreating,
    isUpdating
  } = useCategoriaPagamento();

  const getInitialFormState = useCallback(() => ({
    nome: '',
    tipo_pagamento_id: tiposPagamento && tiposPagamento.length > 0 ? tiposPagamento[0].id : '',
    ativo: true
  }), [tiposPagamento]);

  const [formData, setFormData] = useState(getInitialFormState);
  const [originalData, setOriginalData] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

  useEffect(() => {
    if (categoriaPagamento) {
      const data = {
        nome: categoriaPagamento.nome || '',
        tipo_pagamento_id: categoriaPagamento.tipo_pagamento_id || '',
        ativo: categoriaPagamento.ativo !== undefined ? categoriaPagamento.ativo : true
      };
      setFormData(data);
      setOriginalData(data);
    } else {
      const initialState = getInitialFormState();
      setFormData(initialState);
      setOriginalData(initialState);
    }
  },  [categoriaPagamento, tiposPagamento, getInitialFormState]);
  const validateForm = () => {
    const newErrors = {};
    if (!formData.nome.trim()) {
      newErrors.nome = 'Nome é obrigatório';
    }
    if (!formData.tipo_pagamento_id) {
      newErrors.tipo_pagamento_id = 'Tipo de pagamento é obrigatório';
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

  const hasDataChanged = useCallback(() => {
    if (!originalData) return true;
    
    if (formData.nome !== originalData.nome) return true;
    if (formData.tipo_pagamento_id !== originalData.tipo_pagamento_id) return true;
    if (formData.ativo !== originalData.ativo) return true;
    
    return false;
  }, [formData, originalData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    // Check if data has changed
    if (categoriaPagamento && !hasDataChanged()) {
      toast.info('Nenhuma alteração detectada');
      onClose(false);
      return;
    }
    
    setIsSubmitting(true);
    try {
      if (categoriaPagamento) {
        // Update existing categoria pagamento
        await updateCategoriaPagamento({
          id: categoriaPagamento.id,
          ...formData
        });
        toast.success('Categoria de pagamento atualizada com sucesso!');
      } else {
        // Create new categoria pagamento
        await createCategoriaPagamento(formData);
        toast.success('Categoria de pagamento criada com sucesso!');
      }
      onClose(true); // Close modal and refresh data
    } catch (error) {
      console.error('Error saving categoria pagamento:', error);
      toast.error(error.response?.data?.error || 'Erro ao salvar categoria de pagamento');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (hasDataChanged()) {
      setIsConfirmModalOpen(true);
    } else {
      onClose(false);
    }
  };

  const handleConfirmClose = () => {
    setIsConfirmModalOpen(false);
    onClose(false);
  };

  const handleCancelClose = () => {
    setIsConfirmModalOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-base-100 rounded-lg shadow-xl w-full max-w-md">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold">
              {categoriaPagamento ? 'Editar Categoria de Pagamento' : 'Nova Categoria de Pagamento'}
            </h3>
            <button
              onClick={handleClose}
              className="btn btn-sm btn-circle btn-ghost"
            >
              <FaTimes />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="form-control">
              <label className="label">
                <span className="label-text">Nome*</span>
              </label>
              <input
                type="text"
                name="nome"
                value={formData.nome}
                onChange={handleChange}
                className={`input input-bordered w-full ${errors.nome ? 'input-error' : ''}`}
                placeholder="Nome da categoria de pagamento"
              />
              {errors.nome && <span className="text-error text-sm mt-1">{errors.nome}</span>}
            </div>
            
            <div className="form-control">
              <label className="label">
                <span className="label-text">Tipo de Pagamento*</span>
                </label>
              <select
                name="tipo_pagamento_id"
                value={formData.tipo_pagamento_id}
                onChange={handleChange}
                className={`select select-bordered w-full ${errors.tipo_pagamento_id ? 'select-error' : ''}`}
              >
                <option value="" disabled>Selecione um tipo de pagamento</option>
                {tiposPagamento && tiposPagamento.map(tipo => (
                  <option key={tipo.id} value={tipo.id}>
                    {tipo.descricao} ({tipo.tipo})
                  </option>
                ))}
              </select>
              {errors.tipo_pagamento_id && <span className="text-error text-sm mt-1">{errors.tipo_pagamento_id}</span>}
            </div>
            
            <div className="form-control">
              <label className="label cursor-pointer justify-start gap-2">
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
            
            <div className="flex justify-end gap-2 mt-6">
              <button
                type="button"
                className="btn btn-outline"
                onClick={handleClose}
                disabled={isSubmitting || isCreating || isUpdating}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting || isCreating || isUpdating}
              >
                <FaSave className="mr-2" />
                {(isSubmitting || isCreating || isUpdating) ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <ConfirmationModal
        isOpen={isConfirmModalOpen}
        onClose={handleCancelClose}
        onConfirm={handleConfirmClose}
        title="Alterações não salvas"
        message="Há alterações não salvas. Deseja realmente sair?"
        cancelText="Cancelar"
        confirmText="Sair sem salvar"
        confirmButtonClass="btn-warning"
      />
    </div>
  );
};
