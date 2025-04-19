import React, { useState, useEffect, useMemo } from 'react';
import { FaTimes, FaSave, FaExclamationTriangle } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { isDuplicateInArray } from '../../utils/textUtils';
import { confirmToastObject } from '../../utils/toastObject';
import Loading from '../Loading';
import { useFuncoes } from '../../hooks/useFuncoes';

export default function FuncaoModal({ isOpen, onClose, funcaoId, onSave }) {
  const {
    funcoes,
    isLoading: isFuncoesLoading,
    useFuncaoById,
    createFuncao,
    updateFuncao,
    error,
    clearError
  } = useFuncoes();

  const { data: funcaoData, isLoading: isFuncaoLoading } = useFuncaoById(funcaoId);

  const [formData, setFormData] = useState({
    nome: '',
    codigo: '',
    nivel_acesso: '',
    ativo: true
  });

  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [originalData, setOriginalData] = useState(null);

  // Define the nivel_acesso options
  const nivelAcessoOptions = [
    { value: 'ADMIN', label: 'Administrador' },
    { value: 'GERENTE', label: 'Gerente' },
    { value: 'SUPERVISOR', label: 'Supervisor' },
    { value: 'LIDER', label: 'Lider' },
    { value: 'CONSULTOR_RESPONSAVEL', label: 'Consultor Responsavel' },
    { value: 'CONSULTOR_2', label: 'Consultor 2' },
    { value: 'CONSULTOR_1', label: 'Consultor 1' },
    { value: 'CONSULTOR', label: 'Consultor' },
  ];

  // Check for duplicate name and code
  const isDuplicateName = useMemo(() => {
    return isDuplicateInArray(
      formData.nome,
      funcoes,
      'nome',
      funcaoId
    );
  }, [formData.nome, funcoes, funcaoId]);

  const isDuplicateCodigo = useMemo(() => {
    return isDuplicateInArray(
      formData.codigo,
      funcoes,
      'codigo',
      funcaoId
    );
  }, [formData.codigo, funcoes, funcaoId]);

  useEffect(() => {
    if (isOpen) {
      if (!funcaoId) {
        resetForm();
      }
    }
  }, [isOpen, funcaoId]);

  // Effect to handle funcao data when it's loaded
  useEffect(() => {
    if (funcaoData) {
      const data = {
        nome: funcaoData.nome || '',
        codigo: funcaoData.codigo || '',
        nivel_acesso: funcaoData.nivel_acesso || '',
        ativo: funcaoData.ativo !== undefined ? funcaoData.ativo : true
      };
      setFormData(data);
      setOriginalData(data);
    }
  }, [funcaoData]);

  // Clear error when modal closes
  useEffect(() => {
    if (!isOpen && error) {
      clearError();
    }
  }, [isOpen, error, clearError]);

  const resetForm = () => {
    const initialData = {
      nome: '',
      codigo: '',
      nivel_acesso: '',
      ativo: true
    };
    setFormData(initialData);
    setOriginalData(initialData);
    setErrors({});
  };

  const hasDataChanged = () => {
    if (!originalData) return true;

    return (
      formData.nome !== originalData.nome ||
      formData.codigo !== originalData.codigo ||
      formData.nivel_acesso !== originalData.nivel_acesso ||
      formData.ativo !== originalData.ativo
    );
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.nome.trim()) {
      newErrors.nome = 'Nome é obrigatório';
    }

    if (!formData.codigo.trim()) {
      newErrors.codigo = 'Código é obrigatório';
    }

    if (!formData.nivel_acesso) {
      newErrors.nivel_acesso = 'Nível de acesso é obrigatório';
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
    setIsSaving(true);
    try {
      if (funcaoId) {
        await updateFuncao({
          id: funcaoId,
          ...formData
        });
        toast.success('Função atualizada com sucesso');
      } else {
        await createFuncao(formData);
        toast.success('Função criada com sucesso');
      }
      onSave && onSave();
      onClose();
    } catch (err) {
      console.error('Error saving funcao:', err);
      toast.error(err?.response?.data?.error || 'Falha ao salvar função');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    // Check if data has changed
    if (funcaoId && !hasDataChanged()) {
      toast.info('Nenhuma alteração detectada');
      onClose();
      return;
    }

    // Check for duplicates
    const hasDuplicates = isDuplicateName || isDuplicateCodigo;

    if (hasDuplicates) {
      let message = '';
      if (isDuplicateName && isDuplicateCodigo) {
        message = 'Já existe uma função com nome e código similares.';
      } else if (isDuplicateName) {
        message = 'Já existe uma função com nome similar.';
      } else {
        message = 'Já existe uma função com código similar.';
      }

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

  const isLoading = isFuncoesLoading || isFuncaoLoading;

  if (!isOpen) return null;

  return (
    <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
      <div className="modal-box max-w-sm p-3 bg-base-100 rounded-lg shadow-xl">
        <div className="flex justify-between items-center border-b border-base-200 pb-2">
          <h3 className="text-lg font-bold text-base-content">
            {funcaoId ? 'Editar Função' : 'Nova Função'}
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
                  <span className="label-text font-medium text-xs">Nome*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="nome"
                    value={formData.nome}
                    onChange={handleChange}
                    className={`input input-bordered input-sm w-full ${errors.nome ? 'input-error' : ''} ${isDuplicateName ? 'border-warning' : ''}`}
                    placeholder="Digite o nome da função"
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
              
              {/* Código */}
              <div className="form-control">
                <label className="label py-1">
                  <span className="label-text font-medium text-xs">Código*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="codigo"
                    value={formData.codigo}
                    onChange={handleChange}
                    className={`input input-bordered input-sm w-full ${errors.codigo ? 'input-error' : ''} ${isDuplicateCodigo ? 'border-warning' : ''}`}
                    placeholder="Digite o código da função"
                  />
                  {isDuplicateCodigo && (
                    <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                      <FaExclamationTriangle className="text-warning" />
                    </div>
                  )}
                </div>
                {errors.codigo && (
                  <label className="label py-0">
                    <span className="label-text-alt text-error text-xs">{errors.codigo}</span>
                  </label>
                )}
                {isDuplicateCodigo && (
                  <label className="label py-0">
                    <span className="label-text-alt text-warning text-xs">Código já cadastrado</span>
                  </label>
                )}
              </div>

              {/* Nível de Acesso */}
              <div className="form-control">
                <label className="label py-1">
                  <span className="label-text font-medium text-xs">Nível de Acesso*</span>
                </label>
                <select
                  name="nivel_acesso"
                  value={formData.nivel_acesso}
                  onChange={handleChange}
                  className={`select select-bordered select-sm w-full text-xs ${errors.nivel_acesso ? 'select-error' : ''}`}
                >
                  <option value="">Selecione um nível de acesso</option>
                  {nivelAcessoOptions.map(option => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
                {errors.nivel_acesso && (
                  <label className="label py-0">
                    <span className="label-text-alt text-error text-xs">{errors.nivel_acesso}</span>
                  </label>
                )}
              </div>

              {/* Status */}
              <div className="form-control">
                <label className="label cursor-pointer justify-between py-1">
                  <span className="label-text font-medium text-xs">Status</span>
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
                disabled={isSaving}
              >
                {isSaving ? (
                  <>
                    <span className="loading loading-spinner loading-xs mr-1"></span>
                    Salvando...
                  </>
                ) : (
                  <>
                    <FaSave className="mr-1" />
                    {funcaoId ? 'Atualizar' : 'Criar'}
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
