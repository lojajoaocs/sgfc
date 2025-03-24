import React, { useState, useEffect } from 'react';
import { FaTimes, FaSave } from 'react-icons/fa';
import { instance } from '../../services/axios';
import Loading from '../Loading';
import { toast } from 'react-toastify';
import { errorToastObject } from '../../utils/toastObject';

export default function MetaModal({ isOpen, onClose, metaId, onSave, lojas }) {
    // Date formatting functions
    const formatDateForDisplay = (date) => {
        if (!date) return '';

        if (typeof date === 'string') {
            // Check if already in dd-MM-yyyy format
            if (/^\d{2}-\d{2}-\d{4}$/.test(date)) {
                return date;
            }

            // Try to parse the string to a date
            date = new Date(date);
        }

        if (!(date instanceof Date) || isNaN(date.getTime())) {
            return '';
        }

        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();

        return `${day}-${month}-${year}`;
    };

    const formatDateForBackend = (dateString) => {
        if (!dateString) return '';

        // Convert from dd-MM-yyyy to yyyy-MM-dd
        const parts = dateString.split('-');
        if (parts.length === 3) {
            return `${parts[2]}-${parts[1]}-${parts[0]}`;
        }

        return dateString;
    };

    // Helper function to convert dd-MM-yyyy to yyyy-MM-dd for date inputs
    const formatDateForDateInput = (dateString) => {
        if (!dateString) return '';

        // Check if the date is in dd-MM-yyyy format
        const ddMMyyyyPattern = /^(\d{2})-(\d{2})-(\d{4})$/;
        const match = dateString.match(ddMMyyyyPattern);

        if (match) {
            // Convert from dd-MM-yyyy to yyyy-MM-dd
            return `${match[3]}-${match[2]}-${match[1]}`;
        }

        // If it's already in yyyy-MM-dd format or another format, try to parse it
        try {
            const date = new Date(dateString);
            if (!isNaN(date.getTime())) {
                return date.toISOString().split('T')[0];
            }
        } catch (error) {
            console.error('Error parsing date:', error);
        }

        return '';
    };

    // Format currency as the user types - Brazilian format
    // Format currency as the user types - Brazilian format with thousands separators
    const formatCurrencyInput = (value) => {
        // Remove all non-numeric characters
        const numericValue = value.replace(/[^\d]/g, '');

        if (!numericValue) {
            return '';
        }

        // Convert to a number (in cents)
        const cents = parseInt(numericValue, 10);

        if (isNaN(cents) || cents === 0) {
            return '';
        }

        // Format as BRL currency (with comma as decimal separator and dot as thousands separator)
        const reais = cents / 100;
        return reais.toLocaleString('pt-BR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    };


    const initialFormState = {
        id: '',
        nome: '',
        descricao: '',
        valor: 0,
        data_inicial: formatDateForDisplay(new Date()),
        data_final: formatDateForDisplay(new Date()),
        ativo: true,
        loja_id: ''
    };

    const [formData, setFormData] = useState(initialFormState);
    const [isLoading, setIsLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [displayValue, setDisplayValue] = useState('');
    const [originalData, setOriginalData] = useState(null);

    useEffect(() => {
        if (isOpen && metaId) {
            fetchMetaDetails();
        } else if (isOpen) {
            setFormData(initialFormState);
            setOriginalData(initialFormState);
            setDisplayValue('0,00');
        }
    }, [isOpen, metaId]);

    const fetchMetaDetails = async () => {
        setIsLoading(true);
        try {
            const response = await instance.post('meta/get-by-id/id', { id: metaId });
            const meta = response.data;

            // Format dates for display
            const formattedData = {
                ...meta,
                data_inicial: meta.data_inicial ? formatDateForDisplay(new Date(meta.data_inicial)) : '',
                data_final: meta.data_final ? formatDateForDisplay(new Date(meta.data_final)) : ''
            };

            setFormData(formattedData);
            setOriginalData(formattedData); // Store original data

            // Handle the valor field
            if (typeof meta.valor === 'string') {
                // If it's a string like "2.500,00", properly parse it
                // First, remove any currency symbol
                let valueStr = meta.valor.replace('R$', '').trim();

                // Convert from Brazilian format to a number
                // Replace dots (thousand separators) with nothing, and comma (decimal separator) with dot
                valueStr = valueStr.replace(/\./g, '').replace(',', '.');

                const numericValue = parseFloat(valueStr) || 0;
                setFormData(prev => ({ ...prev, valor: numericValue }));
                setOriginalData(prev => prev ? { ...prev, valor: numericValue } : null);

                // Format with thousands separators using toLocaleString
                setDisplayValue(numericValue.toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                }));
            } else if (typeof meta.valor === 'number') {
                // If it's already a number, just format it with thousands separators
                setFormData(prev => ({ ...prev, valor: meta.valor }));

                // Format with thousands separators using toLocaleString
                setDisplayValue(meta.valor.toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                }));
            } else {
                // Fallback
                setFormData(prev => ({ ...prev, valor: 0 }));
                setDisplayValue('0,00');
            }
        } catch (error) {
            console.error('Failed to fetch meta details:', error);
            toast.error('Falha ao carregar detalhes da meta', errorToastObject);
        } finally {
            setIsLoading(false);
        }
    };
    const hasDataChanged = () => {
        if (!originalData) return true;

        // Check each field for changes
        if (formData.nome !== originalData.nome) return true;
        if (formData.descricao !== originalData.descricao) return true;
        if (formData.loja_id !== originalData.loja_id) return true;
        if (formData.ativo !== originalData.ativo) return true;
        if (formData.data_inicial !== originalData.data_inicial) return true;
        if (formData.data_final !== originalData.data_final) return true;

        // For numeric values, use a small epsilon to account for floating point precision
        const epsilon = 0.001;
        if (Math.abs(formData.valor - originalData.valor) > epsilon) return true;

        return false;
    };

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
        } else if (['data_inicial', 'data_final'].includes(name) && type === 'date') {
            // Date handling remains the same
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

        if (!formData.nome.trim()) {
            newErrors.nome = 'Nome é obrigatório';
        }

        if (!formData.loja_id) {
            newErrors.loja_id = 'Loja é obrigatória';
        }

        if (isNaN(parseFloat(formData.valor)) || parseFloat(formData.valor) < 0) {
            newErrors.valor = 'Valor deve ser um número positivo';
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
        if (metaId && !hasDataChanged()) {
            toast.info('Nenhuma alteração detectada');
            onClose();
            return;
        }

        setIsLoading(true);

        try {
            // Prepare data for submission
            const dataToSubmit = {
                ...formData,
                data_inicial: formatDateForBackend(formData.data_inicial),
                data_final: formatDateForBackend(formData.data_final),
                // Send valor as a number
                valor: formData.valor
            };

            if (metaId) {
                // Update existing meta
                await instance.put('meta/update/id', dataToSubmit);
                toast.success('Meta atualizada com sucesso!');
            } else {
                // Create new meta
                await instance.post('meta/create', dataToSubmit);
                toast.success('Meta criada com sucesso!');
            }

            onSave();
            onClose();
        } catch (error) {
            console.error('Failed to save meta:', error);
            toast.error(error.response?.data?.message || 'Falha ao salvar meta', errorToastObject);
        } finally {
            setIsLoading(false);
        }
    };

    const handleClose = () => {
        if (hasDataChanged()) {
            if (window.confirm('Há alterações não salvas. Deseja realmente sair?')) {
                onClose();
            }
        } else {
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-base-100 rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-xl font-bold">
                            {metaId ? 'Editar Meta' : 'Nova Meta'}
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
                                        placeholder="Nome da meta"
                                    />
                                    {errors.nome && <span className="text-error text-sm mt-1">{errors.nome}</span>}
                                </div>

                                {/* Loja */}
                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Loja*</span>
                                    </label>
                                    <select
                                        name="loja_id"
                                        value={formData.loja_id}
                                        onChange={handleChange}
                                        className={`select select-bordered w-full ${errors.loja_id ? 'select-error' : ''}`}
                                    >
                                        <option value="">Selecione uma loja</option>
                                        {Array.isArray(lojas) && lojas.map(loja => (
                                            <option key={loja.id} value={loja.id}>{loja.nome}</option>
                                        ))}
                                    </select>
                                    {errors.loja_id && <span className="text-error text-sm mt-1">{errors.loja_id}</span>}
                                </div>

                                {/* Valor */}
                                <div className="form-control">
                                    <label className="label">
                                        <span className="label-text">Valor*</span>
                                    </label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 transform -translate-y-1/2">R$</span>
                                        <input
                                            type="text"
                                            name="valor"
                                            value={displayValue}
                                            onChange={handleChange}
                                            onBlur={handleCurrencyBlur}
                                            className={`input input-bordered w-full pl-8 ${errors.valor ? 'input-error' : ''}`}
                                        />
                                    </div>
                                    {errors.valor && <span className="text-error text-sm mt-1">{errors.valor}</span>}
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

                            {/* Descrição */}
                            <div className="form-control">
                                <label className="label">
                                    <span className="label-text">Descrição</span>
                                </label>
                                <textarea
                                    name="descricao"
                                    value={formData.descricao || ''}
                                    onChange={handleChange}
                                    className="textarea textarea-bordered h-24 w-full"
                                    placeholder="Descrição da meta"
                                />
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
        </div>
    );
}

