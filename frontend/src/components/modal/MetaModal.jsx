import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from 'react-toastify';
import { FaTimes, FaSave, FaPlus, FaExclamationTriangle } from 'react-icons/fa';
import Loading from '../Loading';
import { formatCurrencyInput, formatDateForBackend, formatDateForDisplay, formatDateForDateInput } from '../../utils/formattDateCurrency';
import { errorToastObject, successToastObject } from '../../utils/toastObject';
import { useMetas } from '../../hooks/useMetas';
import { useLojas } from '../../hooks/useLojas';
import { useCampanhas } from '../../hooks/useCampanhas';
import { haveMetaRecordsChanged } from '../../utils/recordComparison';
import CampanhaModal from './CampanhaModal';
import { usePermissions } from '../../hooks/usePermissions';

// Function to remove accents and convert to uppercase
const normalizeText = (text) => {
    if (!text) return '';
    return text.normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Remove accents
        .toUpperCase();
};

// Custom toast component with confirmation button
const ToastWithConfirmation = ({ closeToast, onConfirm }) => (
    <div>
        <p className="mb-2 text-sm">Há alterações não salvas. Deseja realmente sair?</p>
        <div className="flex justify-end gap-2">
            <button
                onClick={closeToast}
                className="px-2 py-1 text-xs bg-gray-200 text-gray-800 rounded"
            >
                Cancelar
            </button>
            <button
                onClick={() => {
                    onConfirm();
                    closeToast();
                }}
                className="px-2 py-1 text-xs bg-yellow-500 text-white rounded"
            >
                Sair sem salvar
            </button>
        </div>
    </div>
);

