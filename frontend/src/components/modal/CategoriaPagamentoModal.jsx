import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from 'react-toastify';
import { FaTimes, FaSave, FaExclamationTriangle } from 'react-icons/fa';
import { useCategoriaPagamento } from '../../hooks/useCategoriaPagamento';
import Loading from '../Loading';
import { confirmToastObject } from '../../utils/toastObject';
import { isDuplicateInArray } from '../../utils/textUtils';

export default function CategoriaPagamentoModal({ isOpen, onClose, categoriaPagamento, tiposPagamento }) {
  // Use the hook directly
  const {
    createCategoriaPagamento,
    updateCategoriaPagamento,
    isCreating,
    isUpdating,
    categoriasPagamento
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

  // Check for duplicate names
  const isDuplicateName = useMemo(() => {
    return isDuplicateInArray(
      formData.nome,
      categoriasPagamento,
      'nome',
      categoriaPagamento?.id
    );
  }, [formData.nome, categoriasPagamento, categoriaPagamento]);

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
  }, [categoriaPagamento, tiposPagamento, getInitialFormState]);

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

  const submitForm = async () => {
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

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    // Check if data has changed
    if (categoriaPagamento && !hasDataChanged()) {
      toast.info('Nenhuma alteração detectada');
      onClose(false);
      return;
    }

    // Check for duplicates
    if (isDuplicateName) {
      // Warn about duplicates but allow submission
      toast.warn(
        <div>
          <p>Já existe uma categoria de pagamento com nome similar. Deseja continuar mesmo assim?</p>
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
                onClose(false);
              }}
            >
              Sair sem salvar
            </button>
          </div>
        </div>,
        confirmToastObject
      );
    } else {
      onClose(false);
    }
  };

  if (!isOpen) return null;

  const isLoading = isCreating || isUpdating || isSubmitting;

  return (
    <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
      <div className="modal-box max-w-md p-3 bg-base-100 rounded-lg shadow-xl">
        <div className="flex justify-between items-center border-b border-base-200 pb-2">
          <h3 className="text-lg font-bold text-base-content">
            {categoriaPagamento ? 'Editar Categoria de Pagamento' : 'Nova Categoria de Pagamento'}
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
                    placeholder="Nome da categoria de pagamento"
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

              {/* Tipo de Pagamento */}
              <div className="form-control">
                <label className="label py-1">
                  <span className="label-text text-xs font-medium">Tipo de Pagamento*</span>
                </label>
                <select
                  name="tipo_pagamento_id"
                  value={formData.tipo_pagamento_id}
                  onChange={handleChange}
                  className={`select select-bordered select-sm w-full ${errors.tipo_pagamento_id ? 'select-error' : ''}`}
                >
                  <option value="">Selecione um tipo de pagamento</option>
                  {tiposPagamento && tiposPagamento.map(tipo => (
                    <option key={tipo.id} value={tipo.id}>
                      {tipo.descricao} ({tipo.tipo})
                    </option>
                  ))}
                </select>
                {errors.tipo_pagamento_id && (
                  <label className="label py-0">
                    <span className="label-text-alt text-error text-xs">{errors.tipo_pagamento_id}</span>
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
                className="btn btn-sm btn-outline"
                onClick={handleClose}
                disabled={isLoading}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-sm btn-primary"
                disabled={isLoading}
              >
                <FaSave className="mr-1" size={12} />
                {isLoading ? 'Salvando...' : 'Salvar'}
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
