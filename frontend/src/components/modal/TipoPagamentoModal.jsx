import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import { useTipoPagamento } from '../../hooks/useTipoPagamento';
import { FaTimes, FaSave } from 'react-icons/fa';
import ConfirmationModal from './ConfirmationModal';

export default function TipoPagamentoModal({ isOpen, onClose, tipoPagamento }){
  // Use the hook directly
  const {
    createTipoPagamento,
    updateTipoPagamento,
    isCreating,
    isUpdating
  } = useTipoPagamento();

  // Tipos de pagamento disponíveis
  const tiposPagamentoEnum = [
    'CARTAO_CREDITO',
    'CARTAO_DEBITO',
    'DINHEIRO',
    'CHEQUE',
    'BOLETO',
    'CARTAO_ALIMENTACAO',
    'PIX'
  ];

  const getInitialFormState = () => ({
    descricao: '',
    tipo: 'DINHEIRO',
    ativo: true
  });

  const [formData, setFormData] = useState(getInitialFormState);
  const [originalData, setOriginalData] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

  useEffect(() => {
    if (tipoPagamento) {
      const data = {
        descricao: tipoPagamento.descricao || '',
        tipo: tipoPagamento.tipo || 'DINHEIRO',
        ativo: tipoPagamento.ativo !== undefined ? tipoPagamento.ativo : true
      };
      setFormData(data);
      setOriginalData(data);
    } else {
      const initialState = getInitialFormState();
      setFormData(initialState);
      setOriginalData(initialState);
    }
  }, [tipoPagamento]);

  const validateForm = () => {
    const newErrors = {};
    if (!formData.descricao.trim()) {
      newErrors.descricao = 'Descrição é obrigatória';
    }
    if (!formData.tipo) {
      newErrors.tipo = 'Tipo de pagamento é obrigatório';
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
    
    if (formData.descricao !== originalData.descricao) return true;
    if (formData.tipo !== originalData.tipo) return true;
    if (formData.ativo !== originalData.ativo) return true;
    
    return false;
  }, [formData, originalData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    // Check if data has changed
    if (tipoPagamento && !hasDataChanged()) {
      toast.info('Nenhuma alteração detectada');
      onClose(false);
      return;
    }
    
    setIsSubmitting(true);
    try {
      if (tipoPagamento) {
        // Update existing tipo pagamento
        await updateTipoPagamento({
          id: tipoPagamento.id,
          ...formData
        });
        toast.success('Tipo de pagamento atualizado com sucesso!');
      } else {
        // Create new tipo pagamento
        await createTipoPagamento(formData);
        toast.success('Tipo de pagamento criado com sucesso!');
      }
      onClose(true); // Close modal and refresh data
    } catch (error) {
      console.error('Error saving tipo pagamento:', error);
      toast.error(error.response?.data?.error || 'Erro ao salvar tipo de pagamento');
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
              {tipoPagamento ? 'Editar Tipo de Pagamento' : 'Novo Tipo de Pagamento'}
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
                <span className="label-text">Descrição*</span>
              </label>
              <input
                type="text"
                name="descricao"
                value={formData.descricao}
                onChange={handleChange}
                className={`input input-bordered w-full ${errors.descricao ? 'input-error' : ''}`}
                placeholder="Descrição do tipo de pagamento"
              />
              {errors.descricao && <span className="text-error text-sm mt-1">{errors.descricao}</span>}
            </div>
            
            <div className="form-control">
              <label className="label">
                <span className="label-text">Tipo*</span>
              </label>
              <select
                name="tipo"
                value={formData.tipo}
                onChange={handleChange}
                className={`select select-bordered w-full ${errors.tipo ? 'select-error' : ''}`}
              >
                {tiposPagamentoEnum.map(tipo => (
                  <option key={tipo} value={tipo}>
                    {tipo.replace('_', ' ')}
                  </option>
                ))}
              </select>
              {errors.tipo && <span className="text-error text-sm mt-1">{errors.tipo}</span>}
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