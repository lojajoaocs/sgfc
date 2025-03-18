import React, { useState, useEffect } from 'react';
import { FaTimes } from 'react-icons/fa';
import { instance } from '../../services/axios';
import { toast } from 'react-toastify';

export default function LojaModal({ isOpen, onClose, lojaId, onSave, campanhas = [] }) {
  const [formData, setFormData] = useState({
    codigo: '',
    nome: '',
    endereco: '',
    cidade: '',
    estado: '',
    regiao: '',
    campanha_id: '',
    ativo: true
  });

  // Define the Regiao enum values
  const regioes = [
    { value: 'Norte', label: 'Norte' },
    { value: 'Nordeste', label: 'Nordeste' },
    { value: 'Centro_Oeste', label: 'Centro-Oeste' },
    { value: 'Sudeste', label: 'Sudeste' },
    { value: 'Sul', label: 'Sul' }
  ];

  useEffect(() => {
    if (isOpen && lojaId) {
      fetchLoja(lojaId);
    } else if (isOpen) {
      resetForm();
    }
  }, [isOpen, lojaId]);

  const resetForm = () => {
    setFormData({
      codigo: '',
      nome: '',
      endereco: '',
      cidade: '',
      estado: '',
      regiao: '',
      campanha_id: '',
      ativo: true
    });
  };

  const fetchLoja = async (id) => {
    try {
      const response = await instance.post('loja/get-by-id/id', { id });
      const loja = response.data;
      setFormData({
        codigo: loja.codigo || '',
        nome: loja.nome || '',
        endereco: loja.endereco || '',
        cidade: loja.cidade || '',
        estado: loja.estado || '',
        regiao: loja.regiao || '',
        campanha_id: loja.campanha_id || '',
        ativo: loja.ativo
      });
    } catch (error) {
      console.error('Error fetching loja:', error);
      toast.error('Failed to load loja');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (lojaId) {
        await instance.put('loja/update/id', {
          id: lojaId,
          ...formData
        });
      } else {
        await instance.post('loja/create', formData);
      }
      toast.success(`Loja ${lojaId ? 'atualizada' : 'criada'} com sucesso`);
      onSave();
    } catch (error) {
      toast.error(error?.message || 'Operação falhou');
    }
  };

  // Lista de estados brasileiros
  const estados = [
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 
    'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 
    'SP', 'SE', 'TO'
  ];

  return (
    <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
      <div className="modal-box max-w-2xl p-6 bg-base-100 rounded-lg shadow-xl">
        <div className="flex justify-between items-center border-b border-base-200 pb-4">
          <h3 className="text-2xl font-bold text-base-content text-center">
            {lojaId ? 'Editar Loja' : 'Nova Loja'}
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
                <label className="block text-sm font-medium mb-1 text-left">Código</label>
                <input
                    type="text"
                    value={formData.codigo}
                    onChange={(e) => {
                        // Only allow numeric characters
                        const numericValue = e.target.value.replace(/\D/g, '');
                        setFormData(prev => ({ ...prev, codigo: numericValue }));
                    }}
                    className="input input-bordered input-sm w-full focus:input-primary"
                    placeholder="Digite o código da loja (apenas números)"
                    required
                    pattern="[0-9]*"
                    inputMode="numeric"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1 text-left">Nome</label>
                <input
                  type="text"
                  value={formData.nome}
                  onChange={(e) => setFormData(prev => ({ ...prev, nome: e.target.value }))}
                  className="input input-bordered input-sm w-full focus:input-primary"
                  placeholder="Digite o nome da loja"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1 text-left">Endereço</label>
              <input
                type="text"
                value={formData.endereco}
                onChange={(e) => setFormData(prev => ({ ...prev, endereco: e.target.value }))}
                className="input input-bordered input-sm w-full focus:input-primary"
                placeholder="Digite o endereço da loja"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-left">Cidade</label>
                <input
                  type="text"
                  value={formData.cidade}
                  onChange={(e) => setFormData(prev => ({ ...prev, cidade: e.target.value }))}
                  className="input input-bordered input-sm w-full focus:input-primary"
                  placeholder="Digite a cidade"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1 text-left">Estado</label>
                <select
                  value={formData.estado}
                  onChange={(e) => setFormData(prev => ({ ...prev, estado: e.target.value }))}
                  className="select select-bordered select-sm w-full focus:select-primary"
                >
                  <option value="">Selecione um estado</option>
                  {estados.map(estado => (
                    <option key={estado} value={estado}>{estado}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1 text-left">Região</label>
                <select
                  value={formData.regiao}
                  onChange={(e) => setFormData(prev => ({ ...prev, regiao: e.target.value }))}
                  className="select select-bordered select-sm w-full focus:select-primary"
                >
                  <option value="">Selecione uma região</option>
                  {regioes.map(regiao => (
                    <option key={regiao.value} value={regiao.value}>{regiao.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1 text-left">Campanha</label>
              <select
                value={formData.campanha_id}
                onChange={(e) => setFormData(prev => ({ ...prev, campanha_id: e.target.value }))}
                className="select select-bordered select-sm w-full focus:select-primary"
                required
              >
                <option value="">Selecione uma campanha</option>
                {campanhas.map(campanha => (
                  <option key={campanha.id} value={campanha.id}>{campanha.nome}</option>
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
              {lojaId ? 'Salvar Alterações' : 'Criar Loja'}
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
