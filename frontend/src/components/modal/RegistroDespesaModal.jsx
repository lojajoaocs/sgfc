import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from 'react-toastify';
import { FaTimes, FaSave, FaPlus, FaTrash, FaCalculator, FaEdit } from 'react-icons/fa';
import ConfirmationModal from './ConfirmationModal';
import Loading from '../Loading';
import { formatCurrencyInput, formatDateForBackend, formatDateForDisplay, formatDateForDateInput, formatCurrency } from '../../utils/formattDateCurrency';
import { errorToastObject } from '../../utils/toastObject';
import { useRegistroDespesa } from '../../hooks/useRegistroDespesa';
import { haveDespesaRecordsChanged } from '../../utils/recordComparison';

export default function RegistroDespesaModal({
  isOpen,
  onClose,
  registroDespesa,
  multipleEntries: initialMultipleEntries = false,  // New prop for batch edit
  initialRegistros = [],  // New prop for batch edit
  onSave,
  categoriasDespesa,
  tiposDespesa,
  lojas,
  userId
}) {
  // Get functions from the hook
  const {
    createRegistroDespesa,
    updateRegistroDespesa,
    createManyRegistrosDespesa
  } = useRegistroDespesa();

  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [displayValue, setDisplayValue] = useState('');
  const [originalData, setOriginalData] = useState(null);
  const [filteredCategorias, setFilteredCategorias] = useState([]);
  const [multipleEntries, setMultipleEntries] = useState(initialMultipleEntries);
  const [registros, setRegistros] = useState([]);

  // Use a function to get initial state
  const getInitialFormState = useCallback(() => ({
    id: '',
    descricao: '',
    valor: 0,
    data: formatDateForDisplay(new Date()),
    tipo_despesa_id: '',
    categoria_despesa_id: '',
    loja_id: '',
    userId: userId || ''
  }), [userId]);

  const [formData, setFormData] = useState(getInitialFormState);

  // Calculate total value of all registros
  const totalValue = useMemo(() => {
    if (multipleEntries && registros.length > 0) {
      return registros.reduce((sum, registro) => sum + (parseFloat(registro.valor) || 0), 0);
    }
    return parseFloat(formData.valor) || 0;
  }, [multipleEntries, registros, formData.valor]);

  // Effect to filter categorias based on selected tipo
  useEffect(() => {
    if (formData.tipo_despesa_id && categoriasDespesa) {
      const filtered = categoriasDespesa.filter(
        categoria => categoria.tipo_despesa_id === formData.tipo_despesa_id
      );
      setFilteredCategorias(filtered);

      // If current categoria doesn't belong to the selected tipo, reset it
      if (formData.categoria_despesa_id) {
        const categoriaExists = filtered.some(
          cat => cat.id === formData.categoria_despesa_id
        );

        if (!categoriaExists) {
          setFormData(prev => ({ ...prev, categoria_despesa_id: '' }));
        }
      }
    } else {
      setFilteredCategorias([]);
    }
  }, [formData.tipo_despesa_id, categoriasDespesa, formData.categoria_despesa_id]);

  // Load registro data when editing
  useEffect(() => {
    if (isOpen) {
      // Handle batch edit mode
      if (initialMultipleEntries && initialRegistros.length > 0) {
        // Enable multiple entries mode
        setMultipleEntries(true);

        // Use the provided initialRegistros
        setRegistros(initialRegistros);

        // Set form data to default or first item values for convenience
        const initialState = getInitialFormState();
        if (initialRegistros.length > 0) {
          const firstItem = initialRegistros[0];
          setFormData({
            ...initialState,
            loja_id: firstItem.loja_id || '',
            tipo_despesa_id: firstItem.tipo_despesa_id || '',
            categoria_despesa_id: firstItem.categoria_despesa_id || ''
          });
        } else {
          setFormData(initialState);
        }

        setDisplayValue('0,00');
        setOriginalData(null);
      }
      // Handle single record edit
      else if (registroDespesa) {
        // Format dates for display
        const formattedData = {
          ...registroDespesa,
          data: registroDespesa.data ? formatDateForDisplay(new Date(registroDespesa.data)) : formatDateForDisplay(new Date())
        };

        setFormData(formattedData);
        setOriginalData(formattedData);

        // Handle the valor field
        if (typeof registroDespesa.valor === 'number') {
          setFormData(prev => ({ ...prev, valor: registroDespesa.valor }));

          // Format with thousands separators using toLocaleString
          setDisplayValue(registroDespesa.valor.toLocaleString('pt-BR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
          }));
        } else {
          // Fallback
          setFormData(prev => ({ ...prev, valor: 0 }));
          setDisplayValue('0,00');
        }

        // Single record edit
        setMultipleEntries(false);
        setRegistros([]);
      }
      // New record
      else {
        const initialState = getInitialFormState();
        setFormData(initialState);
        setOriginalData(initialState);
        setDisplayValue('0,00');
        setRegistros([]); // Reset registros array for new entries

        // Use the provided multipleEntries flag
        setMultipleEntries(initialMultipleEntries);
      }
    }
  }, [isOpen, registroDespesa, initialMultipleEntries, initialRegistros, getInitialFormState]);

  /* const hasDataChanged = useCallback(() => {
    if (!originalData) return true;

    // Check each field for changes
    if (formData.descricao !== originalData.descricao) return true;
    if (formData.tipo_despesa_id !== originalData.tipo_despesa_id) return true;
    if (formData.categoria_despesa_id !== originalData.categoria_despesa_id) return true;
    if (formData.loja_id !== originalData.loja_id) return true;
    if (formData.data !== originalData.data) return true;

    // For numeric values, use a small epsilon to account for floating point precision
    const epsilon = 0.001;
    if (Math.abs(formData.valor - originalData.valor) > epsilon) return true;

    return false;
  }, [formData, originalData]); */

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (type === 'checkbox') {
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else if (name === 'valor') {
      // For currency field - use the formatCurrencyInput function
      if (value === '') {
        setDisplayValue('');
        setFormData(prev => ({ ...prev, valor: 0 }));
      } else {
        // Allow numeric input, comma, and dot
        if (/^[0-9.,]*$/.test(value)) {
          // Remove existing formatting to get clean input
          const cleanValue = value.replace(/\./g, '').replace(',', '');

          // Format with thousands separators
          const formattedValue = formatCurrencyInput(cleanValue);
          setDisplayValue(formattedValue);

          // Convert to number for form data (replace formatting for parsing)
          const numericValue = parseFloat(formattedValue.replace(/\./g, '').replace(',', '.')) || 0;
          setFormData(prev => ({ ...prev, valor: numericValue }));
        }
      }
    } else if (name === 'data' && type === 'date') {
      // Date handling
      if (value) {
        const [year, month, day] = value.split('-');
        const formattedDate = `${day}-${month}-${year}`;
        setFormData(prev => ({ ...prev, [name]: formattedDate }));
      } else {
        setFormData(prev => ({ ...prev, [name]: '' }));
      }
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }

    // Clear error for this field when changed
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const handleCurrencyBlur = () => {
    if (displayValue) {
      // Convert the display value to a number
      const numericValue = parseFloat(displayValue.replace(/\./g, '').replace(',', '.')) || 0;

      // Format with thousands separators and decimal comma
      const formatted = numericValue.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });

      setDisplayValue(formatted);
      setFormData(prev => ({ ...prev, valor: numericValue }));
    } else {
      setDisplayValue('0,00');
      setFormData(prev => ({ ...prev, valor: 0 }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.descricao.trim()) {
      newErrors.descricao = 'Descrição é obrigatória';
    }

    if (!formData.tipo_despesa_id) {
      newErrors.tipo_despesa_id = 'Tipo de despesa é obrigatório';
    }

    if (!formData.categoria_despesa_id) {
      newErrors.categoria_despesa_id = 'Categoria de despesa é obrigatória';
    }

    if (!formData.loja_id) {
      newErrors.loja_id = 'Loja é obrigatória';
    }

    if (isNaN(parseFloat(formData.valor)) || parseFloat(formData.valor) <= 0) {
      newErrors.valor = 'Valor deve ser maior que zero';
    }

    if (!formData.data) {
      newErrors.data = 'Data é obrigatória';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Add this function to handle editing a list item
  const handleEditListItem = (index) => {
    // Get the registro at the specified index
    const registro = registros[index];

    // Set the form data to the values from this registro
    setFormData({
      ...registro,
      // Ensure these fields are properly set
      tipo_despesa_id: registro.tipo_despesa_id,
      categoria_despesa_id: registro.categoria_despesa_id,
      loja_id: registro.loja_id
    });

    // Set the display value for the currency input
    setDisplayValue(registro.displayValue ||
      registro.valor.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })
    );

    // Remove this item from the registros array
    removeFromRegistros(index);

    // Scroll to the form
    setTimeout(() => {
      document.querySelector('form').scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const addToRegistros = () => {
    if (!validateForm()) {
      return;
    }

    // Add current form data to registros array
    const newRegistro = {
      ...formData,
      data: formData.data,
      valor: formData.valor,
      displayValue: displayValue
    };

    setRegistros(prev => [...prev, newRegistro]);

    // Reset form for next entry
    const initialState = getInitialFormState();
    setFormData({
      ...initialState,
      // Keep the same loja, tipo and categoria for convenience
      loja_id: formData.loja_id,
      tipo_despesa_id: formData.tipo_despesa_id,
      categoria_despesa_id: formData.categoria_despesa_id
    });
    setDisplayValue('0,00');

    toast.success('Registro adicionado à lista');
  };

  const removeFromRegistros = (index) => {
    setRegistros(prev => prev.filter((_, i) => i !== index));
  };

  const hasDataChanged = useCallback(() => {
    if (!originalData) return true;
    return haveDespesaRecordsChanged(formData, originalData);
  }, [formData, originalData]);

  // Then update the handleSubmit function:

  const handleSubmit = async (e) => {
    e.preventDefault();

    // If multiple entries mode is on and we have registros, submit those
    if (multipleEntries && registros.length > 0) {
      setIsLoading(true);
      try {
        // Find original records (from initialRegistros) to compare with current registros
        const recordsToUpdate = [];
        const recordsToCreate = [];

        // Process each registro
        for (const registro of registros) {
          if (registro.id) {
            // This is an existing record - check if it has changed
            const originalRecord = initialRegistros.find(r => r.id === registro.id);

            // If original record exists and has changed, add to update list
            if (originalRecord && haveDespesaRecordsChanged(registro, originalRecord)) {
              // Create a clean copy without displayValue
              const cleanRegistro = { ...registro };
              delete cleanRegistro.displayValue;

              recordsToUpdate.push({
                ...cleanRegistro,
                data: formatDateForBackend(registro.data),
                valor: registro.valor,
                userId: userId || registro.userId,
                loja_id: registro.loja_id,
                categoria_despesa_id: registro.categoria_despesa_id,
                tipo_despesa_id: registro.tipo_despesa_id
              });
            }
          } else {
            // This is a new record - add to create list
            // Create a clean copy without displayValue
            const cleanRegistro = { ...registro };
            delete cleanRegistro.displayValue;

            recordsToCreate.push({
              ...cleanRegistro,
              data: formatDateForBackend(registro.data),
              valor: registro.valor,
              userId: userId || registro.userId,
              loja_id: registro.loja_id,
              categoria_despesa_id: registro.categoria_despesa_id,
              tipo_despesa_id: registro.tipo_despesa_id
            });
          }
        }

        // Update changed records
        if (recordsToUpdate.length > 0) {
          for (const record of recordsToUpdate) {
            await updateRegistroDespesa(record);
          }
          toast.success(`${recordsToUpdate.length} registros atualizados com sucesso!`);
        }

        // Create new records
        if (recordsToCreate.length > 0) {
          await createManyRegistrosDespesa({ registros: recordsToCreate });
          toast.success(`${recordsToCreate.length} novos registros criados com sucesso!`);
        }

        // If no records were updated or created, show a message
        if (recordsToUpdate.length === 0 && recordsToCreate.length === 0) {
          toast.info('Nenhuma alteração detectada nos registros');
        }

        if (onSave) onSave();
        onClose();
      } catch (error) {
        console.error('Failed to save batch registro despesa:', error);
        toast.error(error.response?.data?.message || 'Falha ao salvar registros de despesa', errorToastObject);
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // Otherwise, handle single registro submission
    if (!validateForm()) {
      return;
    }

    // Check if data has changed using the utility function
    if (registroDespesa && !haveDespesaRecordsChanged(formData, originalData)) {
      toast.info('Nenhuma alteração detectada');
      onClose();
      return;
    }

    setIsLoading(true);

    try {
      // Prepare data for submission
      const dataToSubmit = {
        ...formData,
        data: formatDateForBackend(formData.data),
        valor: formData.valor,
        userId: userId || formData.userId,
        loja_id: formData.loja_id,
        categoria_despesa_id: formData.categoria_despesa_id,
        tipo_despesa_id: formData.tipo_despesa_id
      };

      if (registroDespesa) {
        // Update existing registro
        await updateRegistroDespesa(dataToSubmit);
        toast.success('Registro de despesa atualizado com sucesso!');
      } else {
        // Create new registro
        await createRegistroDespesa(dataToSubmit);
        toast.success('Registro de despesa criado com sucesso!');
      }

      if (onSave) onSave();
      onClose();
    } catch (error) {
      console.error('Failed to save registro despesa:', error);
      toast.error(error.response?.data?.message || 'Falha ao salvar registro de despesa', errorToastObject);
    } finally {
      setIsLoading(false);
    }
  };

  
  const handleClose = () => {
    if (hasDataChanged() || registros.length > 0) {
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
    <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
      <div className="modal-box max-w-3xl p-3 border-1 border-white">
        {/* More compact header */}
        <div className="flex justify-between items-center mb-2">
          <h3 className="text-base font-medium">
            {registroDespesa ? 'Editar Registro' :
              initialMultipleEntries && initialRegistros.length > 0 ? 'Editar Registros em Lote' :
                'Novo Registro'}
          </h3>
          <button
            onClick={handleClose}
            className="btn btn-xs btn-circle btn-ghost"
          >
            <FaTimes />
          </button>
        </div>

        {isLoading ? (
          <Loading />
        ) : (
          <>
            {/* Multiple entries toggle - only for new registros */}
            {!registroDespesa && !initialRegistros.length && (
              <div className="form-control mb-2">
                <label className="label py-0 cursor-pointer justify-start gap-1">
                  <input
                    type="checkbox"
                    checked={multipleEntries}
                    onChange={() => setMultipleEntries(!multipleEntries)}
                    className="checkbox checkbox-primary checkbox-xs"
                  />
                  <span className="label-text text-xs">Adicionar múltiplos registros</span>
                </label>
              </div>
            )}

            {/* List of registros when in multiple mode - more compact table */}
            {multipleEntries && registros.length > 0 && (
              <div className="mb-2">
                <h4 className="text-xs font-medium mb-1">Registros a serem salvos ({registros.length})</h4>
                <div className="overflow-x-auto">
                  <table className="table table-xs w-full">
                    <thead>
                      <tr>
                        <th className="text-xs">Descrição</th>
                        <th className="text-xs">Valor</th>
                        <th className="text-xs">Data</th>
                        <th className="text-xs">Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {registros.map((registro, index) => (
                        <tr
                          key={index}
                          className="text-xs hover:bg-base-200 cursor-pointer transition-colors duration-150"
                          onDoubleClick={() => handleEditListItem(index)}
                          title="Duplo clique para editar"
                        >
                          <td>{registro.descricao}</td>
                          <td>R$ {registro.displayValue}</td>
                          <td>{formatDateForDisplay(registro.data)}</td>
                          <td>
                            <div className="flex gap-1">
                              <button
                                type="button"
                                onClick={() => handleEditListItem(index)}
                                className="btn btn-xs btn-ghost p-1 h-6 min-h-0"
                                title="Editar"
                              >
                                <FaEdit size={10} />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeFromRegistros(index)}
                                className="btn btn-xs btn-error btn-outline p-1 h-6 min-h-0"
                                title="Remover"
                              >
                                <FaTrash size={10} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Compact Total Card */}
                <div className="card bg-base-200 shadow-sm mt-2 p-2">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-1">
                      <FaCalculator size={12} className="text-primary" />
                      <span className="text-xs font-medium">Resumo</span>
                    </div>
                    <div className="flex flex-col items-end">
                      <div className="flex items-center gap-1">
                        <span className="text-xs">Registros:</span>
                        <span className="text-xs font-bold">{registros.length}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-xs">Total:</span>
                        <span className="text-sm font-bold text-error">{formatCurrency(totalValue)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {/* Descrição */}
                <div className="form-control">
                  <label className="label py-0">
                    <span className="label-text text-xs">Descrição*</span>
                  </label>
                  <input
                    type="text"
                    name="descricao"
                    value={formData.descricao}
                    onChange={handleChange}
                    className={`input input-bordered input-sm w-full ${errors.descricao ? 'input-error' : ''}`}
                    placeholder="Descrição da despesa"
                  />
                  {errors.descricao && <span className="text-error text-xs mt-0.5">{errors.descricao}</span>}
                </div>

                {/* Valor */}
                <div className="form-control">
                  <label className="label py-0">
                    <span className="label-text text-xs">Valor*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-2 top-1/2 transform -translate-y-1/2 text-xs">R$</span>
                    <input
                      type="text"
                      name="valor"
                      value={displayValue}
                      onChange={handleChange}
                      onBlur={handleCurrencyBlur}
                      className={`input input-bordered input-sm w-full pl-6 ${errors.valor ? 'input-error' : ''}`}
                    />
                  </div>
                  {errors.valor && <span className="text-error text-xs mt-0.5">{errors.valor}</span>}
                </div>

                {/* Data */}
                <div className="form-control">
                  <label className="label py-0">
                    <span className="label-text text-xs">Data*</span>
                  </label>
                  <input
                    type="date"
                    name="data"
                    value={formatDateForDateInput(formData.data)}
                    onChange={handleChange}
                    className={`input input-bordered input-sm w-full ${errors.data ? 'input-error' : ''}`}
                  />
                  {errors.data && <span className="text-error text-xs mt-0.5">{errors.data}</span>}
                </div>

                {/* Loja */}
                <div className="form-control">
                  <label className="label py-0">
                    <span className="label-text text-xs">Loja*</span>
                  </label>
                  <select
                    name="loja_id"
                    value={formData.loja_id}
                    onChange={handleChange}
                    className={`select select-bordered select-sm w-full ${errors.loja_id ? 'select-error' : ''}`}
                  >
                    <option value="">Selecione</option>
                    {Array.isArray(lojas) && lojas.map(loja => (
                      <option key={loja.id} value={loja.id}>{loja.nome}</option>
                    ))}
                  </select>
                  {errors.loja_id && <span className="text-error text-xs mt-0.5">{errors.loja_id}</span>}
                </div>

                {/* Tipo de Despesa */}
                <div className="form-control">
                  <label className="label py-0">
                    <span className="label-text text-xs">Tipo de Despesa*</span>
                  </label>
                  <select
                    name="tipo_despesa_id"
                    value={formData.tipo_despesa_id}
                    onChange={handleChange}
                    className={`select select-bordered select-sm w-full ${errors.tipo_despesa_id ? 'select-error' : ''}`}
                  >
                    <option value="">Selecione</option>
                    {Array.isArray(tiposDespesa) && tiposDespesa.map(tipo => (
                      <option key={tipo.id} value={tipo.id}>{tipo.nome}</option>
                    ))}
                  </select>
                  {errors.tipo_despesa_id && <span className="text-error text-xs mt-0.5">{errors.tipo_despesa_id}</span>}
                </div>

                {/* Categoria de Despesa - Filtered by Tipo */}
                <div className="form-control">
                  <label className="label py-0">
                    <span className="label-text text-xs">Categoria de Despesa*</span>
                  </label>
                  <select
                    name="categoria_despesa_id"
                    value={formData.categoria_despesa_id}
                    onChange={handleChange}
                    disabled={!formData.tipo_despesa_id}
                    className={`select select-bordered select-sm w-full ${errors.categoria_despesa_id ? 'select-error' : ''}`}
                  >
                    <option value="">Selecione</option>
                    {Array.isArray(filteredCategorias) && filteredCategorias.map(categoria => (
                      <option key={categoria.id} value={categoria.id}>{categoria.nome}</option>
                    ))}
                  </select>
                  {errors.categoria_despesa_id && <span className="text-error text-xs mt-0.5">{errors.categoria_despesa_id}</span>}
                </div>
              </div>

              <div className="modal-action mt-3 flex-wrap gap-1">
                {multipleEntries && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={addToRegistros}
                    disabled={isLoading}
                  >
                    <FaPlus size={12} className="mr-1" />
                    <span className="text-xs">Adicionar à Lista</span>
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleClose}
                  disabled={isLoading}
                >
                  <span className="text-xs">Cancelar</span>
                </button>

                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={isLoading || (multipleEntries && registros.length === 0)}
                >
                  <FaSave size={12} className="mr-1" />
                  <span className="text-xs">
                    {isLoading ? 'Salvando...' : multipleEntries ? `Salvar (${registros.length})` : 'Salvar'}
                  </span>
                </button>
              </div>
            </form>
          </>
        )}
      </div>

      <ConfirmationModal
        isOpen={isConfirmModalOpen}
        onClose={handleCancelClose}
        onConfirm={handleConfirmClose}
        title="Descartar alterações"
        message="Você tem alterações não salvas. Deseja realmente sair sem salvar?"
        confirmText="Sim, descartar"
        cancelText="Não, continuar editando"
      />
    </dialog>
  );
}