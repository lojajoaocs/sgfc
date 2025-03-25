import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { FaTimes } from 'react-icons/fa';
import { instance } from '../../services/axios';
import { toast } from 'react-toastify';

export default function FuncaoModal({ isOpen, onClose, funcaoId, onSave }) {
  const [formData, setFormData] = useState({
    nome: '',
    codigo: '',
    nivel_acesso: '',
    ativo: true
  });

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
    
  useEffect(() => {
    if (isOpen && funcaoId) {
      fetchFuncao(funcaoId);
    } else if (isOpen) {
      resetForm();
    }
  }, [isOpen, funcaoId]);

  const resetForm = () => {
    setFormData({
      nome: '',
      codigo: '',
      nivel_acesso: '',
      ativo: true
    });
  };

  const fetchFuncao = async (id) => {
    try {
      const response = await instance.post('funcao/get-by-id/id', { id });
      const funcao = response.data;
      setFormData({
        nome: funcao.nome || '',
        codigo: funcao.codigo || '',
        nivel_acesso: funcao.nivel_acesso || '',
        ativo: funcao.ativo
      });
    } catch (error) {
      console.error('Error fetching funcao:', error);
      toast.error('Failed to load funcao');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (funcaoId) {
        await instance.put('funcao/update/id', {
          id: funcaoId,
          ...formData
        });
      } else {
        await instance.post('funcao/create', formData);
      }
      toast.success(`Função ${funcaoId ? 'atualizada' : 'criada'} com sucesso`);
      onSave();
    } catch (error) {
      toast.error(error?.message || 'Operação falhou');
    }
  };

  return (
    <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
      <div className="modal-box max-w-2xl p-6 bg-base-100 rounded-lg shadow-xl">
        <div className="flex justify-between items-center border-b border-base-200 pb-4">
          <h3 className="text-2xl font-bold text-base-content text-center">
            {funcaoId ? 'Editar Função' : 'Nova Função'}
          </h3>
          <button
            onClick={onClose}
            className="btn btn-circle btn-ghost hover:bg-base-200"
          >
            <FaTimes className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-left">Nome</label>
                <input
                  type="text"
                  value={formData.nome}
                  onChange={(e) => setFormData(prev => ({ ...prev, nome: e.target.value }))}
                  className="input input-bordered input-sm w-full focus:input-primary"
                  placeholder="Digite o nome da função"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1 text-left">Código</label>
                <input
                  type="text"
                  value={formData.codigo}
                  onChange={(e) => setFormData(prev => ({ ...prev, codigo: e.target.value }))}
                  className="input input-bordered input-sm w-full focus:input-primary"
                  placeholder="Digite o código da função"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1 text-left">Nível de Acesso</label>
              <select
                value={formData.nivel_acesso}
                onChange={(e) => setFormData(prev => ({ ...prev, nivel_acesso: e.target.value }))}
                className="select select-bordered select-sm w-full focus:select-primary"
                required
              >
                <option value="">Selecione um nível de acesso</option>
                {nivelAcessoOptions.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Status</label>
              <input
                type="checkbox"
                checked={formData.ativo}
                onChange={(e) => setFormData(prev => ({ ...prev, ativo: e.target.checked }))}
                className="toggle toggle-primary toggle-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-base-200">
            <button type="button" onClick={onClose} className="btn btn-outline btn-sm hover:btn-error">
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              {funcaoId ? 'Salvar Alterações' : 'Criar Função'}
            </button>
          </div>
        </form>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button onClick={onClose}>close</button>
      </form>
    </dialog>
  );
}

FuncaoModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  funcaoId: PropTypes.string,
  onSave: PropTypes.func.isRequired
};
