import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { FaTimes } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useVendaCorporativa } from '../../hooks/useVendaCorporativa';
import { useLojas } from '../../hooks/useLojas';
import Loading from '../Loading';

export default function VendaCorporativaModal({ isOpen, onClose, vendaCorporativaId, onSave }) {
  const { 
    useVendaCorporativaById, // Use the custom hook instead of getVendaCorporativaById
    createVendaCorporativa, 
    updateVendaCorporativa 
  } = useVendaCorporativa();
  
  // Use the custom hook to fetch venda corporativa data
  const { data: vendaCorporativaData, isLoading: isLoadingVendaCorporativa } = 
    useVendaCorporativaById(vendaCorporativaId);
  
  const { lojas, isLoading: lojasLoading } = useLojas();
  
  const [formData, setFormData] = useState({
    nome: '',
    loja_id: '',
    ativo: true
  });
  
  // Keep a copy of the original data for comparison
  const [originalData, setOriginalData] = useState(null);

  // Update form data when vendaCorporativaData changes
  useEffect(() => {
    if (vendaCorporativaData) {
      const initialData = {
        nome: vendaCorporativaData.nome || '',
        loja_id: vendaCorporativaData.loja_id || vendaCorporativaData.loja?.id || '',
        ativo: vendaCorporativaData.ativo !== undefined ? vendaCorporativaData.ativo : true
      };
      
      setFormData(initialData);
      setOriginalData(initialData); // Save original data for comparison
    }
  }, [vendaCorporativaData]);

  // Check if form data has changed
  const hasChanges = () => {
    if (!originalData) return true; // If no original data (new record), always submit
    
    return (
      formData.nome !== originalData.nome ||
      formData.loja_id !== originalData.loja_id ||
      formData.ativo !== originalData.ativo
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.nome.trim()) {
      toast.error('Por favor, informe um nome');
      return;
    }
    
    if (!formData.loja_id) {
      toast.error('Por favor, selecione uma loja');
      return;
    }
    
    try {
      if (vendaCorporativaId) {
        // Only update if there are changes
        if (!hasChanges()) {
          toast.info('Nenhuma alteração detectada');
          onSave();
          return;
        }
        
        await updateVendaCorporativa({
          id: vendaCorporativaId,
          ...formData
        });
      } else {
        await createVendaCorporativa(formData);
      }
      toast.success(`Venda corporativa ${vendaCorporativaId ? 'atualizada' : 'criada'} com sucesso`);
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
            {vendaCorporativaId ? 'Editar Venda Corporativa' : 'Nova Venda Corporativa'}
          </h3>
          <button
            onClick={onClose}
            className="btn btn-circle btn-ghost hover:bg-base-200"
          >
            <FaTimes className="w-5 h-5" />
          </button>
        </div>

        {isLoadingVendaCorporativa && vendaCorporativaId ? (
          <div className="flex justify-center items-center h-40">
            <Loading />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-left">Nome</label>
                <input
                  type="text"
                  value={formData.nome}
                  onChange={(e) => setFormData(prev => ({ ...prev, nome: e.target.value }))}
                  className="input input-bordered input-sm w-full focus:input-primary"
                  placeholder="Digite o nome da venda corporativa"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1 text-left">Loja</label>
                {lojasLoading ? (
                  <div className="loading loading-spinner loading-sm"></div>
                ) : (
                  <select
                    value={formData.loja_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, loja_id: e.target.value }))}
                    className="select select-bordered select-sm w-full focus:select-primary"
                    required
                  >
                    <option value="">Selecione uma loja</option>
                    {lojas && lojas.map(loja => (
                      <option key={loja.id} value={loja.id}>{loja.nome}</option>
                    ))}
                  </select>
                )}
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
              <button 
                type="submit" 
                className="btn btn-primary btn-sm"
                disabled={vendaCorporativaId && !hasChanges()} // Disable if editing and no changes
              >
                {vendaCorporativaId ? 'Salvar Alterações' : 'Criar Venda Corporativa'}
              </button>
            </div>
          </form>
        )}
      </div>
      <form method="dialog" className="modal-backdrop">
        <button onClick={onClose}>close</button>
      </form>
    </dialog>
  );
}

VendaCorporativaModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  vendaCorporativaId: PropTypes.string,
  onSave: PropTypes.func.isRequired
};
