import React, { useState, useEffect } from 'react';
import { FaTimes, FaSave, FaExclamationTriangle } from 'react-icons/fa';
import { instance } from '../../services/axios';
import { toast } from 'react-toastify';
import { errorToastObject } from '../../utils/toastObject';
import ConfirmationModal from './ConfirmationModal';
import Loading from '../Loading';
import {
    formatCurrencyInput,
    formatDateForDisplay,
    formatDateForBackend,
    formatDateForDateInput,
} from '../../utils/formattDateCurrency';

export default function MetaIndividualModal({ isOpen, onClose, metaIndividualId, onSave, colaboradores }) {
    // Add state for confirmation modal
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

    const initialFormState = {
        id: '',
        meta_id: '',
        colaborador_id: '',
        valor_meta: 0,
        valor_realizado: 0,
        data_inicial: formatDateForDisplay(new Date()),
        data_final: formatDateForDisplay(new Date())
    };

    const [formData, setFormData] = useState(initialFormState);
    const [isLoading, setIsLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [displayValorMeta, setDisplayValorMeta] = useState('');
    const [displayValorRealizado, setDisplayValorRealizado] = useState('');
    const [originalData, setOriginalData] = useState(null);
    const [availableColaboradores, setAvailableColaboradores] = useState([]);
    const [activeMetas, setActiveMetas] = useState([]);

    // Fetch active metas
    useEffect(() => {
        if (isOpen) {
            fetchActiveMetas();
        }
    }, [isOpen]);

    const fetchActiveMetas = async () => {
        try {
            const response = await instance.get('meta/all/active');
            setActiveMetas(response.data);
        } catch (error) {
            console.error('Failed to fetch active metas:', error);
            toast.error('Falha ao carregar metas ativas', errorToastObject);
        }
    };

    // Get available colaboradores for the selected meta
    const fetchAvailableColaboradores = async (metaId, currentColaboradorId = null) => {
        if (!metaId) {
            setAvailableColaboradores(colaboradores);
            return;
        }

        try {
            // Fetch colaboradores not already assigned to this meta
            const response = await instance.post('meta/all-user-available/id', {
                meta_id: metaId,
                user_id: currentColaboradorId
            });
            setAvailableColaboradores(response.data);
        } catch (error) {
            console.error('Failed to fetch available colaboradores:', error);
            // Fallback to all colaboradores
            setAvailableColaboradores(colaboradores);
        }
    };

    useEffect(() => {
        if (isOpen) {
            if (metaIndividualId) {
                fetchMetaIndividualDetails();
            } else {
                setFormData(initialFormState);
                setOriginalData(initialFormState);
                setDisplayValorMeta('0,00');
                setDisplayValorRealizado('0,00');
                fetchAvailableColaboradores(formData.meta_id);
            }
        }
    }, [isOpen, metaIndividualId, colaboradores]);

    // When meta_id changes, fetch the meta details to get the valor_meta
    useEffect(() => {
        if (formData.meta_id && !metaIndividualId) {
            fetchMetaDetails(formData.meta_id);
            fetchAvailableColaboradores(formData.meta_id);
        }
    }, [formData.meta_id]);

    const fetchMetaDetails = async (metaId) => {
        try {
            const response = await instance.post('meta/get-by-id/id', { id: metaId });
            const meta = response.data;

            // Set the valor_meta from the selected meta
            if (meta && meta.valor) {
                if (typeof meta.valor === 'string') {
                    // If it's a string like "2.500,00", properly parse it
                    // First, remove any currency symbol
                    let valueStr = meta.valor.replace('R$', '').trim();

                    // Convert from Brazilian format to a number
                    // Replace dots (thousand separators) with nothing, and comma (decimal separator) with dot
                    valueStr = valueStr.replace(/\./g, '').replace(',', '.');

                    const numericValue = parseFloat(valueStr) || 0;
                    setFormData(prev => ({ ...prev, valor_meta: numericValue }));

                    // Format with thousands separators using toLocaleString
                    setDisplayValorMeta(numericValue.toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }));
                } else if (typeof meta.valor === 'number') {
                    // If it's already a number, just format it with thousands separators
                    setFormData(prev => ({ ...prev, valor_meta: meta.valor }));

                    // Format with thousands separators using toLocaleString
                    setDisplayValorMeta(meta.valor.toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }));
                } else {
                    // Fallback
                    setFormData(prev => ({ ...prev, valor_meta: 0 }));
                    setDisplayValorMeta('0,00');
                }
            }

            // Also set the date range from the meta if available
            if (meta && meta.data_inicial) {
                setFormData(prev => ({
                    ...prev,
                    data_inicial: formatDateForDisplay(new Date(meta.data_inicial))
                }));
            }

            if (meta && meta.data_final) {
                setFormData(prev => ({
                    ...prev,
                    data_final: formatDateForDisplay(new Date(meta.data_final))
                }));
            }
        } catch (error) {
            console.error('Failed to fetch meta details:', error);
        }
    };

    // In the fetchMetaIndividualDetails function:

    const fetchMetaIndividualDetails = async () => {
        setIsLoading(true);
        try {
            const response = await instance.post('meta-individual/get-by-id/id', { id: metaIndividualId });
            const metaIndividual = response.data;

            // Format dates for display
            const formattedData = {
                ...metaIndividual,
                data_inicial: formatDateForDisplay(metaIndividual.data_inicial),
                data_final: formatDateForDisplay(metaIndividual.data_final)
            };

            setFormData(formattedData);
            setOriginalData(formattedData); // Store original data

            // Fetch available colaboradores including the current one
            fetchAvailableColaboradores(metaIndividual.meta_id, metaIndividual.colaborador_id);

            // Handle valor_meta field - Using the same approach as MetaModal
            if (typeof metaIndividual.valor_meta === 'string') {
                // If it's a string like "2.500,00", properly parse it
                // First, remove any currency symbol
                let valueStr = metaIndividual.valor_meta.replace('R$', '').trim();

                // Convert from Brazilian format to a number
                // Replace dots (thousand separators) with nothing, and comma (decimal separator) with dot
                valueStr = valueStr.replace(/\./g, '').replace(',', '.');

                const numericValue = parseFloat(valueStr) || 0;
                setFormData(prev => ({ ...prev, valor_meta: numericValue }));
                setOriginalData(prev => prev ? { ...prev, valor_meta: numericValue } : null);

                // Format with thousands separators using toLocaleString
                setDisplayValorMeta(numericValue.toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                }));
            } else if (typeof metaIndividual.valor_meta === 'number') {
                // If it's already a number, just format it with thousands separators
                setFormData(prev => ({ ...prev, valor_meta: metaIndividual.valor_meta }));

                // Format with thousands separators using toLocaleString
                setDisplayValorMeta(metaIndividual.valor_meta.toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                }));
            } else {
                // Fallback
                setFormData(prev => ({ ...prev, valor_meta: 0 }));
                setDisplayValorMeta('0,00');
            }

            // Handle valor_realizado field - Using the same approach as MetaModal
            if (typeof metaIndividual.valor_realizado === 'string') {
                // If it's a string like "2.500,00", properly parse it
                // First, remove any currency symbol
                let valueStr = metaIndividual.valor_realizado.replace('R$', '').trim();

                // Convert from Brazilian format to a number
                // Replace dots (thousand separators) with nothing, and comma (decimal separator) with dot
                valueStr = valueStr.replace(/\./g, '').replace(',', '.');

                const numericValue = parseFloat(valueStr) || 0;
                setFormData(prev => ({ ...prev, valor_realizado: numericValue }));
                setOriginalData(prev => prev ? { ...prev, valor_realizado: numericValue } : null);

                // Format with thousands separators using toLocaleString
                setDisplayValorRealizado(numericValue.toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                }));
            } else if (typeof metaIndividual.valor_realizado === 'number') {
                // If it's already a number, just format it with thousands separators
                setFormData(prev => ({ ...prev, valor_realizado: metaIndividual.valor_realizado }));

                // Format with thousands separators using toLocaleString
                setDisplayValorRealizado(metaIndividual.valor_realizado.toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                }));
            } else {
                // Fallback
                setFormData(prev => ({ ...prev, valor_realizado: 0 }));
                setDisplayValorRealizado('0,00');
            }

        } catch (error) {
            console.error('Failed to fetch meta individual details:', error);
            toast.error('Falha ao carregar detalhes da meta individual', errorToastObject);
        } finally {
            setIsLoading(false);
        }
    };


    const hasDataChanged = () => {
        if (!originalData) return true;

        // Check each field for changes
        if (formData.meta_id !== originalData.meta_id) return true;
        if (formData.colaborador_id !== originalData.colaborador_id) return true;
        if (formData.data_inicial !== originalData.data_inicial) return true;
        if (formData.data_final !== originalData.data_final) return true;

        // For numeric values, use a small epsilon to account for floating point precision
        const epsilon = 0.001;
        if (Math.abs(formData.valor_meta - originalData.valor_meta) > epsilon) return true;
        if (Math.abs(formData.valor_realizado - originalData.valor_realizado) > epsilon) return true;

        return false;
    };

    // For the handleChange function:
    const handleChange = (e) => {
        const { name, value, type } = e.target;

        if (['valor_meta', 'valor_realizado'].includes(name)) {
            // For currency fields - use the formatCurrencyInput function
            if (value === '') {
                if (name === 'valor_meta') {
                    setDisplayValorMeta('');
                } else {
                    setDisplayValorRealizado('');
                }
                setFormData(prev => ({ ...prev, [name]: 0 }));
            } else {
                // Allow numeric input, comma, and dot
                if (/^[0-9.,]*$/.test(value)) {
                    // Remove existing formatting to get clean input
                    const cleanValue = value.replace(/\./g, '').replace(',', '');

                    // Format with thousands separators
                    const formattedValue = formatCurrencyInput(cleanValue);

                    if (name === 'valor_meta') {
                        setDisplayValorMeta(formattedValue);
                    } else {
                        setDisplayValorRealizado(formattedValue);
                    }

                    // Convert to number for form data (replace formatting for parsing)
                    const numericValue = parseFloat(formattedValue.replace(/\./g, '').replace(',', '.')) || 0;
                    setFormData(prev => ({ ...prev, [name]: numericValue }));
                }
            }
        } else if (['data_inicial', 'data_final'].includes(name) && type === 'date') {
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

    // For the handleCurrencyBlur function:
    const handleCurrencyBlur = (fieldName) => {
        let displayValue;
        if (fieldName === 'valor_meta') {
            displayValue = displayValorMeta;
        } else {
            displayValue = displayValorRealizado;
        }

        if (displayValue) {
            // Convert the display value to a number
            const numericValue = parseFloat(displayValue.replace(/\./g, '').replace(',', '.')) || 0;

            // Format with thousands separators and decimal comma
            const formatted = numericValue.toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });

            if (fieldName === 'valor_meta') {
                setDisplayValorMeta(formatted);
            } else {
                setDisplayValorRealizado(formatted);
            }

            setFormData(prev => ({ ...prev, [fieldName]: numericValue }));
        } else {
            if (fieldName === 'valor_meta') {
                setDisplayValorMeta('0,00');
            } else {
                setDisplayValorRealizado('0,00');
            }

            setFormData(prev => ({ ...prev, [fieldName]: 0 }));
        }
    };


    const validateForm = () => {
        const newErrors = {};

        if (!formData.meta_id) {
            newErrors.meta_id = 'Meta é obrigatória';
        }

        if (!formData.colaborador_id) {
            newErrors.colaborador_id = 'Colaborador é obrigatório';
        }

        if (isNaN(parseFloat(formData.valor_meta)) || parseFloat(formData.valor_meta) < 0) {
            newErrors.valor_meta = 'Valor da meta deve ser um número positivo';
        }

        if (isNaN(parseFloat(formData.valor_realizado)) || parseFloat(formData.valor_realizado) < 0) {
            newErrors.valor_realizado = 'Valor realizado deve ser um número positivo';
        }

        if (!formData.data_inicial) {
            newErrors.data_inicial = 'Data inicial é obrigatória';
        }

        if (!formData.data_final) {
            newErrors.data_final = 'Data final é obrigatória';
        }

        // Check if end date is after start date
        const startDate = new Date(formatDateForBackend(formData.data_inicial));
        const endDate = new Date(formatDateForBackend(formData.data_final));

        if (startDate > endDate) {
            newErrors.data_final = 'Data final deve ser posterior à data inicial';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        // Check if data has changed
        if (metaIndividualId && !hasDataChanged()) {
            toast.info('Nenhuma alteração detectada');
            onClose();
            return;
        }

        setIsLoading(true);

        try {
            // Prepare data for submission
            const dataToSubmit = {
                id: formData.id,
                meta: formData.meta_id,
                colaborador: formData.colaborador_id,
                data_inicial: formatDateForBackend(formData.data_inicial),
                data_final: formatDateForBackend(formData.data_final),
                valor_meta: (formData.valor_meta).toString(),
                valor_realizado: (formData.valor_realizado).toString(),
            };
            if (metaIndividualId) {
                // Update existing meta individual
                await instance.put('meta-individual/update/id', dataToSubmit);
                toast.success('Meta individual atualizada com sucesso!');
            } else {
                // Create new meta individual
                await instance.post('meta-individual/create', dataToSubmit);
                toast.success('Meta individual criada com sucesso!');
            }

            onSave();
            onClose();
        } catch (error) {
            console.error('Failed to save meta individual:', error);
            toast.error(error.response?.data?.message || 'Falha ao salvar meta individual', errorToastObject);
        } finally {
            setIsLoading(false);
        }
    };

    // Replace window.confirm with modal
    const handleClose = () => {
        if (hasDataChanged()) {
            setIsConfirmModalOpen(true);
        } else {
            onClose();
        }
    };

    // Add functions to handle confirmation modal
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
                            {metaIndividualId ? 'Editar Meta Individual' : 'Nova Meta Individual'}
                        </h3>
                        <button
                            onClick={handleClose}
                            className="btn btn-sm btn-circle btn-ghost"
                        >
                            <FaTimes />
                        </button>
                    </div>

                    {isLoading ? (
                        <Loading />
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Meta */}
                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Meta*</span>
                                    </label>
                                    <select
                                        name="meta_id"
                                        value={formData.meta_id}
                                        onChange={handleChange}
                                        className={`select select-bordered w-full ${errors.meta_id ? 'select-error' : ''}`}
                                    >
                                        <option value="">Selecione uma meta</option>
                                        {Array.isArray(activeMetas) && activeMetas.map(meta => (
                                            <option key={meta.id} value={meta.id}>{meta.nome}</option>
                                        ))}
                                    </select>
                                    {errors.meta_id && <span className="text-error text-sm mt-1">{errors.meta_id}</span>}
                                </div>

                                {/* Colaborador */}
                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Colaborador*</span>
                                    </label>
                                    <select
                                        name="colaborador_id"
                                        value={formData.colaborador_id}
                                        onChange={handleChange}
                                        className={`select select-bordered w-full ${errors.colaborador_id ? 'select-error' : ''}`}
                                        disabled={metaIndividualId} // Disable changing colaborador when editing
                                    >
                                        <option value="">Selecione um colaborador</option>
                                        {Array.isArray(availableColaboradores) && availableColaboradores.map(colaborador => (
                                            <option key={colaborador.id} value={colaborador.id}>
                                                {colaborador.username || colaborador.email}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.colaborador_id && <span className="text-error text-sm mt-1">{errors.colaborador_id}</span>}
                                </div>

                                {/* Valor Meta */}
                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Valor da Meta*</span>
                                    </label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 transform -translate-y-1/2">R$</span>
                                        <input
                                            type="text"
                                            name="valor_meta"
                                            value={displayValorMeta}
                                            onChange={handleChange}
                                            onBlur={() => handleCurrencyBlur('valor_meta')}
                                            className={`input input-bordered w-full pl-8 ${errors.valor_meta ? 'input-error' : ''}`}
                                            placeholder="0,00"
                                        />
                                    </div>
                                    {errors.valor_meta && <span className="text-error text-sm mt-1">{errors.valor_meta}</span>}
                                </div>

                                {/* Valor Realizado */}
                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Valor Realizado*</span>
                                    </label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 transform -translate-y-1/2">R$</span>
                                        <input
                                            type="text"
                                            name="valor_realizado"
                                            value={displayValorRealizado}
                                            onChange={handleChange}
                                            onBlur={() => handleCurrencyBlur('valor_realizado')}
                                            className={`input input-bordered w-full pl-8 ${errors.valor_realizado ? 'input-error' : ''}`}
                                            placeholder="0,00"
                                        />
                                    </div>
                                    {errors.valor_realizado && <span className="text-error text-sm mt-1">{errors.valor_realizado}</span>}
                                </div>

                                {/* Data Inicial */}
                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Data Inicial*</span>
                                    </label>
                                    <input
                                        type="date"
                                        name="data_inicial"
                                        value={formatDateForDateInput(formData.data_inicial)}
                                        onChange={handleChange}
                                        className={`input input-bordered w-full ${errors.data_inicial ? 'input-error' : ''}`}
                                    />
                                    {errors.data_inicial && <span className="text-error text-sm mt-1">{errors.data_inicial}</span>}
                                </div>

                                {/* Data Final */}
                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Data Final*</span>
                                    </label>
                                    <input
                                        type="date"
                                        name="data_final"
                                        value={formatDateForDateInput(formData.data_final)}
                                        onChange={handleChange}
                                        className={`input input-bordered w-full ${errors.data_final ? 'input-error' : ''}`}
                                    />
                                    {errors.data_final && <span className="text-error text-sm mt-1">{errors.data_final}</span>}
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
                                    disabled={isLoading}
                                >
                                    <FaSave className="mr-2" />
                                    {isLoading ? 'Salvando...' : 'Salvar'}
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