export default function MetaModal({ isOpen, onClose, metaId, meta, onSave }) {
    // Use hooks for data
    const { lojas } = useLojas();
    const { campanhas, refetchCampanhas } = useCampanhas();
    const { useMetaById, createMeta, updateMeta, metas } = useMetas();
    const { checkPermission } = usePermissions();

    // Fetch meta details using the hook if metaId is provided and meta prop is not available
    const {
        data: fetchedMetaData,
        isLoading: isLoadingMeta
    } = useMetaById(metaId && !meta ? metaId : null);
    
    // Use the provided meta prop if available, otherwise use fetched data
    const metaData = meta || fetchedMetaData;

    // State for submission
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Use a function to get initial state
    const getInitialFormState = () => ({
        id: '',
        nome: '',
        descricao: '',
        valor: 0,
        valor_realizado: 0,
        desafio_percentual: 30,
        super_meta_percentual: 30,
        data_inicial: formatDateForDisplay(new Date()),
        data_final: formatDateForDisplay(new Date()),
        ativo: true,
        loja_id: '',
        campanha_id: ''
    });

    const [formData, setFormData] = useState(getInitialFormState);
    const [errors, setErrors] = useState({});
    const [displayValue, setDisplayValue] = useState('');
    const [displayValueRealizado, setDisplayValueRealizado] = useState('');
    const [originalData, setOriginalData] = useState(null);
    
    // State for CampanhaModal
    const [isCampanhaModalOpen, setIsCampanhaModalOpen] = useState(false);
    
    // State for campaign filter
    const [showAllCampaigns, setShowAllCampaigns] = useState(false);
    
    // Get linked campaigns for the selected store
    const linkedCampaigns = useMemo(() => {
        if (!formData.loja_id || !metas) return [];
        
        // Get all metas for this store and extract unique campaigns
        const storeMetas = metas.filter(meta => 
            meta.loja_campanha?.loja_id === formData.loja_id
        );
        
        const uniqueCampaigns = storeMetas.reduce((acc, meta) => {
            const campanha = meta.loja_campanha?.campanha;
            if (campanha && !acc.find(c => c.id === campanha.id)) {
                acc.push(campanha);
            }
            return acc;
        }, []);
        
        return uniqueCampaigns;
    }, [formData.loja_id, metas]);

    // Use the availableCampanhasForLoja hook when loja_id changes
    // For editing, use the loja_id from metaData if available, otherwise use formData
    const lojaIdForCampanhas = metaId && metaData ? 
        (metaData.loja_campanha?.loja_id || formData.loja_id) : 
        formData.loja_id;
    
    const { data: availableCampanhasData = [], isLoading: isLoadingAvailableCampanhas } =
        useLojas().useAvailableCampanhasForLoja(lojaIdForCampanhas);

    // Memoize the available campaigns to prevent infinite loops
    const availableCampanhas = useMemo(() => {
        console.log('MetaModal: availableCampanhasData:', availableCampanhasData);
        console.log('MetaModal: formData.loja_id:', formData.loja_id);
        
        let campaigns = [];
        
        if (availableCampanhasData.length > 0) {
            // If editing an existing meta, also include the current campaign if not already included
            if (metaId && metaData && metaData.loja_campanha?.campanha_id) {
                const currentCampanhaId = metaData.loja_campanha.campanha_id;
                const currentCampanhaIncluded = availableCampanhasData.some(c => c.id === currentCampanhaId);

                console.log('MetaModal: Current campanha ID:', currentCampanhaId);
                console.log('MetaModal: Current campanha included?', currentCampanhaIncluded);

                if (!currentCampanhaIncluded) {
                    // Find the current campaign in the full list
                    const currentCampanha = campanhas.find(c => c.id === currentCampanhaId);
                    console.log('MetaModal: Found current campanha in full list:', currentCampanha);
                    if (currentCampanha) {
                        campaigns = [...availableCampanhasData, currentCampanha];
                    } else {
                        campaigns = availableCampanhasData;
                    }
                } else {
                    campaigns = availableCampanhasData;
                }
            } else {
                campaigns = availableCampanhasData;
            }
        } else if (metaId && metaData && metaData.loja_campanha?.campanha_id) {
            // If no available campaigns for the loja, but we're editing and have a campanha, include it
            const currentCampanha = campanhas.find(c => c.id === metaData.loja_campanha.campanha_id);
            console.log('MetaModal: No available campaigns, using current:', currentCampanha);
            campaigns = currentCampanha ? [currentCampanha] : [];
        }

        // Apply 3-month filter if not showing all campaigns
        if (!showAllCampaigns && campaigns.length > 0) {
            const now = new Date();
            const threeMonthsBefore = new Date(now.getFullYear(), now.getMonth() - 3, 1);
            const threeMonthsAfter = new Date(now.getFullYear(), now.getMonth() + 3, 31);

            campaigns = campaigns.filter(campanha => {
                const campaignStart = new Date(campanha.data_inicial);
                const campaignEnd = new Date(campanha.data_final);
                
                // Show campaigns that overlap with the 6-month window (3 before + 3 after)
                return !(campaignEnd < threeMonthsBefore || campaignStart > threeMonthsAfter);
            });
        }

        return campaigns;
    }, [availableCampanhasData, metaId, metaData, campanhas, formData.loja_id, showAllCampaigns]);

    // Process meta data when it's loaded
    useEffect(() => {
        if (isOpen) {
            if (metaId && metaData) {
                console.log('MetaModal: Loading meta data:', metaData);
                console.log('MetaModal: loja_campanha data:', metaData.loja_campanha);
                
                // Format dates for display
                const formattedData = {
                    ...metaData,
                    data_inicial: metaData.data_inicial ? formatDateForDisplay(new Date(metaData.data_inicial)) : '',
                    data_final: metaData.data_final ? formatDateForDisplay(new Date(metaData.data_final)) : '',
                    // Extract loja_id and campanha_id from loja_campanha (correct property name)
                    loja_id: metaData.loja_campanha?.loja_id || '',
                    campanha_id: metaData.loja_campanha?.campanha_id || '',
                    desafio_percentual: metaData.desafio_percentual || 30,
                    super_meta_percentual: metaData.super_meta_percentual || 30
                };
                
                console.log('MetaModal: Formatted data:', { 
                    loja_id: formattedData.loja_id, 
                    campanha_id: formattedData.campanha_id,
                    desafio_percentual: formattedData.desafio_percentual,
                    super_meta_percentual: formattedData.super_meta_percentual
                });

                setFormData(formattedData);
                console.log('MetaModal: FormData after setFormData:', formattedData);
                setOriginalData(formattedData);

                // Handle the valor field
                if (typeof metaData.valor === 'string') {
                    // Check if it's a formatted string like "100.000,00"
                    if (metaData.valor.includes('.') || metaData.valor.includes(',')) {
                        // Parse formatted string
                        let valueStr = metaData.valor.replace(/R\$\s?/g, '').trim();
                        valueStr = valueStr.replace(/\./g, '').replace(',', '.');
                        const numericValue = parseFloat(valueStr) || 0;

                        setFormData(prev => ({ ...prev, valor: numericValue }));
                        setOriginalData(prev => prev ? { ...prev, valor: numericValue } : null);
                        setDisplayValue(metaData.valor);
                    } else {
                        // It's a string in cents like "2000000"
                        const numericValue = parseFloat(metaData.valor) / 100 || 0;

                        setFormData(prev => ({ ...prev, valor: numericValue }));
                        setOriginalData(prev => prev ? { ...prev, valor: numericValue } : null);
                        setDisplayValue(numericValue.toLocaleString('pt-BR', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2
                        }));
                    }
                } else if (typeof metaData.valor === 'number') {
                    // It's a number in cents
                    const numericValue = metaData.valor / 100;

                    setFormData(prev => ({ ...prev, valor: numericValue }));
                    setDisplayValue(numericValue.toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }));
                } else {
                    setFormData(prev => ({ ...prev, valor: 0 }));
                    setDisplayValue('0,00');
                }

                // Handle the valor_realizado field
                if (typeof metaData.valor_realizado === 'string') {
                    // Check if it's a formatted string like "2.000,00"
                    if (metaData.valor_realizado.includes('.') || metaData.valor_realizado.includes(',')) {
                        // Parse formatted string
                        let valueStr = metaData.valor_realizado.replace(/R\$\s?/g, '').trim();
                        valueStr = valueStr.replace(/\./g, '').replace(',', '.');
                        const numericValue = parseFloat(valueStr) || 0;

                        setFormData(prev => ({ ...prev, valor_realizado: numericValue }));
                        setOriginalData(prev => prev ? { ...prev, valor_realizado: numericValue } : null);
                        setDisplayValueRealizado(metaData.valor_realizado);
                    } else {
                        // It's a string in cents like "200000"
                        const numericValue = parseFloat(metaData.valor_realizado) / 100 || 0;

                        setFormData(prev => ({ ...prev, valor_realizado: numericValue }));
                        setOriginalData(prev => prev ? { ...prev, valor_realizado: numericValue } : null);
                        setDisplayValueRealizado(numericValue.toLocaleString('pt-BR', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2
                        }));
                    }
                } else if (typeof metaData.valor_realizado === 'number') {
                    // It's a number in cents
                    const numericValue = metaData.valor_realizado / 100;

                    setFormData(prev => ({ ...prev, valor_realizado: numericValue }));
                    setDisplayValueRealizado(numericValue.toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }));
                } else {
                    setFormData(prev => ({ ...prev, valor_realizado: 0 }));
                    setDisplayValueRealizado('0,00');
                }
            } else {
                // Reset form for new meta
                const initialState = getInitialFormState();
                setFormData(initialState);
                setOriginalData(initialState);
                setDisplayValue('0,00');
                setDisplayValueRealizado('0,00');
            }
        }
    }, [isOpen, metaId, metaData, meta]);

    // Ensure campanha_id is set when available campaigns are loaded
    useEffect(() => {
        if (metaId && metaData && availableCampanhas.length > 0) {
            const expectedCampanhaId = metaData.loja_campanha?.campanha_id;
            if (expectedCampanhaId && formData.campanha_id !== expectedCampanhaId) {
                // Check if the expected campaign is in the available list
                const campaignExists = availableCampanhas.some(c => c.id === expectedCampanhaId);
                if (campaignExists) {
                    console.log('MetaModal: Setting campanha_id from metaData:', expectedCampanhaId);
                    setFormData(prev => ({ ...prev, campanha_id: expectedCampanhaId }));
                }
            }
        }
    }, [metaId, metaData, availableCampanhas, formData.campanha_id]);

    const hasDataChanged = useCallback(() => {
        if (!originalData) return true;
        return haveMetaRecordsChanged(formData, originalData);
    }, [formData, originalData]);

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
                    // Use the imported formatCurrencyInput function
                    const formattedValue = formatCurrencyInput(value);
                    setDisplayValue(formattedValue);

                    // Convert to number for form data
                    try {
                        // Remove thousand separators and convert decimal separator
                        const cleanValue = formattedValue.replace(/\./g, '').replace(',', '.');
                        const numericValue = parseFloat(cleanValue) || 0;
                        setFormData(prev => ({ ...prev, valor: numericValue }));
                    } catch (error) {
                        console.error('Error parsing currency value:', error);
                    }
                }
            }
        } else if (name === 'valor_realizado') {
            // Similar handling for valor_realizado
            if (value === '') {
                setDisplayValueRealizado('');
                setFormData(prev => ({ ...prev, valor_realizado: 0 }));
            } else {
                // Allow numeric input, comma, and dot
                if (/^[0-9.,]*$/.test(value)) {
                    // Use the imported formatCurrencyInput function
                    const formattedValue = formatCurrencyInput(value);
                    setDisplayValueRealizado(formattedValue);

                    // Convert to number for form data
                    try {
                        // Remove thousand separators and convert decimal separator
                        const cleanValue = formattedValue.replace(/\./g, '').replace(',', '.');
                        const numericValue = parseFloat(cleanValue) || 0;
                        setFormData(prev => ({ ...prev, valor_realizado: numericValue }));
                    } catch (error) {
                        console.error('Error parsing currency value:', error);
                    }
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
        } else if (name === 'loja_id') {
            // When store changes, reset campaign selection
            setFormData(prev => ({ ...prev, [name]: value, campanha_id: '' }));
        } else if (['desafio_percentual', 'super_meta_percentual'].includes(name)) {
            // For percentage fields, ensure they're numbers
            const numValue = parseInt(value, 10) || 0;
            setFormData(prev => ({ ...prev, [name]: numValue }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }

        // Clear error for this field when changed
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: null }));
        }
    };

    const handleCurrencyBlur = (field) => {
        if (field === 'valor') {
            if (displayValue) {
                try {
                    // Convert the display value to a number
                    const cleanValue = displayValue.replace(/\./g, '').replace(',', '.');
                    const numericValue = parseFloat(cleanValue) || 0;

                    // Format with thousands separators and decimal comma
                    const formatted = numericValue.toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    });

                    setDisplayValue(formatted);
                    setFormData(prev => ({ ...prev, valor: numericValue }));
                } catch (error) {
                    console.error('Error formatting currency value:', error);
                    setDisplayValue('0,00');
                    setFormData(prev => ({ ...prev, valor: 0 }));
                }
            } else {
                setDisplayValue('0,00');
                setFormData(prev => ({ ...prev, valor: 0 }));
            }
        } else if (field === 'valor_realizado') {
            if (displayValueRealizado) {
                try {
                    // Convert the display value to a number
                    const cleanValue = displayValueRealizado.replace(/\./g, '').replace(',', '.');
                    const numericValue = parseFloat(cleanValue) || 0;

                    // Format with thousands separators and decimal comma
                    const formatted = numericValue.toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    });

                    setDisplayValueRealizado(formatted);
                    setFormData(prev => ({ ...prev, valor_realizado: numericValue }));
                } catch (error) {
                    console.error('Error formatting currency value:', error);
                    setDisplayValueRealizado('0,00');
                    setFormData(prev => ({ ...prev, valor_realizado: 0 }));
                }
            } else {
                setDisplayValueRealizado('0,00');
                setFormData(prev => ({ ...prev, valor_realizado: 0 }));
            }
        }
    };

    // Handle opening CampanhaModal
    const handleNovaCampanha = () => {
        setIsCampanhaModalOpen(true);
    };

    // Handle closing CampanhaModal
    const handleCloseCampanhaModal = () => {
        setIsCampanhaModalOpen(false);
    };

    // Handle saving new campanha
    const handleSaveCampanha = async () => {
        try {
            // Refresh campanhas list
            await refetchCampanhas();
            setIsCampanhaModalOpen(false);
            // Show success message
            toast.success('Campanha criada com sucesso! Agora você pode selecioná-la na lista.');
        } catch (error) {
            console.error('Error refreshing campanhas:', error);
            setIsCampanhaModalOpen(false);
            toast.success('Campanha criada com sucesso!');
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

        if (!formData.campanha_id) {
            newErrors.campanha_id = 'Campanha é obrigatória';
        }

        if (isNaN(parseFloat(formData.valor)) || parseFloat(formData.valor) < 0) {
            newErrors.valor = 'Valor deve ser um número positivo';
        }

        if (isNaN(parseFloat(formData.valor_realizado)) || parseFloat(formData.valor_realizado) < 0) {
            newErrors.valor_realizado = 'Valor realizado deve ser um número positivo';
        }

        if (isNaN(parseInt(formData.desafio_percentual)) || parseInt(formData.desafio_percentual) < 0 || parseInt(formData.desafio_percentual) > 100) {
            newErrors.desafio_percentual = 'Percentual de desafio deve estar entre 0 e 100';
        }

        if (isNaN(parseInt(formData.super_meta_percentual)) || parseInt(formData.super_meta_percentual) < 0 || parseInt(formData.super_meta_percentual) > 100) {
            newErrors.super_meta_percentual = 'Percentual de super meta deve estar entre 0 e 100';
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

        // Check for duplicate name
        const normalizedName = normalizeText(formData.nome);
        const duplicateMeta = metas?.find(meta =>
            normalizeText(meta.nome) === normalizedName && meta.id !== formData.id
        );

        if (duplicateMeta) {
            newErrors.nome = 'Já existe uma meta com este nome';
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

        setIsSubmitting(true);

        try {
            // Prepare data for submission
            const dataToSubmit = {
                ...formData,
                nome: normalizeText(formData.nome), // Convert name to uppercase without accents
                data_inicial: formatDateForBackend(formData.data_inicial),
                data_final: formatDateForBackend(formData.data_final),
                valor: formData.valor,
                valor_realizado: formData.valor_realizado,
                desafio_percentual: parseInt(formData.desafio_percentual),
                super_meta_percentual: parseInt(formData.super_meta_percentual)
                // loja_id and campanha_id are already in formData
            };

            if (metaId) {
                // Update existing meta
                await updateMeta(dataToSubmit);
                toast.success('Meta atualizada com sucesso!', successToastObject);
            } else {
                // Create new meta
                await createMeta(dataToSubmit);
                toast.success('Meta criada com sucesso!', successToastObject);
            }

            onSave();
            onClose();
        } catch (error) {
            console.error('Failed to save meta:', error);
            toast.error(error.response?.data?.message || 'Falha ao salvar meta', errorToastObject);
        } finally {
            setIsSubmitting(false);
        }
    };

    // Modified handleClose to use toast with confirmation
    const handleClose = () => {
        if (hasDataChanged()) {
            // Show toast with confirmation buttons
            toast.warn(
                ({ closeToast }) => (
                    <ToastWithConfirmation
                        closeToast={closeToast}
                        onConfirm={() => onClose()}
                    />
                ),
                {
                    position: "top-center",
                    autoClose: false,
                    hideProgressBar: false,
                    closeOnClick: false,
                    pauseOnHover: true,
                    draggable: true,
                    progress: undefined,
                    theme: "light",
                    className: "bg-yellow-100 text-gray-800 font-medium py-2 px-4 rounded-lg"
                }
            );
        } else {
            onClose();
        }
    };

    if (!isOpen) return null;

    const isLoading = isLoadingMeta || isSubmitting || isLoadingAvailableCampanhas;

    return (
        <dialog open={isOpen} className="modal modal-middle">
            <div className="modal-box max-w-md mx-4 my-8 max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center mb-3">
                    <h3 className="text-lg font-bold">
                        {metaId ? 'Editar Meta' : 'Nova Meta'}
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
                    <form onSubmit={handleSubmit} className="space-y-3">
                        {/* Status - Moved to top */}
                        <div className="form-control">
                            <label className="label py-1 cursor-pointer justify-start gap-2">
                                <span className="label-text text-xs">Ativo</span>
                                <input
                                    type="checkbox"
                                    name="ativo"
                                    checked={formData.ativo}
                                    onChange={handleChange}
                                    className="toggle toggle-primary toggle-sm"
                                />
                            </label>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {/* Nome */}
                            <div className="form-control">
                                <label className="label py-1">
                                    <span className="label-text text-xs">Nome*</span>
                                </label>
                                <input
                                    type="text"
                                    name="nome"
                                    value={formData.nome}
                                    onChange={handleChange}
                                    className={`input input-bordered input-sm w-full ${errors.nome ? 'input-error' : ''}`}
                                    placeholder="Nome da meta"
                                />
                                {errors.nome && <span className="text-error text-xs mt-1">{errors.nome}</span>}
                            </div>

                            {/* Loja */}
                            <div className="form-control">
                                <label className="label py-1">
                                    <span className="label-text text-xs">Loja*</span>
                                </label>
                                <select
                                    name="loja_id"
                                    value={formData.loja_id}
                                    onChange={handleChange}
                                    className={`select select-bordered select-sm w-full ${errors.loja_id ? 'select-error' : ''}`}
                                    disabled={metaId} // Disable changing loja when editing
                                >
                                    <option value="">Selecione uma loja</option>
                                    {Array.isArray(lojas) && lojas.map(loja => (
                                        <option key={loja.id} value={loja.id}>{loja.nome}</option>
                                    ))}
                                </select>
                                {errors.loja_id && <span className="text-error text-xs mt-1">{errors.loja_id}</span>}
                            </div>

                            {/* Campanha */}
                            <div className="form-control">
                                <label className="label py-1">
                                    <span className="label-text text-xs">Campanha*</span>
                                </label>
                                
                                {/* Campaign Filter Checkboxes */}
                                {formData.loja_id && availableCampanhasData.length > 0 && !metaId && (
                                    <div className="flex gap-2 my-1.5">
                                        <label className="label cursor-pointer justify-start gap-1 py-0">
                                            <input
                                                type="checkbox"
                                                checked={showAllCampaigns}
                                                onChange={(e) => setShowAllCampaigns(e.target.checked)}
                                                className="checkbox checkbox-xs checkbox-primary"
                                            />
                                            <span className="label-text text-xs">Todas</span>
                                        </label>
                                    </div>
                                )}
                                
                                <select
                                    name="campanha_id"
                                    value={formData.campanha_id}
                                    onChange={handleChange}
                                    className={`select select-bordered select-sm w-full ${errors.campanha_id ? 'select-error' : ''}`}
                                    disabled={metaId} // Disable changing campanha when editing
                                >
                                    <option value="">Selecione uma campanha</option>
                                    {Array.isArray(availableCampanhas) && availableCampanhas.map(campanha => (
                                        <option key={campanha.id} value={campanha.id}>{campanha.nome}</option>
                                    ))}
                                </select>
                                {errors.campanha_id && <span className="text-error text-xs mt-1">{errors.campanha_id}</span>}
                                
                                {/* Nova Campanha Button */}
                                <div className="mt-1">
                                    <button
                                        type="button"
                                        onClick={handleNovaCampanha}
                                        className="btn btn-xs btn-soft btn-primary"
                                        title="Criar nova campanha"
                                        disabled={!checkPermission(['ADMIN', 'CREATE_CAMPANHA'])}
                                    >
                                        <FaPlus size={8} />
                                        Nova Campanha
                                    </button>
                                </div>
                            </div>

                            {/* Warning when no campaigns available - Full width */}
                            {formData.loja_id && availableCampanhas.length === 0 && !metaId && (
                                <div className="col-span-full">
                                    <div className="bg-base-200 rounded-lg p-2">
                                        <div className="w-full">
                                            <div className="text-xs mb-1 flex items-center gap-2">
                                                <FaExclamationTriangle className="text-yellow-200" size={20} />
                                                <span className="text-yellow-200 text-xs bg-base-200">Todas as campanhas foram vinculadas, nenhuma campanha disponível</span>
                                            </div>
                                            {linkedCampaigns.length > 0 && (
                                                <div className="text-xs">
                                                    <div className="mb-1 text-xs text-white">Campanhas vinculadas a esta loja:</div>
                                                    <div className="flex flex-wrap gap-1">
                                                        {linkedCampaigns.map(campanha => (
                                                            <span key={campanha.id} className="bg-base-200 px-1 py-0.5 rounded text-xs border text-white">
                                                                {campanha.nome}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Valor */}
                            <div className="form-control">
                                <label className="label py-1">
                                    <span className="label-text text-xs">Valor Meta*</span>
                                </label>
                                
                                {/* Spacer to align with checkbox when visible */}
                                {formData.loja_id && availableCampanhasData.length > 0 && !metaId && (
                                    <div className="mb-1">
                                        <div className="h-6"></div>
                                    </div>
                                )}
                                
                                <div className="relative">
                                    <span className="absolute left-2 top-1/2 transform -translate-y-1/2 text-xs">R$</span>
                                    <input
                                        type="text"
                                        name="valor"
                                        value={displayValue}
                                        onChange={handleChange}
                                        onBlur={() => handleCurrencyBlur('valor')}
                                        className={`input input-bordered input-sm w-full pl-6 ${errors.valor ? 'input-error' : ''}`}
                                    />
                                </div>
                                {errors.valor && <span className="text-error text-xs mt-1">{errors.valor}</span>}
                                
                                {/* Spacer to align with campaign field button */}
                                <div className="mt-1">
                                    <div className="h-6"></div>
                                </div>
                            </div>

                            {/* Valor Realizado */}
                            <div className="form-control">
                                <label className="label py-1">
                                    <span className="label-text text-xs">Valor Realizado</span>
                                </label>
                                <div className="relative">
                                    <span className="absolute left-2 top-1/2 transform -translate-y-1/2 text-xs">R$</span>
                                    <input
                                        type="text"
                                        name="valor_realizado"
                                        value={displayValueRealizado}
                                        onChange={handleChange}
                                        onBlur={() => handleCurrencyBlur('valor_realizado')}
                                        className={`input input-bordered input-sm w-full pl-6 ${errors.valor_realizado ? 'input-error' : ''}`}
                                    />
                                </div>
                                {errors.valor_realizado && <span className="text-error text-xs mt-1">{errors.valor_realizado}</span>}
                            </div>

                            {/* Super Meta Percentual */}
                            <div className="form-control">
                                <label className="label py-1">
                                    <span className="label-text text-xs">Percentual de Super Meta (%)</span>
                                </label>
                                <input
                                    type="number"
                                    name="super_meta_percentual"
                                    value={formData.super_meta_percentual}
                                    onChange={handleChange}
                                    min="0"
                                    max="100"
                                    className={`input input-bordered input-sm w-full ${errors.super_meta_percentual ? 'input-error' : ''}`}
                                />
                                {errors.super_meta_percentual && <span className="text-error text-xs mt-1">{errors.super_meta_percentual}</span>}
                            </div>

                            {/* Desafio Percentual */}
                            <div className="form-control">
                                <label className="label py-1">
                                    <span className="label-text text-xs">Percentual de Desafio (%)</span>
                                </label>
                                <input
                                    type="number"
                                    name="desafio_percentual"
                                    value={formData.desafio_percentual}
                                    onChange={handleChange}
                                    min="0"
                                    max="100"
                                    className={`input input-bordered input-sm w-full ${errors.desafio_percentual ? 'input-error' : ''}`}
                                />
                                {errors.desafio_percentual && <span className="text-error text-xs mt-1">{errors.desafio_percentual}</span>}
                            </div>

                            {/* Data Inicial */}
                            <div className="form-control">
                                <label className="label py-1">
                                    <span className="label-text text-xs">Data Inicial*</span>
                                </label>
                                <input
                                    type="date"
                                    name="data_inicial"
                                    value={formatDateForDateInput(formData.data_inicial)}
                                    onChange={handleChange}
                                    className={`input input-bordered input-sm w-full ${errors.data_inicial ? 'input-error' : ''}`}
                                />
                                {errors.data_inicial && <span className="text-error text-xs mt-1">{errors.data_inicial}</span>}
                            </div>

                            {/* Data Final */}
                            <div className="form-control">
                                <label className="label py-1">
                                    <span className="label-text text-xs">Data Final*</span>
                                </label>
                                <input
                                    type="date"
                                    name="data_final"
                                    value={formatDateForDateInput(formData.data_final)}
                                    onChange={handleChange}
                                    className={`input input-bordered input-sm w-full ${errors.data_final ? 'input-error' : ''}`}
                                />
                                {errors.data_final && <span className="text-error text-xs mt-1">{errors.data_final}</span>}
                            </div>
                        </div>

                        {/* Descrição */}
                        <div className="form-control">
                            <label className="label py-1">
                                <span className="label-text text-xs">Descrição</span>
                            </label>
                            <textarea
                                name="descricao"
                                value={formData.descricao || ''}
                                onChange={handleChange}
                                className="textarea textarea-bordered textarea-sm h-16 w-full text-sm"
                                placeholder="Descrição da meta"
                            />
                        </div>

                        <div className="flex justify-end gap-2 mt-4">
                            <button
                                type="button"
                                onClick={handleClose}
                                className="btn btn-outline btn-sm"
                            >
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                className="btn btn-primary btn-sm"
                                disabled={isSubmitting}
                            >
                                <FaSave className="mr-1" />
                                {isSubmitting ? 'Salvando...' : 'Salvar'}
                            </button>
                        </div>
                    </form>
                )}
            </div>

            <form method="dialog" className="modal-backdrop">
                <button onClick={handleClose}>close</button>
            </form>

            {/* CampanhaModal */}
            <CampanhaModal
                isOpen={isCampanhaModalOpen}
                onClose={handleCloseCampanhaModal}
                campanha={null} // Always null for new campanha
                onSave={handleSaveCampanha}
                canCreate={checkPermission(['ADMIN', 'CREATE_CAMPANHA'])}
                canEdit={false} // Not editing, only creating
            />
        </dialog>
    );
}
