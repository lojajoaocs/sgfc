import React, { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-toastify';
import { FaTimes, FaSave, FaExclamationTriangle } from 'react-icons/fa';
import { useCategoriaDespesa } from '../../hooks/useCategoriaDespesa';
import Loading from '../Loading';
import { confirmToastObject } from '../../utils/toastObject';
import { isDuplicateInArray } from '../../utils/textUtils';

export default function CategoriaDespesaModal({ 
  isOpen, 
  onClose, 
  categoriaDespesa, 
  tiposDespesa = [], 
  onSave,
  canCreate = false,  // Default to false for safety
  canEdit = false     // Default to false for safety
}) {
  const { createCategoriaDespesa, updateCategoriaDespesa, isCreating, isUpdating, categoriasDespesa } = useCategoriaDespesa();

  const [formData, setFormData] = useState({
    nome: '',
    tipo_despesa_id: '',
    ativo: true
  });

  const [errors, setErrors] = useState({});
  const [originalData, setOriginalData] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Check for duplicate names using the utility function
  const isDuplicateName = useMemo(() => {
    return isDuplicateInArray(
      formData.nome,
      categoriasDespesa,
      'nome',
      categoriaDespesa?.id
    );
  }, [formData.nome, categoriasDespesa, categoriaDespesa]);

  // Initialize form data when the modal opens or categoriaDespesa changes
  useEffect(() => {
    if (isOpen) {
      if (categoriaDespesa) {
        // For editing existing categoria
        const data = {
          nome: categoriaDespesa.nome || '',
          tipo_despesa_id: categoriaDespesa.tipo_despesa_id || '',
          ativo: categoriaDespesa.ativo !== undefined ? categoriaDespesa.ativo : true
        };
        setFormData(data);
        setOriginalData(data);
      } else {
        // For new categoria
        const data = {
          nome: '',
          tipo_despesa_id: tiposDespesa.length > 0 ? tiposDespesa[0].id : '',
          ativo: true
        };
        setFormData(data);
        setOriginalData(data);
      }
    }
  }, [isOpen, categoriaDespesa, tiposDespesa]);

  const hasDataChanged = () => {
    if (!originalData) return true;

    // Check each field for changes
    if (formData.nome !== originalData.nome) return true;
    if (formData.tipo_despesa_id !== originalData.tipo_despesa_id) return true;
    if (formData.ativo !== originalData.ativo) return true;

    return false;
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

  const submitForm = async () => {
    // Check permissions before submitting
    if (categoriaDespesa && !canEdit) {
      toast.warning('Você não tem permissão para editar categorias de despesa');
      return;
    }
    
    if (!categoriaDespesa && !canCreate) {
      toast.warning('Você não tem permissão para criar categorias de despesa');
      return;
    }

    setIsSaving(true);
    try {
      if (categoriaDespesa) {
        // Update existing categoria
        await updateCategoriaDespesa({
          id: categoriaDespesa.id,
          ...formData
        });
        toast.success('Categoria de despesa atualizada com sucesso!');
      } else {
        // Create new categoria
        await createCategoriaDespesa(formData);
        toast.success('Categoria de despesa criada com sucesso!');
      }

      // Call onSave if provided (for refreshing data)
      if (onSave) {
        onSave();
      }
      onClose();
    } catch (error) {
      console.error('Error saving categoria despesa:', error);
      toast.error(error.response?.data?.error || 'Erro ao salvar categoria de despesa');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    // Check if data has changed
    if (categoriaDespesa && !hasDataChanged()) {
      toast.info('Nenhuma alteração detectada');
      onClose();
      return;
    }

    // Warn about duplicate name but allow submission
    if (isDuplicateName) {
      toast.warn(
        <div>
          <p>Já existe uma categoria com nome similar. Deseja continuar mesmo assim?</p>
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
  const showPermissionWarning = (categoriaDespesa && !canEdit) || (!categoriaDespesa && !canCreate);

  return (
    <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
      <div className="modal-box max-w-sm p-3 bg-base-100 rounded-lg shadow-xl">
        <div className="flex justify-between items-center border-b border-base-200 pb-2">
          <h3 className="text-lg font-bold text-base-content">
            {categoriaDespesa ? 'Editar Categoria de Despesa' : 'Nova Categoria de Despesa'}
          </h3>
          <button
            onClick={handleClose}
            className="btn btn-circle btn-ghost btn-sm"
          >
            <FaTimes className="w-4 h-4" />
          </button>
        </div>

        {(isCreating || isUpdating || isSaving) ? (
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
                  Você não tem permissão para {categoriaDespesa ? 'editar' : 'criar'} categorias de despesa.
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
                    placeholder="Nome da categoria de despesa"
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

              {/* Tipo de Despesa */}
              <div className="form-control">
                <label className="label py-1">
                  <span className="label-text text-xs font-medium">Tipo de Despesa*</span>
                </label>
                <select
                  name="tipo_despesa_id"
                  value={formData.tipo_despesa_id}
                  onChange={handleChange}
                  className={`select select-bordered select-sm w-full text-xs ${errors.tipo_despesa_id ? 'select-error' : ''}`}
                >
                  <option value="" disabled>Selecione um tipo de despesa</option>
                  {tiposDespesa.map(tipo => (
                    <option key={tipo.id} value={tipo.id}>
                      {tipo.nome}
                    </option>
                  ))}
                </select>
                {errors.tipo_despesa_id && (
                  <label className="label py-0">
                    <span className="label-text-alt text-error text-xs">{errors.tipo_despesa_id}</span>
                  </label>
                )}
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
                disabled={isSaving}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={isSaving || showPermissionWarning}
              >
                {isSaving ? (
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

