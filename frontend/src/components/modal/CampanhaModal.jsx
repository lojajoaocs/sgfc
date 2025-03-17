import React, { useState, useEffect } from 'react';
import { instance } from '../../services/axios';
import { toast } from "react-toastify";
import { FaTimes } from 'react-icons/fa';
import DatePicker from 'react-datepicker';
import { registerLocale } from 'react-datepicker';
import ptBR from 'date-fns/locale/pt-BR';
import "react-datepicker/dist/react-datepicker.css";

registerLocale('pt-BR', ptBR);

export default function CampanhaModal({ isOpen, onClose, campanhaId, onSave }) {
  const [formData, setFormData] = useState({
    nome: '',
    descricao: '',
    data_inicial: new Date().toISOString().split('T')[0],
    data_final: new Date().toISOString().split('T')[0],
    ativo: true
  });

  useEffect(() => {
    if (isOpen && campanhaId) {
      fetchCampanha(campanhaId);
    } else if (isOpen) {
      resetForm();
    }
  }, [isOpen, campanhaId]);

  const resetForm = () => {
    setFormData({
      nome: '',
      descricao: '',
      data_inicial: new Date().toISOString().split('T')[0],
      data_final: new Date().toISOString().split('T')[0],
      ativo: true
    });
  };

  const fetchCampanha = async (id) => {
    try {
      const response = await instance.post('campanha/get-by-id/id', { id });
      const campanha = response.data;
      setFormData({
        nome: campanha.nome || '',
        descricao: campanha.descricao || '',
        data_inicial: new Date(campanha.data_inicial).toISOString().split('T')[0],
        data_final: new Date(campanha.data_final).toISOString().split('T')[0],
        ativo: campanha.ativo
      });
    } catch (error) {
      console.error('Error fetching campanha:', error);
      toast('Failed to load campanha', 'error', 4000);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (campanhaId) {
        await instance.put('campanha/update/id', {id: campanhaId, ...formData});
      } else {
        await instance.post('campanha/create', formData);
      }
      toast(`Campanha ${campanhaId ? 'updated' : 'created'} successfully`, 'success', 4000);
      onSave();
    } catch (error) {
      toast(error?.response?.data?.message || 'Operation failed', 'error', 4000);
    }
  };

  return (
    <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
      <div className="modal-box max-w-2xl p-6 bg-base-100 rounded-lg shadow-xl">
        <div className="flex justify-between items-center border-b border-base-200 pb-4">
          <h3 className="text-2xl font-bold text-base-content text-center">
            {campanhaId ? 'Editar Campanha' : 'Nova Campanha'}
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
            <div className="w-full">
              <label className="block text-sm font-medium mb-1 text-left">Nome</label>
              <input
                type="text"
                value={formData.nome}
                onChange={(e) => setFormData(prev => ({ ...prev, nome: e.target.value }))}
                className="input input-bordered input-sm w-full focus:input-primary"
                placeholder="Digite o nome da campanha"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium mb-1 text-left">Data Inicial</label>
               {/*  <DatePicker
                  selected={new Date(formData.data_inicial)}
                  onChange={(date) => setFormData(prev => ({ 
                    ...prev, 
                    data_inicial: date.toISOString().split('T')[0]
                  }))}
                  className="input input-bordered input-sm w-full focus:input-primary"
                  locale="pt-BR"
                  dateFormat="dd/MM/yyyy"
                  required
                /> */}
                <input
                  type="date"
                  value={formData.data_inicial}
                  onChange={(e) => setFormData(prev => ({ ...prev, data_inicial: e.target.value }))}
                  className="input input-bordered input-sm w-full focus:input-primary"
                  lang="pt-BR"
                  locale="pt-BR"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 text-left">Data Final</label>
                {/* <DatePicker
                    selected={new Date(formData.data_final)}
                    onChange={(date) => setFormData(prev => ({ 
                      ...prev, 
                      data_final: date.toISOString().split('T')[0]
                    }))}
                    className="input input-bordered input-sm w-full focus:input-primary"
                    locale="pt-BR"
                    dateFormat="dd/MM/yyyy"
                    required
                  /> */}
                <input
                  type="date"
                  value={formData.data_final}
                  onChange={(e) => setFormData(prev => ({ ...prev, data_final: e.target.value }))}
                  className="input input-bordered input-sm w-full focus:input-primary"
                  lang="pt-BR"
                  locale="pt-BR"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1 text-left">Descrição</label>
              <textarea
                value={formData.descricao}
                onChange={(e) => setFormData(prev => ({ ...prev, descricao: e.target.value }))}
                className="textarea textarea-bordered w-full h-12 focus:textarea-primary text-sm"
                placeholder="Descreva os detalhes da campanha"
                rows="2"
              />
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
              {campanhaId ? 'Salvar Alterações' : 'Criar Campanha'}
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
