import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from "react-toastify";
import { FaTimes, FaSave, FaExclamationTriangle } from 'react-icons/fa';
import { registerLocale } from 'react-datepicker';
import ptBR from 'date-fns/locale/pt-BR';
import "react-datepicker/dist/react-datepicker.css";
import { useCampanhas } from '../../hooks/useCampanhas';
import { formatDateForBackend } from '../../utils/formattDateCurrency';
import Loading from '../Loading';
import { confirmToastObject } from '../../utils/toastObject';
import { isDuplicateInArray } from '../../utils/textUtils';

registerLocale('pt-BR', ptBR);

export default function CampanhaModal({
  isOpen,
  onClose,
  campanha,
  onSave,
  canCreate = false,
  canEdit = false
}) {
  const {
    useCampanhaById,
    createCampanha,
    updateCampanha,
    isCreating,
    isUpdating,
    campanhas
  } = useCampanhas();

  // Fetch campanha details using the hook if campanha.id is provided
  const {
    data: campanhaData,
    isLoading: isLoadingCampanha,
    error: campanhaError
  } = useCampanhaById(campanha?.id);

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

  // Check for duplicate names
  const isDuplicateName = useMemo(() => {
    return isDuplicateInArray(
      formData.nome,
      campanhas,
      'nome',
      campanha?.id
    );
  }, [formData.nome, campanhas, campanha]);

  // Process campanha data when it's loaded
  useEffect(() => {
    if (isOpen) {
      if (campanha && campanhaData) {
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
  }, [isOpen, campanha, campanhaData]);

  // Show error toast if campanha fetch fails
  useEffect(() => {
    if (campanhaError) {
      toast.error('Falha ao carregar detalhes da campanha');
    }
  }, [campanhaError]);

  const hasDataChanged = useCallback(() => {
    if (!originalData) return true;

    // Check each field for changes
    if (formData.nome !== originalData.nome) return true;
    if (formData.descricao !== originalData.descricao) return true;
    if (formData.data_inicial !== originalData.data_inicial) return true;
    if (formData.data_final !== originalData.data_final) return true;
    if (formData.ativo !== originalData.ativo) return true;

    return false;
  }, [formData, originalData]);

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

    // Validate required fields
    if (!formData.nome.trim()) {
      newErrors.nome = 'Nome é obrigatório';
    }

    if (!formData.data_inicial) {
      newErrors.data_inicial = 'Data inicial é obrigatória';
    }

    if (!formData.data_final) {
      newErrors.data_final = 'Data final é obrigatória';
    }

    // Validate date range
    if (formData.data_inicial && formData.data_final) {
      const startDate = new Date(formData.data_inicial);
      const endDate = new Date(formData.data_final);

      if (endDate < startDate) {
        newErrors.data_final = 'Data final deve ser posterior à data inicial';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const submitForm = async () => {
    // Check permissions before submitting
    if (campanha && !canEdit) {
      toast.warning('Você não tem permissão para editar campanhas');
      return;
    }

    if (!campanha && !canCreate) {
      toast.warning('Você não tem permissão para criar campanhas');
      return;
    }

    setIsSubmitting(true);
    try {
      // Format dates for backend
      const formattedData = {
        ...formData,
        data_inicial: formatDateForBackend(formData.data_inicial, 'yyyy-MM-dd'),
        data_final: formatDateForBackend(formData.data_final, 'yyyy-MM-dd')
      };

      if (campanha) {
        // Update existing campanha
        await updateCampanha({
          id: campanha.id,
          ...formattedData
        });
        toast.success('Campanha atualizada com sucesso!');
      } else {
        // Create new campanha
        await createCampanha(formattedData);
        toast.success('Campanha criada com sucesso!');
      }

      // Call onSave if provided (for refreshing data)
      if (onSave) {
        onSave();
      }
      onClose();
    } catch (error) {
      console.error('Error saving campanha:', error);
      toast.error(error.response?.data?.error || 'Erro ao salvar campanha');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    // Check if data has changed
    if (campanha && !hasDataChanged()) {
      toast.info('Nenhuma alteração detectada');
      onClose();
      return;
    }

    // Warn about duplicate name but allow submission
    if (isDuplicateName) {
      toast.warn(
        <div>
          <p>Já existe uma campanha com nome similar. Deseja continuar mesmo assim?</p>
          <div className="flex justify-end mt-2 gap-2">
            <button
              className="btn btn-xs btn-outline"
              onClick={() => toast.dismiss()}
            >
              Cancelar
            </button>
            <button
              className="btn btn-xs btn-warning"
              onClick={() => {
                toast.dismiss();
                submitForm();
              }}
            >
              Continuar
            </button>
          </div>
        </div>,
        confirmToastObject
      );
      return;
    }

    // If no duplicate, submit directly
    submitForm();
  };

  const handleClose = () => {
    if (hasDataChanged()) {
      // Use toast for confirmation instead of modal
      toast.warn(
        <div>
          <p>Há alterações não salvas. Deseja realmente sair?</p>
          <div className="flex justify-end mt-2 gap-2">
            <button
              className="btn btn-xs btn-outline"
              onClick={() => toast.dismiss()}
            >
              Cancelar
            </button>
            <button
              className="btn btn-xs btn-warning"
              onClick={() => {
                toast.dismiss();
                onClose();
              }}
            >
              Sair sem salvar
            </button>
          </div>
        </div>,
        confirmToastObject
      );
    } else {
      onClose();
    }
  };

  if (!isOpen) return null;

  // Show permission warning if needed
  const showPermissionWarning = (campanha && !canEdit) || (!campanha && !canCreate);
  const isLoading = isLoadingCampanha || isCreating || isUpdating || isSubmitting;

  return (
    <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
      <div className="modal-box max-w-md p-3 bg-base-100 rounded-lg shadow-xl">
        <div className="flex justify-between items-center border-b border-base-200 pb-2">
          <h3 className="text-lg font-bold text-base-content">
            {campanha ? 'Editar Campanha' : 'Nova Campanha'}
          </h3>
          <button
            onClick={handleClose}
            className="btn btn-circle btn-ghost btn-sm"
          >
            <FaTimes className="w-4 h-4" />
          </button>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center py-8">
            <Loading />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-3 space-y-2">
            {/* Permission warning */}
            {showPermissionWarning && (
              <div className="alert alert-warning p-2 mb-2">
                <FaExclamationTriangle className="mr-1" />
                <span className="text-xs">
                  Você não tem permissão para {campanha ? 'editar' : 'criar'} campanhas.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2">
              {/* Nome */}
              <div className="form-control">
                <label className="label py-1">
                  <span className="label-text text-xs font-medium">Nome*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="nome"
                    value={formData.nome}
                    onChange={handleChange}
                    className={`input input-bordered input-sm w-full ${errors.nome ? 'input-error' : ''} ${isDuplicateName ? 'border-warning' : ''}`}
                    placeholder="Nome da campanha"
                  />
                  {isDuplicateName && (
                    <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                      <FaExclamationTriangle className="text-warning" />
                    </div>
                  )}
                </div>
                {errors.nome && (
                  <label className="label py-0">
                    <span className="label-text-alt text-error text-xs">{errors.nome}</span>
                  </label>
                )}
                {isDuplicateName && (
                  <label className="label py-0">
                    <span className="label-text-alt text-warning text-xs">Nome já cadastrado</span>
                  </label>
                )}
              </div>

              {/* Descrição */}
              <div className="form-control">
                <label className="label py-1">
                  <span className="label-text text-xs font-medium">Descrição</span>
                </label>
                <textarea
                  name="descricao"
                  value={formData.descricao || ''}
                  onChange={handleChange}
                  className="textarea textarea-bordered textarea-sm w-full"
                  placeholder="Descrição da campanha"
                  rows="2"
                ></textarea>
              </div>

              {/* Data Inicial e Final */}
              <div className="grid grid-cols-2 gap-2">
                <div className="form-control">
                  <label className="label py-1">
                    <span className="label-text text-xs font-medium">Data Inicial*</span>
                  </label>
                  <input
                    type="date"
                    name="data_inicial"
                    value={formData.data_inicial}
                    onChange={handleChange}
                    className={`input input-bordered input-sm w-full ${errors.data_inicial ? 'input-error' : ''}`}
                  />
                  {errors.data_inicial && (
                    <label className="label py-0">
                      <span className="label-text-alt text-error text-xs">{errors.data_inicial}</span>
                    </label>
                  )}
                </div>

                <div className="form-control">
                  <label className="label py-1">
                    <span className="label-text text-xs font-medium">Data Final*</span>
                  </label>
                  <input
                    type="date"
                    name="data_final"
                    value={formData.data_final}
                    onChange={handleChange}
                    className={`input input-bordered input-sm w-full ${errors.data_final ? 'input-error' : ''}`}
                  />
                  {errors.data_final && (
                    <label className="label py-0">
                      <span className="label-text-alt text-error text-xs">{errors.data_final}</span>
                    </label>
                  )}
                </div>
              </div>

              {/* Status */}
              <div className="form-control">
                <label className="label cursor-pointer justify-between py-1">
                  <span className="label-text text-xs font-medium">Status</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs">{formData.ativo ? 'Ativo' : 'Inativo'}</span>
                    <input
                      type="checkbox"
                      name="ativo"
                      checked={formData.ativo}
                      onChange={handleChange}
                      className="toggle toggle-primary toggle-xs"
                    />
                  </div>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-base-200 mt-2">
              <button
                type="button"
                onClick={handleClose}
                className="btn btn-outline btn-sm"
                disabled={isSubmitting}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={isSubmitting || showPermissionWarning}
              >
                {isSubmitting ? (
                  <>
                    <span className="loading loading-spinner loading-xs mr-1"></span>
                    Salvando...
                  </>
                ) : (
                  <>
                    <FaSave className="mr-1" />
                    Salvar
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>

      <form method="dialog" className="modal-backdrop">
        <button onClick={handleClose}>close</button>
      </form>
    </dialog>
  );
}



