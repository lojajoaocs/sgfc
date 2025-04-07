import React, { useState, useEffect } from 'react';
import { toast } from "react-toastify";
import { FaTimes } from 'react-icons/fa';
import { registerLocale } from 'react-datepicker';
import ptBR from 'date-fns/locale/pt-BR';
import "react-datepicker/dist/react-datepicker.css";
import { useCampanhas } from '../../hooks/useCampanhas';
import { formatDateForBackend, formatDateForDateInput } from '../../utils/formattDateCurrency';
import ConfirmationModal from './ConfirmationModal';
import Loading from '../Loading';

registerLocale('pt-BR', ptBR);

export default function CampanhaModal({ isOpen, onClose, campanhaId, onSave }) {
  const { useCampanhaById, createCampanha, updateCampanha } = useCampanhas();
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  
  // Fetch campanha details using the hook if campanhaId is provided
  const { 
    data: campanhaData, 
    isLoading: isLoadingCampanha,
    error: campanhaError 
  } = useCampanhaById(campanhaId);

  // Initial form state
  const getInitialFormState = () => ({
    nome: '',
    descricao: '',
    data_inicial: new Date().toISOString().split('T')[0],
    data_final: new Date().toISOString().split('T')[0],
    ativo: true
  });

  const [formData, setFormData] = useState(getInitialFormState());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [originalData, setOriginalData] = useState(null);

  // Process campanha data when it's loaded
  useEffect(() => {
    if (isOpen) {
      if (campanhaId && campanhaData) {
        const formattedData = {
          ...campanhaData,
          data_inicial: campanhaData.data_inicial ? campanhaData.data_inicial.split('T')[0] : new Date().toISOString().split('T')[0],
          data_final: campanhaData.data_final ? campanhaData.data_final.split('T')[0] : new Date().toISOString().split('T')[0],
        };
        
        setFormData(formattedData);
        setOriginalData(formattedData);
      } else {
        // Reset form for new campanha
        const initialState = getInitialFormState();
        setFormData(initialState);
        setOriginalData(initialState);
      }
    }
  }, [isOpen, campanhaId, campanhaData]);

  // Show error toast if campanha fetch fails
  useEffect(() => {
    if (campanhaError) {
      toast.error('Falha ao carregar detalhes da campanha');
    }
  }, [campanhaError]);

  const hasDataChanged = () => {
    if (!originalData) return true;

    // Check each field for changes
    if (formData.nome !== originalData.nome) return true;
    if (formData.descricao !== originalData.descricao) return true;
    if (formData.data_inicial !== originalData.data_inicial) return true;
    if (formData.data_final !== originalData.data_final) return true;
    if (formData.ativo !== originalData.ativo) return true;

    return false;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (type === 'checkbox') {
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }

    // Clear error for this field when changed
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.nome.trim()) {
      newErrors.nome = 'Nome é obrigatório';
    }

    if (!formData.data_inicial) {
      newErrors.data_inicial = 'Data inicial é obrigatória';
    }

    if (!formData.data_final) {
      newErrors.data_final = 'Data final é obrigatória';
    }

    // Check if end date is after start date
    const startDate = new Date(formData.data_inicial);
    const endDate = new Date(formData.data_final);

    if (startDate > endDate) {
      newErrors.data_final = 'Data final deve ser posterior à data inicial';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    // Check if data has changed
    if (campanhaId && !hasDataChanged()) {
      toast.info('Nenhuma alteração detectada');
      onClose();
      return;
    }

    setIsSubmitting(true);

    try {
      // Prepare data for submission
      const dataToSubmit = {
        ...formData,
        data_inicial: formatDateForBackend(formData.data_inicial),
        data_final: formatDateForBackend(formData.data_final),
      };

      if (campanhaId) {
        // Update existing campanha using the hook
        await updateCampanha({ id: campanhaId, ...dataToSubmit });
      } else {
        // Create new campanha using the hook
        await createCampanha(dataToSubmit);
      }

      onSave();
      onClose();
    } catch (error) {
      console.error('Failed to save campanha:', error);
      toast.error(error.response?.data?.message || 'Falha ao salvar campanha');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (hasDataChanged()) {
      setIsConfirmModalOpen(true);
    } else {
      onClose();
    }
  };

  const handleConfirmClose = () => {
    setIsConfirmModalOpen(false);
    onClose();
  };

  const handleCancelClose = () => {
    setIsConfirmModalOpen(false);
  };

  if (!isOpen) return null;

  const isLoading = isLoadingCampanha || isSubmitting;

  return (
    <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
      <div className="modal-box max-w-2xl p-6 bg-base-100 rounded-lg shadow-xl">
        <div className="flex justify-between items-center border-b border-base-200 pb-4">
          <h3 className="text-2xl font-bold text-base-content text-center">
            {campanhaId ? 'Editar Campanha' : 'Nova Campanha'}
          </h3>
          <button
            onClick={handleClose}
            className="btn btn-circle btn-ghost hover:bg-base-200"
          >
            <FaTimes className="w-5 h-5" />
          </button>
        </div>

        {isLoading ? (
          <Loading />
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-4">
              {/* Status - Moved to top */}
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium">Status</label>
                <input
                  type="checkbox"
                  name="ativo"
                  checked={formData.ativo}
                  onChange={handleChange}
                  className="toggle toggle-primary toggle-sm"
                />
              </div>

              <div className="w-full">
                <label className="block text-sm font-medium mb-1 text-left">Nome</label>
                <input
                  type="text"
                  name="nome"
                  value={formData.nome}
                  onChange={handleChange}
                  className={`input input-bordered input-sm w-full focus:input-primary ${errors.nome ? 'input-error' : ''}`}
                  placeholder="Digite o nome da campanha"
                  required
                />
                {errors.nome && <span className="text-error text-sm mt-1">{errors.nome}</span>}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium mb-1 text-left">Data Inicial</label>
                  <input
                    type="date"
                    name="data_inicial"
                    value={formatDateForDateInput(formData.data_inicial)}
                    onChange={handleChange}
                    className={`input input-bordered input-sm w-full focus:input-primary ${errors.data_inicial ? 'input-error' : ''}`}
                    lang="pt-BR"
                    required
                  />
                  {errors.data_inicial && <span className="text-error text-sm mt-1">{errors.data_inicial}</span>}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1 text-left">Data Final</label>
                  <input
                    type="date"
                    name="data_final"
                    value={formatDateForDateInput(formData.data_final)}
                    onChange={handleChange}
                    className={`input input-bordered input-sm w-full focus:input-primary ${errors.data_final ? 'input-error' : ''}`}
                    lang="pt-BR"
                    required
                  />
                  {errors.data_final && <span className="text-error text-sm mt-1">{errors.data_final}</span>}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 text-left">Descrição</label>
                <textarea
                  name="descricao"
                  value={formData.descricao || ''}
                  onChange={handleChange}
                  className="textarea textarea-bordered w-full h-12 focus:textarea-primary text-sm"
                  placeholder="Descreva os detalhes da campanha"
                  rows="2"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-base-200">
              <button type="button" onClick={handleClose} className="btn btn-outline btn-sm hover:btn-error">
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={isSubmitting}>
                {isSubmitting ? 'Salvando...' : (campanhaId ? 'Salvar Alterações' : 'Criar Campanha')}
              </button>
            </div>
          </form>
        )}
      </div>
      
      <form method="dialog" className="modal-backdrop">
        <button onClick={handleClose}>close</button>
      </form>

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
    </dialog>
  );
}
