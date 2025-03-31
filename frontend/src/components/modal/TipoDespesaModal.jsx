import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import { FaTimes, FaSave } from 'react-icons/fa';
import { useTipoDespesa } from '../../hooks/useTipoDespesa';
import ConfirmationModal from './ConfirmationModal';

export const TipoDespesaModal = ({ isOpen, onClose, tipoDespesa }) => {
  // Use the hook directly
  const { 
    createTipoDespesa, 
    updateTipoDespesa,
    isCreating,
    isUpdating
  } = useTipoDespesa();

  const getInitialFormState = () => ({
    nome: '',
    ativo: true
  });

  const [formData, setFormData] = useState(getInitialFormState);
  const [originalData, setOriginalData] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

  useEffect(() => {
    if (tipoDespesa) {
      const data = {
        nome: tipoDespesa.nome || '',
        ativo: tipoDespesa.ativo !== undefined ? tipoDespesa.ativo : true
      };
      setFormData(data);
      setOriginalData(data);
    } else {
      const initialState = getInitialFormState();
      setFormData(initialState);
      setOriginalData(initialState);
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

  const hasDataChanged = useCallback(() => {
    if (!originalData) return true;
   
    if (formData.nome !== originalData.nome) return true;
    if (formData.ativo !== originalData.ativo) return true;
   
    return false;
  }, [formData, originalData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
   
    if (!validateForm()) return;
   
    // Check if data has changed
    if (tipoDespesa && !hasDataChanged()) {
      toast.info('Nenhuma alteração detectada');
      onClose(false);
      return;
    }
   
    setIsSubmitting(true);
    try {
      if (tipoDespesa) {
        // Update existing tipo despesa
        await updateTipoDespesa({
          id: tipoDespesa.id,
          ...formData
        });
        toast.success('Tipo de despesa atualizado com sucesso!');
      } else {
        // Create new tipo despesa
        await createTipoDespesa(formData);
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
              {tipoDespesa ? 'Editar Tipo de Despesa' : 'Novo Tipo de Despesa'}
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
                placeholder="Nome do tipo de despesa"
              />
              {errors.nome && <span className="text-error text-sm mt-1">{errors.nome}</span>}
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

export default TipoDespesaModal;