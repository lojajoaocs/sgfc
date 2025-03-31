import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { FaTimes, FaSave } from 'react-icons/fa';
import { useCategoriaDespesa } from '../../hooks/useCategoriaDespesa';
import ConfirmationModal from './ConfirmationModal';
import Loading from '../Loading';

export default function CategoriaDespesaModal({ isOpen, onClose, categoriaDespesa, tiposDespesa = [] }) {
  const { createCategoriaDespesa, updateCategoriaDespesa, isCreating, isUpdating } = useCategoriaDespesa();
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    nome: '',
    tipo_despesa_id: '',
    ativo: true
  });
  
  const [errors, setErrors] = useState({});
  const [originalData, setOriginalData] = useState(null);
  
  useEffect(() => {
    if (categoriaDespesa) {
      const data = {
        nome: categoriaDespesa.nome || '',
        tipo_despesa_id: categoriaDespesa.tipo_despesa_id || '',
        ativo: categoriaDespesa.ativo !== undefined ? categoriaDespesa.ativo : true
      };
      setFormData(data);
      setOriginalData(data);
    } else {
      // For new categoria, set default values but ensure tipo_despesa_id is set if tiposDespesa exists
      const data = {
        nome: '',
        tipo_despesa_id: tiposDespesa.length > 0 ? tiposDespesa[0].id : '',
        ativo: true
      };
      setFormData(data);
      setOriginalData(data);
    }
  }, [categoriaDespesa, tiposDespesa]);
  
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
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    // Check if data has changed
    if (categoriaDespesa && !hasDataChanged()) {
      toast.info('Nenhuma alteração detectada');
      onClose();
      return;
    }
    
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
      onClose(true); // Close modal and refresh data
    } catch (error) {
      console.error('Error saving categoria despesa:', error);
      toast.error(error.response?.data?.error || 'Erro ao salvar categoria de despesa');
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
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-base-100 rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold">
              {categoriaDespesa ? 'Editar Categoria de Despesa' : 'Nova Categoria de Despesa'}
            </h3>
            <button
              onClick={handleClose}
              className="btn btn-sm btn-circle btn-ghost"
            >
              <FaTimes />
            </button>
          </div>
          
          {(isCreating || isUpdating) ? (
            <Loading />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Nome */}
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Nome*</span>
                  </label>
                  <input
                    type="text"
                    name="nome"
                    value={formData.nome}
                    onChange={handleChange}
                    className={`input input-bordered w-full ${errors.nome ? 'input-error' : ''}`}
                    placeholder="Nome da categoria de despesa"
                  />
                  {errors.nome && <span className="text-error text-sm mt-1">{errors.nome}</span>}
                </div>
                
                {/* Tipo de Despesa */}
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Tipo de Despesa*</span>
                  </label>
                  <select
                    name="tipo_despesa_id"
                    value={formData.tipo_despesa_id}
                    onChange={handleChange}
                    className={`select select-bordered w-full ${errors.tipo_despesa_id ? 'select-error' : ''}`}
                  >
                    <option value="" disabled>Selecione um tipo de despesa</option>
                    {tiposDespesa.map(tipo => (
                      <option key={tipo.id} value={tipo.id}>
                        {tipo.nome}
                      </option>
                    ))}
                  </select>
                  {errors.tipo_despesa_id && (
                    <span className="text-error text-sm mt-1">{errors.tipo_despesa_id}</span>
                  )}
                </div>
                
                {/* Status */}
                <div className="form-control">
                  <label className="label cursor-pointer justify-start gap-2">
                    <span className="label-text">Ativo</span>
                    <input
                      type="checkbox"
                      name="ativo"
                      checked={formData.ativo}
                      onChange={handleChange}
                      className="toggle toggle-primary"
                    />
                  </label>
                </div>
              </div>
              
              <div className="flex justify-end gap-2 mt-6">
                <button
                  type="button"
                  onClick={handleClose}
                  className="btn btn-outline"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isCreating || isUpdating}
                >
                  <FaSave className="mr-2" />
                  {(isCreating || isUpdating) ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
      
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
    </div>
  );
}
