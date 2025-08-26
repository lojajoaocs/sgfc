import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from 'react-toastify';
import { FaTimes, FaSave, FaPlus, FaTrash } from 'react-icons/fa';
import Loading from '../Loading';
import { useLojas } from '../../hooks/useLojas';
//import { useCampanhas } from '../../hooks/useCampanhas';
import { getCampaignIconComponent } from '../../utils/campaignIcons';
import DataTable from '../common/DataTable';

export default function LojaModal({
  isOpen,
  onClose,
  lojaId,
  onSave,
  campanhas,
  isLoadingCampanhas = false
}) {
  // Use the useLojas hook to access loja-related functionality
  const {
    createLoja,
    updateLoja,
    useLojaById,
    //addLojaToCampanha,
    //removeLojaCampanha,
    useLojaCampanhas
  } = useLojas();

  // Fetch the loja data if editing an existing loja
  const {
    data: lojaData,
    isLoading: isLoadingLoja
  } = useLojaById(lojaId);

  // Fetch campaigns associated with this loja
  const {
    data: lojaCampanhasData,
    isLoading: isLoadingLojaCampanhas
  } = useLojaCampanhas(lojaId);

  // Form data state
  const [formData, setFormData] = useState({
    id: '',
    codigo: '',
    nome: '',
    endereco: '',
    cidade: '',
    estado: '',
    regiao: '',
    ativo: true
  });

  // UI states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [lojaCampanhas, setLojaCampanhas] = useState([]);
  const [availableCampanhas, setAvailableCampanhas] = useState([]);

  // Region mapping for display and submission
  const regionOptions = useMemo(() => [
    { value: 'NORTE', label: 'Norte' },
    { value: 'NORDESTE', label: 'Nordeste' },
    { value: 'CENTRO_OESTE', label: 'Centro-Oeste' },
    { value: 'SUDESTE', label: 'Sudeste' },
    { value: 'SUL', label: 'Sul' }
  ], []);

  // Map backend region value to select option value
  const mapRegionToOption = useCallback((backendRegion) => {
    if (!backendRegion) return '';

    // Try to find a matching option by label (case-insensitive)
    const option = regionOptions.find(
      opt => opt.label.toLowerCase() === backendRegion.toLowerCase()
    );

    return option ? option.value : backendRegion.toUpperCase();
  }, [regionOptions]);

  // Map select option value to backend region value
  const mapOptionToRegion = useCallback((optionValue) => {
    if (!optionValue) return '';

    const option = regionOptions.find(opt => opt.value === optionValue);
    return option ? option.label : optionValue;
  }, [regionOptions]);

  // Initialize form data when editing an existing loja
  useEffect(() => {
    if (lojaData) {
      setFormData({
        id: lojaData.id,
        codigo: lojaData.codigo || '',
        nome: lojaData.nome || '',
        endereco: lojaData.endereco || '',
        cidade: lojaData.cidade || '',
        estado: lojaData.estado || '',
        regiao: mapRegionToOption(lojaData.regiao),
        ativo: lojaData.ativo
      });
    }
  }, [lojaData, mapRegionToOption]);

  // Initialize lojaCampanhas when data is available
  useEffect(() => {
    if (lojaCampanhasData) {
      // Enhance lojaCampanhas with campanha data
      const enhancedLojaCampanhas = lojaCampanhasData.map(lc => {
        const campanha = campanhas?.find(c => c.id === lc.campanha_id);
        return {
          ...lc,
          campanha
        };
      });
      setLojaCampanhas(enhancedLojaCampanhas);
    }
  }, [lojaCampanhasData, campanhas]);

  // Set available campaigns (excluding already associated ones)
  useEffect(() => {
    if (campanhas && lojaCampanhas) {
      const associatedIds = lojaCampanhas.map(lc => lc.campanha_id);
      const available = campanhas.filter(c => !associatedIds.includes(c.id));
      setAvailableCampanhas(available);
    }
  }, [campanhas, lojaCampanhas]);

  // Handle form input changes
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));

    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  // Validate form before submission
  const validateForm = () => {
    const newErrors = {};

    if (!formData.nome.trim()) {
      newErrors.nome = 'Nome é obrigatório';
    }

    if (!formData.codigo.trim()) {
      newErrors.codigo = 'Código é obrigatório';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle adding a campaign to the loja
  const handleAddCampanha = (campanhaId) => {
    // Find the campaign in available list
    const campanha = availableCampanhas.find(c => c.id === campanhaId);
    if (!campanha) return;

    // Add to lojaCampanhas
    setLojaCampanhas(prev => [...prev, {
      loja_id: lojaId || '',
      campanha_id: campanhaId,
      campanha: campanha
    }]);

    // Remove from available
    setAvailableCampanhas(prev => prev.filter(c => c.id !== campanhaId));
  };

  // Handle removing a campaign from the loja
  const handleRemoveCampanha = (campanhaId) => {
    // Find the campaign in lojaCampanhas
    const lojaCampanha = lojaCampanhas.find(lc => lc.campanha_id === campanhaId);
    if (!lojaCampanha) return;

    // Remove from lojaCampanhas
    setLojaCampanhas(prev => prev.filter(lc => lc.campanha_id !== campanhaId));

    // Add back to available if the campaign still exists
    const campanha = campanhas?.find(c => c.id === campanhaId);
    if (campanha) {
      setAvailableCampanhas(prev => [...prev, campanha]);
    }
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      // Prepare form data for submission
      const formDataToSubmit = {
        ...formData,
        regiao: mapOptionToRegion(formData.regiao)
      };

      let updatedData;

      if (lojaId) {
        // Handle existing loja update with campaign associations
        if (lojaCampanhasData) {
          const originalCampanhaIds = lojaCampanhasData.map(lc => lc.campanha_id);
          const currentCampanhaIds = lojaCampanhas.map(lc => lc.campanha_id);

          // Find campaigns to add and remove
          const campanhasToAdd = currentCampanhaIds.filter(id => !originalCampanhaIds.includes(id));
          const campanhasToRemove = originalCampanhaIds.filter(id => !currentCampanhaIds.includes(id));

          if (campanhasToAdd.length > 0) {
            formDataToSubmit.campanha_ids = campanhasToAdd;
          }

          if (campanhasToRemove.length > 0) {
            formDataToSubmit.remove_campanha_ids = campanhasToRemove;
          }
        }

        // Update loja and get the updated data
        updatedData = await updateLoja(formDataToSubmit);
      } else {
        // Handle new loja creation with campaign associations
        if (lojaCampanhas.length > 0) {
          formDataToSubmit.campanha_ids = lojaCampanhas.map(lc => lc.campanha_id);
        }

        // Create loja and get the new data
        updatedData = await createLoja(formDataToSubmit);
      }

      // Call onSave with the updated/new data
      if (onSave) {
        onSave(updatedData);
      }

      onClose();
    } catch (error) {
      console.error('Error saving loja:', error);
      toast.error('Erro ao salvar loja: ' + (error.response?.data?.error || error.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLoading = isLoadingLoja || isLoadingLojaCampanhas || isSubmitting;

  if (!isOpen) return null;

  return (
    <dialog open={isOpen} className="modal modal-middle">
      <div className="modal-box max-w-md mx-4 my-8 max-h-[90vh] overflow-y-auto bg-base-100 rounded-lg shadow-xl">
        <div className="flex justify-between items-center border-b border-base-200 pb-1">
          <h3 className="text-base font-bold text-base-content">
            {lojaId ? 'Editar Loja' : 'Nova Loja'}
          </h3>
          <button
            onClick={onClose}
            className="btn btn-circle btn-ghost btn-xs"
            type="button"
          >
            <FaTimes className="w-3 h-3" />
          </button>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center h-20">
            <Loading size="sm" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-2 space-y-2">
            {/* Basic Information */}
            <div className="grid grid-cols-2 gap-2">
              <div className="form-control">
                <label className="label py-0">
                  <span className="label-text text-xs">Código*</span>
                </label>
                <input
                  type="text"
                  name="codigo"
                  value={formData.codigo}
                  onChange={handleChange}
                  className={`input input-bordered input-sm w-full ${errors.codigo ? 'input-error' : ''}`}
                  placeholder="Código da loja"
                />
                {errors.codigo && (
                  <span className="text-error text-xs mt-0.5">{errors.codigo}</span>
                )}
              </div>

              <div className="form-control">
                <label className="label py-0">
                  <span className="label-text text-xs">Nome*</span>
                </label>
                <input
                  type="text"
                  name="nome"
                  value={formData.nome}
                  onChange={handleChange}
                  className={`input input-bordered input-sm w-full ${errors.nome ? 'input-error' : ''}`}
                  placeholder="Nome da loja"
                />
                {errors.nome && (
                  <span className="text-error text-xs mt-0.5">{errors.nome}</span>
                )}
              </div>
            </div>

            <div className="form-control">
              <label className="label py-0">
                <span className="label-text text-xs">Endereço</span>
              </label>
              <input
                type="text"
                name="endereco"
                value={formData.endereco}
                onChange={handleChange}
                className="input input-bordered input-sm w-full"
                placeholder="Endereço da loja"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="form-control">
                <label className="label py-0">
                  <span className="label-text text-xs">Cidade</span>
                </label>
                <input
                  type="text"
                  name="cidade"
                  value={formData.cidade}
                  onChange={handleChange}
                  className="input input-bordered input-sm w-full"
                  placeholder="Cidade"
                />
              </div>

              <div className="form-control">
                <label className="label py-0">
                  <span className="label-text text-xs">Estado</span>
                </label>
                <input
                  type="text"
                  name="estado"
                  value={formData.estado}
                  onChange={handleChange}
                  className="input input-bordered input-sm w-full"
                  placeholder="Estado"
                />
              </div>
            </div>

            <div className="form-control">
              <label className="label py-0">
                <span className="label-text text-xs">Região</span>
              </label>
              <select
                name="regiao"
                value={formData.regiao}
                onChange={handleChange}
                className="select select-bordered select-sm w-full"
              >
                <option value="">Selecione uma região</option>
                {regionOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-control">
              <label className="label cursor-pointer justify-start gap-2 py-0">
                <span className="label-text text-xs">Ativo</span>
                <input
                  type="checkbox"
                  name="ativo"
                  checked={formData.ativo}
                  onChange={handleChange}
                  className="checkbox checkbox-primary checkbox-sm"
                />
              </label>
            </div>

            {/* Campaigns Section */}
            <div className="divider my-1 text-xs">Campanhas</div>

            {isLoadingCampanhas ? (
              <div className="flex justify-center items-center h-16">
                <Loading size="xs" />
              </div>
            ) : (
              <>
                {/* Associated Campaigns */}
                <div className="form-control">
                  <label className="label py-0">
                    <span className="label-text text-xs">Campanhas Associadas</span>
                  </label>
                  {lojaCampanhas.length > 0 ? (
                  <div className="border rounded-lg max-h-32 overflow-y-auto">
                  <table className="table table-xs w-full">
                  <thead>
                  <tr>
                    <th className="w-8"></th>
                      <th className="text-xs">Nome</th>
                      <th className="text-xs">Status</th>
                    <th className="w-8"></th>
                  </tr>
                  </thead>
                  <tbody>
                  {lojaCampanhas.map(lc => (
                    <tr key={lc.campanha_id} className="hover">
                      <td className="py-1">
                      {getCampaignIconComponent(lc.campanha?.nome, 12)}
                    </td>
                    <td className="py-1 text-xs">{lc.campanha?.nome || 'Campanha não encontrada'}</td>
                      <td className="py-1">
                        {(() => {
                        const campanha = lc.campanha;
                        if (!campanha) return <span className="badge badge-ghost badge-xs">N/A</span>;
                        
                      // Check if campaign is expired (considering timezone to avoid day 1/31 issues)
                      const now = new Date();
                      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                      const campaignEndDate = new Date(campanha.data_final);
                      const campaignEnd = new Date(campaignEndDate.getFullYear(), campaignEndDate.getMonth(), campaignEndDate.getDate());
                      
                      const isExpired = campaignEnd < today;
                      
                      if (!campanha.ativo) {
                        return <span className="badge badge-error badge-xs">Inativa</span>;
                      } else if (isExpired) {
                        return (
                        <div className="flex gap-0.5">
                            <span className="badge badge-success badge-xs">Ativa</span>
                          <span className="bg-yellow-100 text-yellow-700 badge badge-xs">Vencida</span>
                      </div>
                  );
                  } else {
                    return <span className="badge badge-success badge-xs">Ativa</span>;
                    }
                    })()}
                  </td>
                  <td className="py-1">
                      <button
                          type="button"
                          onClick={() => handleRemoveCampanha(lc.campanha_id)}
                        className="btn btn-ghost btn-xs text-error"
                      >
                        <FaTrash size={10} />
                      </button>
                  </td>
                  </tr>
                  ))}
                  </tbody>
                  </table>
                  </div>
                  ) : (
                    <div className="alert alert-info py-1 text-xs">
                      Nenhuma campanha associada a esta loja.
                    </div>
                  )}
                </div>

                {/* Available Campaigns */}
                {availableCampanhas.length > 0 && (
                  <div className="form-control">
                    <label className="label py-0">
                      <span className="label-text text-xs">Adicionar Campanha</span>
                    </label>
                    <div className="flex gap-1">
                      <select
                        className="select select-bordered select-xs flex-1"
                        id="campanha-select"
                      >
                        <option value="">Selecione uma campanha</option>
                        {availableCampanhas.map(campanha => (
                          <option key={campanha.id} value={campanha.id}>
                            {campanha.nome} {!campanha.ativo && '(Inativa)'}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          const select = document.getElementById('campanha-select');
                          if (select && select.value) {
                            handleAddCampanha(select.value);
                            select.value = '';
                          }
                        }}
                        className="btn btn-primary btn-xs"
                      >
                        <FaPlus size={10} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Action Buttons */}
            <div className="flex justify-end gap-1 mt-2">
              <button
                type="button"
                onClick={onClose}
                className="btn btn-outline btn-xs"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-xs"
                disabled={isSubmitting}
              >
                <FaSave className="mr-1" size={10} />
                Salvar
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

