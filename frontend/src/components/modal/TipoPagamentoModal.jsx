import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from "react-toastify";
import { FaTimes, FaSave, FaExclamationTriangle } from 'react-icons/fa';
import { useTipoPagamento } from '../../hooks/useTipoPagamento';
import { useCategoriaPagamento } from '../../hooks/useCategoriaPagamento';
import Loading from '../Loading';
import { confirmToastObject } from '../../utils/toastObject';
import { isDuplicateInArray } from '../../utils/textUtils';

export default function TipoPagamentoModal({
  isOpen,
  onClose,
  tipoPagamento,
  onSave,
  canCreate = false,
  canEdit = false
}) {
  const {
    createTipoPagamento,
    updateTipoPagamento,
    isCreating,
    isUpdating,
    tiposPagamento
  } = useTipoPagamento();

  const { categoriasPagamento, isLoading: isLoadingCategorias } = useCategoriaPagamento();

  // Initial form state
  const getInitialFormState = () => ({
    descricao: '',
    tipo: '',
    categoria_pagamento_id: '',
    ativo: true
  });

  const [formData, setFormData] = useState(getInitialFormState());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [originalData, setOriginalData] = useState(null);

  // Check for duplicate descriptions
  const isDuplicateDescription = useMemo(() => {
    return isDuplicateInArray(
      formData.descricao,
      tiposPagamento,
      'descricao',
      tipoPagamento?.id
    );
  }, [formData.descricao, tiposPagamento, tipoPagamento]);

  // Check for duplicate types
  const isDuplicateType = useMemo(() => {
    return isDuplicateInArray(
      formData.tipo,
      tiposPagamento,
      'tipo',
      tipoPagamento?.id
    );
  }, [formData.tipo, tiposPagamento, tipoPagamento]);

  // Process tipoPagamento data when it's loaded
  useEffect(() => {
    if (isOpen) {
      if (tipoPagamento) {
        // Use the data directly from the prop
        // Extract categoria_pagamento_id from the first item in categoriasPagamentos array if it exists
        const categoria_pagamento_id = tipoPagamento.categoriasPagamentos && 
                                      tipoPagamento.categoriasPagamentos.length > 0 ? 
                                      tipoPagamento.categoriasPagamentos[0].id : '';
        
        setFormData({
          id: tipoPagamento.id,
          descricao: tipoPagamento.descricao || '',
          tipo: tipoPagamento.tipo || '',
          categoria_pagamento_id: categoria_pagamento_id,
          ativo: tipoPagamento.ativo !== undefined ? tipoPagamento.ativo : true
        });
        
        setOriginalData({
          id: tipoPagamento.id,
          descricao: tipoPagamento.descricao || '',
          tipo: tipoPagamento.tipo || '',
          categoria_pagamento_id: categoria_pagamento_id,
          ativo: tipoPagamento.ativo !== undefined ? tipoPagamento.ativo : true
        });
      } else {
        // Reset form for new tipoPagamento
        const initialState = getInitialFormState();
        setFormData(initialState);
        setOriginalData(initialState);
      }
    }
  }, [isOpen, tipoPagamento]);

  const hasDataChanged = useCallback(() => {
    if (!originalData) return true;

    // Check each field for changes
    if (formData.descricao !== originalData.descricao) return true;
    if (formData.tipo !== originalData.tipo) return true;
    if (formData.categoria_pagamento_id !== originalData.categoria_pagamento_id) return true;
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
    if (!formData.descricao.trim()) {
      newErrors.descricao = 'Descrição é obrigatória';
    }
    if (!formData.tipo.trim()) {
      newErrors.tipo = 'Tipo é obrigatório';
    }

    if (!formData.categoria_pagamento_id) {
      newErrors.categoria_pagamento_id = 'Categoria de pagamento é obrigatória';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const submitForm = async () => {
    // Check permissions before submitting
    if (tipoPagamento && !canEdit) {
      toast.warning('Você não tem permissão para editar tipos de pagamento');
      return;
    }

    if (!tipoPagamento && !canCreate) {
      toast.warning('Você não tem permissão para criar tipos de pagamento');
      return;
    }

    setIsSubmitting(true);
    try {
      if (tipoPagamento) {
        // Update existing tipoPagamento
        await updateTipoPagamento({
          id: tipoPagamento.id,
          ...formData
        });
        toast.success('Tipo de pagamento atualizado com sucesso!');
      } else {
        // Create new tipoPagamento
        await createTipoPagamento(formData);
        toast.success('Tipo de pagamento criado com sucesso!');
      }

      // Call onSave if provided (for refreshing data)
      if (onSave) {
        onSave();
      }
      onClose();
    } catch (error) {
      console.error('Error saving tipo pagamento:', error);
      toast.error(error.response?.data?.error || 'Erro ao salvar tipo de pagamento');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    // Check if data has changed
    if (tipoPagamento && !hasDataChanged()) {
      toast.info('Nenhuma alteração detectada');
      onClose();
      return;
    }

    // Check for duplicates
    const hasDuplicates = isDuplicateDescription || isDuplicateType;

    if (hasDuplicates) {
      let message = '';
      if (isDuplicateDescription && isDuplicateType) {
        message = 'Já existe um tipo de pagamento com descrição e tipo similares.';
      } else if (isDuplicateDescription) {
        message = 'Já existe um tipo de pagamento com descrição similar.';
      } else {
        message = 'Já existe um tipo de pagamento com tipo similar.';
      }

      // Warn about duplicates but allow submission
      toast.warn(
        <div>
          <p>{message} Deseja continuar mesmo assim?</p>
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

    // If no duplicates, submit directly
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
  const showPermissionWarning = (tipoPagamento && !canEdit) || (!tipoPagamento && !canCreate);
  const isLoading = isCreating || isUpdating || isSubmitting || isLoadingCategorias;

  return (
    <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
      <div className="modal-box max-w-md p-3 bg-base-100 rounded-lg shadow-xl">
        <div className="flex justify-between items-center border-b border-base-200 pb-2">
          <h3 className="text-lg font-bold text-base-content">
            {tipoPagamento ? 'Editar Tipo de Pagamento' : 'Novo Tipo de Pagamento'}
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
                  Você não tem permissão para {tipoPagamento ? 'editar' : 'criar'} tipos de pagamento.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2">
              {/* Descrição */}
              <div className="form-control">
                <label className="label py-1">
                  <span className="label-text text-xs font-medium">Descrição*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="descricao"
                    value={formData.descricao}
                    onChange={handleChange}
                    className={`input input-bordered input-sm w-full ${errors.descricao ? 'input-error' : ''} ${isDuplicateDescription ? 'border-warning' : ''}`}
                    placeholder="Descrição do tipo de pagamento"
                  />
                  {isDuplicateDescription && (
                    <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                      <FaExclamationTriangle className="text-warning" />
                    </div>
                  )}
                </div>
                {errors.descricao && (
                  <label className="label py-0">
                    <span className="label-text-alt text-error text-xs">{errors.descricao}</span>
                  </label>
                )}
                {isDuplicateDescription && (
                  <label className="label py-0">
                    <span className="label-text-alt text-warning text-xs">Descrição já cadastrada</span>
                  </label>
                )}
              </div>

              {/* Tipo */}
              <div className="form-control">
                <label className="label py-1">
                  <span className="label-text text-xs font-medium">Tipo*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="tipo"
                    value={formData.tipo}
                    onChange={handleChange}
                    className={`input input-bordered input-sm w-full ${errors.tipo ? 'input-error' : ''} ${isDuplicateType ? 'border-warning' : ''}`}
                    placeholder="Tipo do pagamento (ex: CARTAO_CREDITO)"
                  />
                  {isDuplicateType && (
                    <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                      <FaExclamationTriangle className="text-warning" />
                    </div>
                  )}
                </div>
                {errors.tipo && (
                  <label className="label py-0">
                    <span className="label-text-alt text-error text-xs">{errors.tipo}</span>
                  </label>
                )}
                {isDuplicateType && (
                  <label className="label py-0">
                    <span className="label-text-alt text-warning text-xs">Tipo já cadastrado</span>
                  </label>
                )}
              </div>

              {/* Categoria de Pagamento */}
              <div className="form-control">
                <label className="label py-1">
                  <span className="label-text text-xs font-medium">Categoria de Pagamento*</span>
                </label>
                <select
                  name="categoria_pagamento_id"
                  value={formData.categoria_pagamento_id}
                  onChange={handleChange}
                  className={`select select-bordered select-sm w-full ${errors.categoria_pagamento_id ? 'select-error' : ''}`}
                >
                  <option value="">Selecione uma categoria</option>
                  {categoriasPagamento?.map(categoria => (
                    <option key={categoria.id} value={categoria.id}>
                      {categoria.nome}
                    </option>
                  ))}
                </select>
                {errors.categoria_pagamento_id && (
                  <label className="label py-0">
                    <span className="label-text-alt text-error text-xs">{errors.categoria_pagamento_id}</span>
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

            <div className="flex justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={handleClose}
                className="btn btn-sm btn-outline"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-sm btn-primary"
                disabled={isSubmitting || showPermissionWarning}
              >
                <FaSave className="mr-1" size={12} />
                Salvar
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

