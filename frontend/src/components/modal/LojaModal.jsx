import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { FaTimes } from 'react-icons/fa';
import { useLojas } from '../../hooks/useLojas';

// Constants that could be moved to a separate file
const REGIOES = [
  { value: 'Norte', label: 'Norte' },
  { value: 'Nordeste', label: 'Nordeste' },
  { value: 'Centro_Oeste', label: 'Centro-Oeste' },
  { value: 'Sudeste', label: 'Sudeste' },
  { value: 'Sul', label: 'Sul' }
];

const ESTADOS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS',
  'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC',
  'SP', 'SE', 'TO'
];

export default function LojaModal({ isOpen, onClose, lojaId, campanhas = [] }) {
  // Get API functions
  const {
    createLoja,
    updateLoja,
    isCreating,
    isUpdating,
    useLojaById
  } = useLojas();

  // Use a single form state object instead of multiple state variables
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

  // Use the hook to fetch loja data if needed
  const { data: lojaData, isLoading: isLoadingLoja } = useLojaById(lojaId);

  // Load data if editing
  useEffect(() => {
    // Reset form when modal opens/closes
    if (!isOpen) {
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
      return;
    }

    // If editing and we have data, populate the form
    if (lojaId && lojaData) {
      // Find the first campanha_id from lojaCampanhas if it exists
      const campanha_id = lojaData.lojaCampanhas && lojaData.lojaCampanhas.length > 0
        ? lojaData.lojaCampanhas[0].campanha_id
        : '';

      setFormData({
        codigo: lojaData.codigo || '',
        nome: lojaData.nome || '',
        endereco: lojaData.endereco || '',
        cidade: lojaData.cidade || '',
        estado: lojaData.estado || '',
        regiao: lojaData.regiao || '',
        campanha_id: campanha_id,
        ativo: lojaData.ativo !== undefined ? lojaData.ativo : true
      });
    }
  }, [isOpen, lojaId, lojaData]);

  // Generic change handler for all form fields
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    // Special case for codigo field - only allow numbers
    if (name === 'codigo') {
      setFormData(prev => ({
        ...prev,
        [name]: value.replace(/\D/g, '')
      }));
      return;
    }
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
   
    // Validate form
    if (!formData.codigo || !formData.nome) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }
   
    try {
      if (lojaId) {
        // Update existing loja
        await updateLoja({
          id: lojaId,
          ...formData
        });
        toast.success('Loja atualizada com sucesso');
      } else {
        // Create new loja
        await createLoja(formData);
        toast.success('Loja criada com sucesso');
      }
      // Close modal after successful operation
      onClose(true);
    } catch (error) {
      console.error('Error saving loja:', error);
      toast.error(error?.response?.data?.message || 'Erro ao salvar loja');
    }
  };

  // Get the current campanhas for this loja
  const currentCampanhas = lojaData?.lojaCampanhas?.map(lc => ({
    id: lc.campanha_id,
    nome: lc.campanha?.nome || 'Campanha sem nome'
  })) || [];

  return (
    <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
      <div className="modal-box max-w-2xl p-6 bg-base-100 rounded-lg shadow-xl">
        <div className="flex justify-between items-center border-b border-base-200 pb-4">
          <h3 className="text-2xl font-bold text-base-content text-center">
            {lojaId ? 'Editar Loja' : 'Nova Loja'}
          </h3>
          <button
            onClick={() => onClose(false)}
            className="btn btn-circle btn-ghost hover:bg-base-200"
          >
            <FaTimes className="w-5 h-5" />
          </button>
        </div>

        {isLoadingLoja && lojaId ? (
          <div className="flex justify-center items-center h-64">
            <span className="loading loading-spinner loading-lg"></span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1 text-left">Código*</label>
                  <input
                    type="text"
                    name="codigo"
                    value={formData.codigo}
                    onChange={handleChange}
                    className="input input-bordered input-sm w-full focus:input-primary"
                    placeholder="Digite o código da loja (apenas números)"
                    required
                    pattern="[0-9]*"
                    inputMode="numeric"
                  />
                </div>
               
                <div>
                  <label className="block text-sm font-medium mb-1 text-left">Nome*</label>
                  <input
                    type="text"
                    name="nome"
                    value={formData.nome}
                    onChange={handleChange}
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
                  name="endereco"
                  value={formData.endereco}
                  onChange={handleChange}
                  className="input input-bordered input-sm w-full focus:input-primary"
                  placeholder="Digite o endereço da loja"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1 text-left">Cidade</label>
                  <input
                    type="text"
                    name="cidade"
                    value={formData.cidade}
                    onChange={handleChange}
                    className="input input-bordered input-sm w-full focus:input-primary"
                    placeholder="Digite a cidade"
                  />
                </div>
               
                <div>
                  <label className="block text-sm font-medium mb-1 text-left">Estado</label>
                  <select
                    name="estado"
                    value={formData.estado}
                    onChange={handleChange}
                    className="select select-bordered select-sm w-full focus:select-primary"
                  >
                    <option value="">Selecione um estado</option>
                    {ESTADOS.map(est => (
                      <option key={est} value={est}>{est}</option>
                    ))}
                  </select>
                </div>
               
                <div>
                  <label className="block text-sm font-medium mb-1 text-left">Região</label>
                  <select
                    name="regiao"
                    value={formData.regiao}
                    onChange={handleChange}
                    className="select select-bordered select-sm w-full focus:select-primary"
                  >
                    <option value="">Selecione uma região</option>
                    {REGIOES.map(reg => (
                      <option key={reg.value} value={reg.value}>{reg.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 text-left">Campanha</label>
                <select
                  name="campanha_id"
                  value={formData.campanha_id}
                  onChange={handleChange}
                  className="select select-bordered select-sm w-full focus:select-primary"
                >
                  <option value="">Selecione uma campanha</option>
                  {campanhas.map(campanha => (
                    <option key={campanha.id} value={campanha.id}>{campanha.nome}</option>
                  ))}
                </select>
              </div>

              {/* Display current campanhas if editing */}
              {lojaId && currentCampanhas.length > 0 && (
                <div>
                  <label className="block text-sm font-medium mb-1 text-left">Campanhas Atuais</label>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {currentCampanhas.map(campanha => (
                      <span key={campanha.id} className="badge badge-secondary">
                        {campanha.nome}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    A campanha selecionada acima será adicionada às campanhas existentes.
                  </p>
                </div>
              )}

              <div className="flex items-center gap-2">
                <label className="text-sm font-medium">Status</label>
                <input
                  type="checkbox"
                  name="ativo"
                  checked={formData.ativo}
                  onChange={handleChange}
                  className="toggle toggle-primary toggle-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-base-200">
              <button
                type="button"
                onClick={() => onClose(false)}
                className="btn btn-outline btn-sm hover:btn-error"
                disabled={isCreating || isUpdating}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={isCreating || isUpdating}
              >
                {isCreating || isUpdating ? (
                  <span className="loading loading-spinner loading-xs mr-2"></span>
                ) : null}
                {lojaId ? 'Salvar Alterações' : 'Criar Loja'}
              </button>
            </div>
          </form>
        )}
      </div>
      <form method="dialog" className="modal-backdrop">
        <button onClick={() => onClose(false)}>close</button>
      </form>
    </dialog>
  );
}
