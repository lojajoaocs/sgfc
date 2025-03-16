import React, { useState, useEffect } from 'react';
import { instance } from '../../services/axios';
import { toast } from "react-toastify";
import { FaTimes } from 'react-icons/fa';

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
      fetchCampanha();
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

  const fetchCampanha = async () => {
    try {
      const response = await instance.get(`/campanhas/${campanhaId}`);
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
        toast('Failed to load campanha', 'error',4000);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (campanhaId) {
        await instance.put(`/campanhas/${campanhaId}`, formData);
      } else {
        await instance.post('/campanhas', formData);
      }
      toast(`Campanha ${campanhaId ? 'updated' : 'created'} successfully`, 'success',4000);
      onSave();
    } catch (error) {
      toast(error?.response?.data?.message || 'Operation failed', 'error', 4000);
    }
  };

  return (
    <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
      <div className="modal-box">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-lg">
            {campanhaId ? 'Edit Campanha' : 'New Campanha'}
          </h3>
          <button onClick={onClose} className="btn btn-sm btn-circle btn-ghost">
            <FaTimes />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="form-control">
            <label className="label">
              <span className="label-text">Nome</span>
            </label>
            <input
              type="text"
              value={formData.nome}
              onChange={(e) => setFormData(prev => ({ ...prev, nome: e.target.value }))}
              className="input input-bordered w-full"
              required
            />
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Descrição</span>
            </label>
            <textarea
              value={formData.descricao}
              onChange={(e) => setFormData(prev => ({ ...prev, descricao: e.target.value }))}
              className="textarea textarea-bordered h-24"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="form-control">
              <label className="label">
                <span className="label-text">Data Inicial</span>
              </label>
              <input
                type="date"
                value={formData.data_inicial}
                onChange={(e) => setFormData(prev => ({ ...prev, data_inicial: e.target.value }))}
                className="input input-bordered"
                required
              />
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Data Final</span>
              </label>
              <input
                type="date"
                value={formData.data_final}
                onChange={(e) => setFormData(prev => ({ ...prev, data_final: e.target.value }))}
                className="input input-bordered"
                required
              />
            </div>
          </div>

          <div className="form-control">
            <label className="label cursor-pointer">
              <span className="label-text">Ativo</span>
              <input
                type="checkbox"
                checked={formData.ativo}
                onChange={(e) => setFormData(prev => ({ ...prev, ativo: e.target.checked }))}
                className="toggle toggle-primary"
              />
            </label>
          </div>

          <div className="modal-action">
            <button type="submit" className="btn btn-primary">
              {campanhaId ? 'Save Changes' : 'Create Campanha'}
            </button>
            <button type="button" onClick={onClose} className="btn btn-ghost">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
